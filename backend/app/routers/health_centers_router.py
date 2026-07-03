"""
Health Centres Router — Registry, metrics, and resources for district health centres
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
router = APIRouter(prefix="/health-centers", tags=["Health Centers"])

# ------------------------------------
# Schemas
# ------------------------------------
class CenterCreate(BaseModel):
    id:               str    = Field(..., min_length=2)
    name:             str    = Field(..., min_length=2)
    type:             str    # "PHC" | "CHC"
    lat:              float
    lng:              float
    status:           str    = "normal" # "normal" | "warning" | "critical"
    district:         str

class CenterUpdate(BaseModel):
    name:             Optional[str] = None
    type:             Optional[str] = None
    lat:              Optional[float] = None
    lng:              Optional[float] = None
    status:           Optional[str] = None
    district:         Optional[str] = None

# ------------------------------------
# Endpoints
# ------------------------------------

@router.get("")
async def get_health_centers(
    type:     Optional[str] = None,
    status:   Optional[str] = None,
    user:     dict          = Depends(get_current_user),
):
    """Retrieve all health centers in the registry."""
    try:
        db = get_db()
        query = db.collection("health_centers")
        
        if type:
            query = query.where("type", "==", type)
        if status:
            query = query.where("status", "==", status)
            
        docs = query.stream()
        centers = []
        
        for d in docs:
            center_data = d.to_dict()
            center_id = d.id
            
            # Fetch dynamic counts to attach to map popups
            patients_today = len(list(
                db.collection("patients")
                .where("health_center_id", "==", center_id)
                .stream()
            ))
            
            beds_docs = list(db.collection("beds").where("health_center_id", "==", center_id).stream())
            total_beds = len(beds_docs)
            occupied_beds = len([b for b in beds_docs if b.to_dict().get("status") == "occupied"])
            beds_summary = f"{occupied_beds}/{total_beds}" if total_beds > 0 else "0/0"
            
            centers.append({
                "id": center_id,
                **center_data,
                "today_patients": patients_today,
                "beds_summary": beds_summary
            })
            
        return {"health_centers": centers, "centers": centers}
    except Exception as e:
        logger.error(f"Error fetching health centers: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch health centres list")


@router.get("/{center_id}")
async def get_health_center(
    center_id: str,
    user:      dict = Depends(get_current_user),
):
    """Get specific health center profile."""
    try:
        db = get_db()
        doc = db.collection("health_centers").document(center_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Health centre not found")
        return {"id": doc.id, **doc.to_dict()}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching center {center_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch health centre details")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_health_center(
    center: CenterCreate,
    user:   dict = Depends(require_permission("health_centers")),
):
    """Add a new health center."""
    try:
        db = get_db()
        data = {
            **center.model_dump(),
            "created_at": firestore.SERVER_TIMESTAMP
        }
        db.collection("health_centers").document(center.id).set(data)
        return {"id": center.id, "message": "Health centre registered successfully"}
    except Exception as e:
        logger.error(f"Error creating center: {e}")
        raise HTTPException(status_code=500, detail="Failed to register health centre")


@router.put("/{center_id}")
async def update_health_center(
    center_id: str,
    updates:   CenterUpdate,
    user:      dict = Depends(require_permission("health_centers")),
):
    """Update health center information."""
    try:
        db = get_db()
        ref = db.collection("health_centers").document(center_id)
        if not ref.get().exists:
            raise HTTPException(status_code=404, detail="Health centre not found")
            
        update_data = {k: v for k, v in updates.model_dump(exclude_none=True).items()}
        ref.update(update_data)
        return {"message": "Health centre updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating center {center_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update health centre details")


@router.get("/{center_id}/metrics")
async def get_center_metrics(
    center_id: str,
    user:      dict = Depends(get_current_user),
):
    """Get live operational metrics for a specific health center."""
    try:
        db = get_db()
        if not db.collection("health_centers").document(center_id).get().exists:
            raise HTTPException(status_code=404, detail="Health centre not found")
            
        # Patients today
        patients_today = len(list(
            db.collection("patients")
            .where("health_center_id", "==", center_id)
            .stream()
        ))
        
        # Medicine alerts count (low stock)
        meds = db.collection("medicines").where("health_center_id", "==", center_id).stream()
        med_alerts = 0
        for m in meds:
            m_data = m.to_dict()
            if m_data.get("quantity", 0) <= m_data.get("min_stock", 0):
                med_alerts += 1
                
        # Bed occupancy
        beds = list(db.collection("beds").where("health_center_id", "==", center_id).stream())
        total_beds = len(beds)
        available_beds = len([b for b in beds if b.to_dict().get("status") == "available"])
        
        # Doctor attendance
        docs = list(db.collection("doctors").where("health_center_id", "==", center_id).stream())
        total_docs = len(docs)
        present_docs = len([d for d in docs if d.to_dict().get("today_status") == "present"])
        
        return {
            "today_patients": patients_today,
            "medicine_alerts": med_alerts,
            "available_beds": available_beds,
            "total_beds": total_beds,
            "doctor_attendance": present_docs,
            "total_doctors": total_docs,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating center metrics: {e}")
        raise HTTPException(status_code=500, detail="Failed to load center metrics")


@router.get("/{center_id}/resources")
async def get_center_resources(
    center_id: str,
    user:      dict = Depends(get_current_user),
):
    """Get resource list for a health center."""
    try:
        db = get_db()
        if not db.collection("health_centers").document(center_id).get().exists:
            raise HTTPException(status_code=404, detail="Health centre not found")
            
        # Beds
        beds = [{"id": b.id, **b.to_dict()} for b in db.collection("beds").where("health_center_id", "==", center_id).stream()]
        
        # Doctors
        docs = [{"id": d.id, **d.to_dict()} for d in db.collection("doctors").where("health_center_id", "==", center_id).stream()]
        
        # Lab machines / test queue
        tests = [{"id": t.id, **t.to_dict()} for t in db.collection("laboratory_tests").where("health_center_id", "==", center_id).stream()]
        
        return {
            "beds": beds,
            "doctors": docs,
            "laboratory_tests": tests
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting resources: {e}")
        raise HTTPException(status_code=500, detail="Failed to load center resources")
