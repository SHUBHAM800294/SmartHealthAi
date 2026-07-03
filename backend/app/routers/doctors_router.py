"""
Doctors Router — Profile and attendance/leave tracking for medical staff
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
router = APIRouter(prefix="/doctors", tags=["Doctors"])

# ------------------------------------
# Schemas
# ------------------------------------
class DoctorCreate(BaseModel):
    name:             str    = Field(..., min_length=2, max_length=100)
    specialization:   str
    department:       str
    health_center_id: str
    shift:            str    = "Morning"  # "Morning" | "Evening"
    email:            Optional[str] = None

class DoctorUpdate(BaseModel):
    name:             Optional[str] = None
    specialization:   Optional[str] = None
    department:       Optional[str] = None
    shift:            Optional[str] = None
    today_status:     Optional[str] = None
    on_leave:         Optional[bool] = None

class AttendanceMark(BaseModel):
    status:           str    # "present" | "absent"
    date:             str    # "YYYY-MM-DD"

class LeaveApply(BaseModel):
    start_date:       str    # "YYYY-MM-DD"
    end_date:         str    # "YYYY-MM-DD"
    reason:           str

# ------------------------------------
# Endpoints
# ------------------------------------

@router.get("")
async def get_doctors(
    health_center_id: Optional[str] = None,
    department:       Optional[str] = None,
    user:             dict          = Depends(get_current_user),
):
    """List all doctors with optional filters."""
    try:
        db = get_db()
        query = db.collection("doctors")
        
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        
        if user_role != "district_admin" and user_center:
            query = query.where("health_center_id", "==", user_center)
        elif health_center_id:
            query = query.where("health_center_id", "==", health_center_id)
            
        if department:
            query = query.where("department", "==", department)
            
        docs = query.stream()
        doctors = [{"id": d.id, **d.to_dict()} for d in docs]
        return {"doctors": doctors}
    except Exception as e:
        logger.error(f"Error fetching doctors: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch doctors list")


@router.get("/availability")
async def get_availability(
    center_id: Optional[str] = Query(None, alias="center_id"),
    user:      dict          = Depends(get_current_user),
):
    """Get count or list of available doctors at a center."""
    try:
        db = get_db()
        query = db.collection("doctors").where("today_status", "==", "present")
        
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        
        if user_role != "district_admin" and user_center:
            query = query.where("health_center_id", "==", user_center)
        elif center_id:
            query = query.where("health_center_id", "==", center_id)
            
        docs = query.stream()
        doctors = [{"id": d.id, **d.to_dict()} for d in docs]
        return {"available_doctors": doctors, "count": len(doctors)}
    except Exception as e:
        logger.error(f"Error checking availability: {e}")
        raise HTTPException(status_code=500, detail="Failed to check doctors availability")


@router.get("/{doctor_id}")
async def get_doctor(
    doctor_id: str,
    user:      dict = Depends(get_current_user),
):
    """Get a specific doctor's profile."""
    try:
        db = get_db()
        doc = db.collection("doctors").document(doctor_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Doctor profile not found")
            
        doc_data = doc.to_dict()
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        
        if user_role != "district_admin" and user_center:
            if doc_data.get("health_center_id") != user_center:
                raise HTTPException(status_code=403, detail="Access denied.")
                
        return {"id": doc.id, **doc_data}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting doctor {doctor_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch doctor profile")


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_doctor(
    doctor: DoctorCreate,
    user:   dict = Depends(require_roles("district_admin")),
):
    """Add a new doctor to the registry."""
    try:
        db = get_db()
        data = {
            **doctor.model_dump(exclude_none=True),
            "today_status": "present",
            "on_leave": False,
            "created_at": firestore.SERVER_TIMESTAMP
        }
        ref = db.collection("doctors").document()
        ref.set(data)
        return {"id": ref.id, "message": "Doctor registered successfully"}
    except Exception as e:
        logger.error(f"Error creating doctor: {e}")
        raise HTTPException(status_code=500, detail="Failed to register doctor")


@router.put("/{doctor_id}")
async def update_doctor(
    doctor_id: str,
    updates:   DoctorUpdate,
    user:      dict = Depends(require_roles("district_admin")),
):
    """Update doctor profile details."""
    try:
        db = get_db()
        ref = db.collection("doctors").document(doctor_id)
        if not ref.get().exists:
            raise HTTPException(status_code=404, detail="Doctor not found")
            
        update_data = {k: v for k, v in updates.model_dump(exclude_none=True).items()}
        ref.update(update_data)
        return {"message": "Doctor profile updated"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating doctor {doctor_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update doctor profile")


@router.delete("/{doctor_id}")
async def delete_doctor(
    doctor_id: str,
    user:      dict = Depends(require_roles("district_admin")),
):
    """Remove a doctor from the registry."""
    try:
        db = get_db()
        ref = db.collection("doctors").document(doctor_id)
        if not ref.get().exists:
            raise HTTPException(status_code=404, detail="Doctor not found")
        ref.delete()
        return {"message": "Doctor profile deleted"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting doctor {doctor_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete doctor")


@router.post("/{doctor_id}/attendance")
async def mark_attendance(
    doctor_id:  str,
    attendance: AttendanceMark,
    user:       dict = Depends(require_roles("health_centre_admin")),
):
    """Mark doctor's daily attendance."""
    try:
        db = get_db()
        doc_ref = db.collection("doctors").document(doctor_id)
        doc_snap = doc_ref.get()
        if not doc_snap.exists:
            raise HTTPException(status_code=404, detail="Doctor not found")
            
        doc_data = doc_snap.to_dict()
        user_center = user.get("healthCenterId")
        if doc_data.get("health_center_id") != user_center:
            raise HTTPException(status_code=403, detail="Access denied. Doctor belongs to another health centre.")
            
        # Update today_status
        doc_ref.update({"today_status": attendance.status})
        
        # Log to attendance subcollection
        db.collection("attendance").document().set({
            "doctor_id": doctor_id,
            "status": attendance.status,
            "date": attendance.date,
            "timestamp": firestore.SERVER_TIMESTAMP,
            "marked_by": user.get("uid"),
            "healthCenterId": user_center,
        })
        })
        
        # In case of doctor absence, generate alert
        if attendance.status == "absent":
            doc_name = doc_ref.get().to_dict().get("name", "Doctor")
            db.collection("alerts").document().set({
                "severity": "warning",
                "title": "Doctor Absent",
                "message": f"{doc_name} marked absent on {attendance.date}",
                "healthCenterId": doc_ref.get().to_dict().get("health_center_id", ""),
                "isActive": True,
                "isRead": False,
                "createdAt": firestore.SERVER_TIMESTAMP
            })
            
        return {"message": "Attendance marked successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error marking attendance: {e}")
        raise HTTPException(status_code=500, detail="Failed to mark attendance")


@router.get("/{doctor_id}/attendance")
async def get_attendance(
    doctor_id: str,
    limit:     int = Query(30, ge=1, le=100),
    user:      dict = Depends(get_current_user),
):
    """Get attendance logs for a doctor."""
    try:
        db = get_db()
        docs = db.collection("attendance")\
                 .where("doctor_id", "==", doctor_id)\
                 .order_by("date", direction=firestore.Query.DESCENDING)\
                 .limit(limit)\
                 .stream()
        logs = [{"id": d.id, **d.to_dict()} for d in docs]
        return {"attendance_logs": logs}
    except Exception as e:
        logger.error(f"Error getting attendance history: {e}")
        raise HTTPException(status_code=500, detail="Failed to get attendance history")


@router.post("/{doctor_id}/leave")
async def apply_leave(
    doctor_id: str,
    leave:     LeaveApply,
    user:      dict = Depends(get_current_user),
):
    """Apply for doctor leave."""
    try:
        db = get_db()
        ref = db.collection("doctors").document(doctor_id)
        if not ref.get().exists:
            raise HTTPException(status_code=404, detail="Doctor not found")
            
        # Log leave request
        leave_ref = db.collection("leaves").document()
        leave_ref.set({
            "doctor_id": doctor_id,
            "start_date": leave.start_date,
            "end_date": leave.end_date,
            "reason": leave.reason,
            "status": "pending",
            "created_at": firestore.SERVER_TIMESTAMP
        })
        return {"id": leave_ref.id, "message": "Leave application submitted"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error applying for leave: {e}")
        raise HTTPException(status_code=500, detail="Failed to submit leave request")


@router.put("/{doctor_id}/leave/{leave_id}/approve")
async def approve_leave(
    doctor_id: str,
    leave_id:  str,
    user:      dict = Depends(require_permission("doctors")),
):
    """Approve or deny a leave application."""
    try:
        db = get_db()
        leave_ref = db.collection("leaves").document(leave_id)
        leave_snap = leave_ref.get()
        if not leave_snap.exists:
            raise HTTPException(status_code=404, detail="Leave request not found")
            
        # Update leave status
        leave_ref.update({"status": "approved", "approved_at": firestore.SERVER_TIMESTAMP})
        
        # Update doctor's on_leave and today_status to reflect leave
        db.collection("doctors").document(doctor_id).update({
            "on_leave": True,
            "today_status": "absent"
        })
        return {"message": "Leave approved"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error approving leave: {e}")
        raise HTTPException(status_code=500, detail="Failed to approve leave")
