"""
Patients Router — CRUD operations for patient management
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
router = APIRouter(prefix="/patients", tags=["Patients"])


# ------------------------------------
# Schemas
# ------------------------------------
class PatientCreate(BaseModel):
    name:           str    = Field(..., min_length=2, max_length=100)
    age:            int    = Field(..., ge=0, le=130)
    gender:         str    = Field(..., pattern="^(M|F|O)$")
    phone:          Optional[str] = None
    address:        Optional[str] = None
    blood_group:    Optional[str] = None
    diagnosis:      Optional[str] = None
    health_center_id: Optional[str] = None

class PatientUpdate(BaseModel):
    name:           Optional[str] = None
    age:            Optional[int] = None
    phone:          Optional[str] = None
    address:        Optional[str] = None
    diagnosis:      Optional[str] = None
    status:         Optional[str] = None

class VisitCreate(BaseModel):
    diagnosis:      str
    prescription:   Optional[str] = None
    notes:          Optional[str] = None
    doctor_id:      Optional[str] = None


# ------------------------------------
# Endpoints
# ------------------------------------
@router.get("")
async def get_patients(
    page:             int   = Query(1, ge=1),
    page_size:        int   = Query(20, ge=1, le=100),
    health_center_id: Optional[str] = None,
    status:           Optional[str] = None,
    user:             dict  = Depends(require_permission("patients")),
):
    """Get paginated patient list with optional filters."""
    try:
        db = get_db()
        if db is None:
            return {"patients": [], "total": 0, "page": page}

        query = db.collection("patients")

        # Apply role-based filter
        user_role = user.get("role", "")
        if user_role not in ["district_officer", "cmho"] and health_center_id:
            query = query.where("health_center_id", "==", health_center_id)
        elif health_center_id:
            query = query.where("health_center_id", "==", health_center_id)

        if status:
            query = query.where("status", "==", status)

        query  = query.order_by("created_at", direction=firestore.Query.DESCENDING)
        docs   = query.stream()
        result = [{"id": d.id, **d.to_dict()} for d in docs]

        total     = len(result)
        start     = (page - 1) * page_size
        paginated = result[start:start + page_size]

        return {"patients": paginated, "total": total, "page": page, "page_size": page_size}

    except Exception as e:
        logger.error(f"Get patients error: {e}")
        return {"patients": [], "total": 0}


@router.get("/search")
async def search_patients(
    q:    str  = Query(..., min_length=2),
    user: dict = Depends(require_permission("patients")),
):
    """Search patients by name or phone."""
    try:
        db = get_db()
        q_lower = q.lower()
        docs = db.collection("patients").stream()
        results = []
        for d in docs:
            data = d.to_dict()
            if q_lower in data.get("name", "").lower() or q_lower in data.get("phone", ""):
                results.append({"id": d.id, **data})
                if len(results) >= 20:
                    break
        return {"results": results}
    except Exception as e:
        logger.error(f"Search patients error: {e}")
        raise HTTPException(status_code=500, detail="Patient search failed")


@router.get("/{patient_id}")
async def get_patient(
    patient_id: str,
    user:       dict = Depends(require_permission("patients")),
):
    """Get a specific patient's details."""
    try:
        db  = get_db()
        doc = db.collection("patients").document(patient_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Patient not found")
        return {"id": doc.id, **doc.to_dict()}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get patient error: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch patient")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_patient(
    patient: PatientCreate,
    user:    dict = Depends(require_permission("patients")),
):
    """Register a new patient."""
    try:
        db   = get_db()
        data = {
            **patient.model_dump(exclude_none=True),
            "status":        "outpatient",
            "visits":        0,
            "created_at":    firestore.SERVER_TIMESTAMP,
            "updated_at":    firestore.SERVER_TIMESTAMP,
            "registered_by": user.get("uid"),
        }
        ref  = db.collection("patients").document()
        ref.set(data)
        return {"id": ref.id, "message": "Patient registered successfully"}
    except Exception as e:
        logger.error(f"Create patient error: {e}")
        raise HTTPException(status_code=500, detail="Failed to register patient")


@router.put("/{patient_id}")
async def update_patient(
    patient_id: str,
    updates:    PatientUpdate,
    user:       dict = Depends(require_permission("patients")),
):
    """Update patient details."""
    try:
        db  = get_db()
        ref = db.collection("patients").document(patient_id)
        doc = ref.get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Patient not found")

        update_data = {
            k: v for k, v in updates.model_dump().items() if v is not None
        }
        update_data["updated_at"] = firestore.SERVER_TIMESTAMP
        ref.update(update_data)
        return {"message": "Patient updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Update patient error: {e}")
        raise HTTPException(status_code=500, detail="Failed to update patient")


@router.delete("/{patient_id}")
async def delete_patient(
    patient_id: str,
    user:       dict = Depends(require_permission("patients")),
):
    """Soft delete a patient record."""
    try:
        db  = get_db()
        ref = db.collection("patients").document(patient_id)
        ref.update({"is_deleted": True, "deleted_at": firestore.SERVER_TIMESTAMP})
        return {"message": "Patient record archived"}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to delete patient")


@router.get("/{patient_id}/history")
async def get_patient_history(
    patient_id: str,
    user:       dict = Depends(require_permission("patients")),
):
    """Get complete visit history for a patient."""
    try:
        db   = get_db()
        docs = (db.collection("patients").document(patient_id)
                  .collection("visits")
                  .order_by("created_at", direction=firestore.Query.DESCENDING)
                  .stream())
        visits = [{"id": d.id, **d.to_dict()} for d in docs]
        return {"visits": visits}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to fetch history")


@router.post("/{patient_id}/visits")
async def add_visit(
    patient_id: str,
    visit:      VisitCreate,
    user:       dict = Depends(require_permission("patients")),
):
    """Record a new patient visit."""
    try:
        db   = get_db()
        data = {
            **visit.model_dump(exclude_none=True),
            "created_at": firestore.SERVER_TIMESTAMP,
            "doctor_uid": user.get("uid"),
        }
        ref  = (db.collection("patients").document(patient_id)
                  .collection("visits").document())
        ref.set(data)

        # Increment visit count
        db.collection("patients").document(patient_id).update({
            "visits":     firestore.Increment(1),
            "last_visit": firestore.SERVER_TIMESTAMP,
        })

        return {"id": ref.id, "message": "Visit recorded"}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to record visit")
