"""
Laboratory Router — Manages available tests, machine statuses, and sample queues
"""

from fastapi      import APIRouter, Depends, HTTPException, Query, status
from pydantic     import BaseModel, Field
from typing       import Optional, List
from datetime     import datetime
import logging

from ..middleware.auth_middleware import get_current_user, require_permission
from ..config.firebase_config    import get_db
from google.cloud                import firestore

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/laboratory", tags=["Laboratory"])

# ------------------------------------
# Schemas
# ------------------------------------
class LabTestCreate(BaseModel):
    name:             str    = Field(..., min_length=1)
    type:             str    # e.g., Blood, Rapid, Molecular
    machine:          str
    turnaround:       str
    queue_count:      int    = 0
    cost:             float  = 0.0
    status:           str    = "available"  # "available" | "unavailable" | "maintenance"
    health_center_id: str

class LabTestUpdate(BaseModel):
    name:             Optional[str] = None
    type:             Optional[str] = None
    machine:          Optional[str] = None
    turnaround:       Optional[str] = None
    cost:             Optional[float] = None
    status:           Optional[str] = None
    queue_count:      Optional[int] = None

class QueueItemCreate(BaseModel):
    patient_name:     str
    test_name:        str
    health_center_id: str
    status:           str = "waiting" # "waiting" | "processing" | "completed"
    time:             Optional[str] = None

class ResultUpdate(BaseModel):
    results:          str
    notes:            Optional[str] = None

# ------------------------------------
# Endpoints
# ------------------------------------

@router.get("/tests")
async def get_tests(
    health_center_id: Optional[str] = None,
    status:           Optional[str] = None,
    user:             dict          = Depends(get_current_user),
):
    """List lab tests with optional filters."""
    try:
        db = get_db()
        query = db.collection("laboratory_tests")
        
        if health_center_id:
            query = query.where("health_center_id", "==", health_center_id)
        if status:
            query = query.where("status", "==", status)
            
        docs = query.stream()
        tests = [{"id": d.id, **d.to_dict()} for d in docs]
        return {"tests": tests}
    except Exception as e:
        logger.error(f"Error fetching tests: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch tests catalog")


