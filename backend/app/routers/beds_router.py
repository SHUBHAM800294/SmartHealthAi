"""
Beds Router — Allocation and status tracking for hospital/center beds
"""

from fastapi      import APIRouter, Depends, HTTPException, Query, status
from pydantic     import BaseModel, Field
from typing       import Optional, List
from datetime     import datetime
import logging

from ..middleware.auth_middleware import get_current_user, require_permission, require_roles
from ..config.firebase_config    import get_db
from google.cloud                import firestore

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/beds", tags=["Beds"])

# ------------------------------------
# Schemas
# ------------------------------------
class BedCreate(BaseModel):
    number:           str    = Field(..., min_length=1)
    type:             str    # "General" | "Emergency" | "ICU" | "Maternity" | "Pediatric"
    status:           str    = "available"  # "available" | "occupied" | "maintenance"
    health_center_id: str

class BedUpdate(BaseModel):
    number:           Optional[str] = None
    type:             Optional[str] = None
    status:           Optional[str] = None

class BedAllocate(BaseModel):
    patient_name:     str
    allocated_at:     Optional[str] = None

# ------------------------------------
# Endpoints
# ------------------------------------

@router.get("")
async def get_beds(
    health_center_id: Optional[str] = None,
    type:             Optional[str] = None,
    status:           Optional[str] = None,
    user:             dict          = Depends(get_current_user),
):
    """List beds with optional filters."""
    try:
        db = get_db()
        query = db.collection("beds")
        
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        
        if user_role != "district_admin" and user_center:
            query = query.where("health_center_id", "==", user_center)
        elif health_center_id:
            query = query.where("health_center_id", "==", health_center_id)
            
        if type:
            query = query.where("type", "==", type)
        if status:
            query = query.where("status", "==", status)
            
        docs = query.stream()
        beds = [{"id": d.id, **d.to_dict()} for d in docs]
        return {"beds": beds}
    except Exception as e:
        logger.error(f"Error fetching beds: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch beds list")


@router.get("/summary")
async def get_beds_summary(
    center_id: Optional[str] = Query(None, alias="center_id"),
    user:      dict          = Depends(get_current_user),
):
    """Get summarized bed counts."""
    try:
        db = get_db()
        query = db.collection("beds")
        
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        
        if user_role != "district_admin" and user_center:
            query = query.where("health_center_id", "==", user_center)
        elif center_id:
            query = query.where("health_center_id", "==", center_id)
            
        docs = query.stream()
        beds = [d.to_dict() for d in docs]
        
        summary = {
            "total":       len(beds),
            "available":   len([b for b in beds if b.get("status") == "available"]),
            "occupied":    len([b for b in beds if b.get("status") == "occupied"]),
            "maintenance": len([b for b in beds if b.get("status") == "maintenance"]),
        }
        return summary
    except Exception as e:
        logger.error(f"Error summarising beds: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve bed occupancy summary")