@router.get("/tests/{test_id}")
async def get_test(
    test_id: str,
    user:    dict = Depends(get_current_user),
):
    """Get specific test details."""
    try:
        db = get_db()
        doc = db.collection("laboratory_tests").document(test_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Test not found")
        return {"id": doc.id, **doc.to_dict()}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting test {test_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch test details")


@router.post("/tests", status_code=status.HTTP_201_CREATED)
async def create_test(
    test: LabTestCreate,
    user: dict = Depends(require_permission("laboratory")),
):
    """Add a new test type to the center's catalog."""
    try:
        db = get_db()
        data = {
            **test.model_dump(),
            "created_at": firestore.SERVER_TIMESTAMP
        }
        ref = db.collection("laboratory_tests").document()
        ref.set(data)
        return {"id": ref.id, "message": "Lab test created"}
    except Exception as e:
        logger.error(f"Error creating test: {e}")
        raise HTTPException(status_code=500, detail="Failed to add test to catalog")


@router.put("/tests/{test_id}")
async def update_test(
    test_id: str,
    updates: LabTestUpdate,
    user:    dict = Depends(require_permission("laboratory")),
):
    """Update lab test details."""
    try:
        db = get_db()
        ref = db.collection("laboratory_tests").document(test_id)
        if not ref.get().exists:
            raise HTTPException(status_code=404, detail="Test not found")
            
        update_data = {k: v for k, v in updates.model_dump(exclude_none=True).items()}
        ref.update(update_data)
        
        # If test machine is marked as unavailable or maintenance, optionally generate alert
        if updates.status in ["unavailable", "maintenance"]:
            test_data = ref.get().to_dict()
            db.collection("alerts").document().set({
                "severity": "warning",
                "title": "Lab Service Unavailable",
                "message": f"Lab service '{test_data.get('name')}' is {updates.status} due to machine status.",
                "healthCenterId": test_data.get("health_center_id", ""),
                "isActive": True,
                "isRead": False,
                "createdAt": firestore.SERVER_TIMESTAMP
            })
            
        return {"message": "Lab test details updated"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating test {test_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update test details")


@router.delete("/tests/{test_id}")
async def delete_test(
    test_id: str,
    user:    dict = Depends(require_permission("laboratory")),
):
    """Delete a test type from the catalog."""
    try:
        db = get_db()
        ref = db.collection("laboratory_tests").document(test_id)
        if not ref.get().exists:
            raise HTTPException(status_code=404, detail="Test not found")
        ref.delete()
        return {"message": "Test type deleted"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting test {test_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete test")


@router.get("/queue")
async def get_queue(
    center_id: Optional[str] = Query(None, alias="center_id"),
    user:      dict          = Depends(get_current_user),
):
    """Get active laboratory sample queue."""
    try:
        db = get_db()
        query = db.collection("laboratory_queue")
        if center_id:
            query = query.where("health_center_id", "==", center_id)
            
        docs = query.order_by("created_at", direction=firestore.Query.DESCENDING).stream()
        queue_items = [{"id": d.id, **d.to_dict()} for d in docs]
        return {"queue": queue_items}
    except Exception as e:
        logger.error(f"Error getting queue: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve sample queue")


@router.post("/samples", status_code=status.HTTP_201_CREATED)
async def add_sample(
    payload: QueueItemCreate,
    user:    dict = Depends(get_current_user),
):
    """Add a patient sample to the lab queue."""
    try:
        db = get_db()
        
        # Determine token based on existing count today
        today_str = datetime.now().strftime("%Y-%m-%d")
        
        # Create unique token e.g., T-101
        existing_count = len(list(db.collection("laboratory_queue").where("health_center_id", "==", payload.health_center_id).stream()))
        token = f"T-{100 + existing_count + 1}"
        
        data = {
            "token":            token,
            "patient_name":     payload.patient_name,
            "test_name":        payload.test_name,
            "health_center_id": payload.health_center_id,
            "status":           payload.status,
            "time":             payload.time or datetime.now().strftime("%I:%M %p"),
            "created_at":       firestore.SERVER_TIMESTAMP
        }
        
        ref = db.collection("laboratory_queue").document()
        ref.set(data)
        
        # Update test's queue count
        # Look for the test by name at this health center
        test_docs = db.collection("laboratory_tests")\
                      .where("health_center_id", "==", payload.health_center_id)\
                      .where("name", "==", payload.test_name).limit(1).stream()
        for doc in test_docs:
            db.collection("laboratory_tests").document(doc.id).update({
                "queue_count": firestore.Increment(1)
            })
            
        return {"id": ref.id, "token": token, "message": "Sample added to queue"}
    except Exception as e:
        logger.error(f"Error adding sample: {e}")
        raise HTTPException(status_code=500, detail="Failed to add sample to queue")


@router.put("/samples/{queue_id}/result")
async def update_result(
    queue_id: str,
    payload:  ResultUpdate,
    user:     dict = Depends(get_current_user),
):
    """Complete a test and update the results."""
    try:
        db = get_db()
        ref = db.collection("laboratory_queue").document(queue_id)
        snap = ref.get()
        if not snap.exists:
            raise HTTPException(status_code=404, detail="Queue item not found")
            
        # Update queue status
        ref.update({
            "status": "completed",
            "results": payload.results,
            "notes": payload.notes,
            "completed_at": firestore.SERVER_TIMESTAMP
        })
        
        # Decrement test queue count
        queue_item = snap.to_dict()
        test_docs = db.collection("laboratory_tests")\
                      .where("health_center_id", "==", queue_item.get("health_center_id"))\
                      .where("name", "==", queue_item.get("test_name")).limit(1).stream()
        for doc in test_docs:
            # Decrement but keep >= 0
            curr_q = doc.to_dict().get("queue_count", 0)
            new_q = max(0, curr_q - 1)
            db.collection("laboratory_tests").document(doc.id).update({
                "queue_count": new_q
            })
            
        return {"message": "Test results updated and status marked as completed"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating result: {e}")
        raise HTTPException(status_code=500, detail="Failed to submit laboratory results")