@router.get("/{bed_id}")
async def get_bed(
    bed_id: str,
    user:   dict = Depends(get_current_user),
):
    """Get bed details."""
    try:
        db = get_db()
        doc = db.collection("beds").document(bed_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Bed not found")
            
        bed_data = doc.to_dict()
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        
        if user_role != "district_admin" and user_center:
            if bed_data.get("health_center_id") != user_center:
                raise HTTPException(status_code=403, detail="Access denied.")
                
        return {"id": doc.id, **bed_data}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting bed {bed_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch bed details")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_bed(
    bed:  BedCreate,
    user: dict = Depends(require_roles("health_centre_admin")),
):
    """Add a new bed to a center."""
    try:
        db = get_db()
        
        # Enforce center assignment to admin's center
        data = {
            **bed.model_dump(),
            "health_center_id": user.get("healthCenterId"),
            "patient_name": None,
            "allocated_at": None,
            "created_at": firestore.SERVER_TIMESTAMP
        }
        ref = db.collection("beds").document()
        ref.set(data)
        return {"id": ref.id, "message": "Bed added successfully"}
    except Exception as e:
        logger.error(f"Error creating bed: {e}")
        raise HTTPException(status_code=500, detail="Failed to add bed")


@router.put("/{bed_id}")
async def update_bed(
    bed_id:  str,
    updates: BedUpdate,
    user:    dict = Depends(require_roles("health_centre_admin")),
):
    """Update bed parameters."""
    try:
        db = get_db()
        ref = db.collection("beds").document(bed_id)
        bed_snap = ref.get()
        if not bed_snap.exists:
            raise HTTPException(status_code=404, detail="Bed not found")
            
        bed_data = bed_snap.to_dict()
        user_center = user.get("healthCenterId")
        if bed_data.get("health_center_id") != user_center:
            raise HTTPException(status_code=403, detail="Access denied.")
            
        update_data = {k: v for k, v in updates.model_dump(exclude_none=True).items()}
        ref.update(update_data)
        return {"message": "Bed details updated"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating bed {bed_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update bed details")


@router.post("/{bed_id}/allocate")
async def allocate_bed(
    bed_id:   str,
    payload:  BedAllocate,
    user:     dict = Depends(require_roles("health_centre_admin")),
):
    """Allocate bed to a patient."""
    try:
        db = get_db()
        ref = db.collection("beds").document(bed_id)
        bed_snap = ref.get()
        if not bed_snap.exists:
            raise HTTPException(status_code=404, detail="Bed not found")
            
        bed_data = bed_snap.to_dict()
        user_center = user.get("healthCenterId")
        if bed_data.get("health_center_id") != user_center:
            raise HTTPException(status_code=403, detail="Access denied.")
            
        if bed_data.get("status") == "occupied":
            raise HTTPException(status_code=400, detail="Bed is already occupied")
            
        allocated_time = payload.allocated_at or datetime.now().isoformat()
        
        # Update bed details
        ref.update({
            "status": "occupied",
            "patient_name": payload.patient_name,
            "allocated_at": allocated_time
        })
        
        # In case of high occupancy (e.g. bed occupancy > 90% across the center), generate an alert
        center_id = bed_data.get("health_center_id")
        if center_id:
            # Check occupancy rate for center
            center_beds = [b.to_dict() for b in db.collection("beds").where("health_center_id", "==", center_id).stream()]
            total_beds = len(center_beds)
            occupied_beds = len([b for b in center_beds if b.get("status") == "occupied"])
            
            if total_beds > 0 and (occupied_beds / total_beds) >= 0.9:
                center_name = db.collection("health_centers").document(center_id).get().to_dict().get("name", "Center")
                db.collection("alerts").document().set({
                    "severity": "critical",
                    "title": "High Bed Occupancy",
                    "message": f"{center_name} is at {int((occupied_beds / total_beds) * 100)}% bed occupancy.",
                    "healthCenterId": center_id,
                    "isActive": True,
                    "isRead": False,
                    "createdAt": firestore.SERVER_TIMESTAMP
                })
                
        return {"message": f"Bed allocated to patient {payload.patient_name}"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error allocating bed: {e}")
        raise HTTPException(status_code=500, detail="Failed to allocate bed")


@router.post("/{bed_id}/discharge")
async def discharge_bed(
    bed_id: str,
    user:   dict = Depends(require_roles("health_centre_admin")),
):
    """Discharge patient from a bed, freeing the bed."""
    try:
        db = get_db()
        ref = db.collection("beds").document(bed_id)
        bed_snap = ref.get()
        if not bed_snap.exists:
            raise HTTPException(status_code=404, detail="Bed not found")
            
        bed_data = bed_snap.to_dict()
        user_center = user.get("healthCenterId")
        if bed_data.get("health_center_id") != user_center:
            raise HTTPException(status_code=403, detail="Access denied.")
            
        ref.update({
            "status": "available",
            "patient_name": None,
            "allocated_at": None
        })
        return {"message": "Patient discharged, bed is now available"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error discharging bed: {e}")
        raise HTTPException(status_code=500, detail="Failed to discharge patient from bed")
