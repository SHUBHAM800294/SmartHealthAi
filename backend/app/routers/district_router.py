"""
District Command Router — Aggregates data and coordinates for the district command center
"""

from fastapi      import APIRouter, Depends, HTTPException, Query, status
from typing       import Optional, List
import logging

from ..middleware.auth_middleware import get_current_user, require_permission
from ..config.firebase_config    import get_db
from google.cloud                import firestore

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/district", tags=["District"])

# ------------------------------------
# Endpoints
# ------------------------------------

@router.get("/summary")
async def get_district_summary(user: dict = Depends(require_permission("district"))):
    """Aggregate statistics across all health centers in the district."""
    try:
        db = get_db()
        
        # 1. Total Centers
        centers = list(db.collection("health_centers").stream())
        total_centres = len(centers)
        critical_centres = len([c for c in centers if c.to_dict().get("status") == "critical"])
        
        # 2. Total Patients Today
        patients = list(db.collection("patients").stream())
        total_patients = len(patients)
        
        # 3. Beds Summary
        beds = list(db.collection("beds").stream())
        total_beds = len(beds)
        beds_occupied = len([b for b in beds if b.to_dict().get("status") == "occupied"])
        
        # 4. Doctors Summary
        doctors = list(db.collection("doctors").stream())
        total_doctors = len(doctors)
        doctors_present = len([d for d in doctors if d.to_dict().get("today_status") == "present"])
        
        # 5. Medicine Alerts
        meds = list(db.collection("medicines").stream())
        medicine_alerts = 0
        for m in meds:
            m_data = m.to_dict()
            if m_data.get("quantity", 0) <= m_data.get("min_stock", 0):
                medicine_alerts += 1
                
        return {
            "totalCentres":     total_centres,
            "criticalCentres":   critical_centres,
            "totalPatients":     total_patients,
            "totalBeds":         total_beds,
            "bedsOccupied":      beds_occupied,
            "doctorsPresent":    doctors_present,
            "totalDoctors":      total_doctors,
            "medicineAlerts":    medicine_alerts,
        }
    except Exception as e:
        logger.error(f"Error fetching district summary: {e}")
        raise HTTPException(status_code=500, detail="Failed to load district summary")


@router.get("/critical-centers")
async def get_critical_centers(user: dict = Depends(require_permission("district"))):
    """Retrieve centers flagged with critical status."""
    try:
        db = get_db()
        docs = db.collection("health_centers").where("status", "==", "critical").stream()
        centers = [{"id": d.id, **d.to_dict()} for d in docs]
        return {"critical_centers": centers}
    except Exception as e:
        logger.error(f"Error fetching critical centers: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch critical centers list")


@router.get("/heatmap")
async def get_heatmap_data(user: dict = Depends(require_permission("district"))):
    """Retrieve latitude/longitude coordinates and risk level mappings for the district heatmap."""
    try:
        db = get_db()
        docs = db.collection("health_centers").stream()
        points = []
        for d in docs:
            data = d.to_dict()
            points.append({
                "name":   data.get("name"),
                "lat":    data.get("lat"),
                "lng":    data.get("lng"),
                "status": data.get("status"), # normal -> green, warning -> yellow, critical -> red
            })
        return {"heatmap": points}
    except Exception as e:
        logger.error(f"Error compiling heatmap data: {e}")
        raise HTTPException(status_code=500, detail="Failed to load geographic heatmap")


@router.get("/alerts")
async def get_district_alerts(user: dict = Depends(require_permission("district"))):
    """Retrieve active district-wide alerts."""
    try:
        db = get_db()
        docs = db.collection("alerts").where("isActive", "==", True).stream()
        alerts = [{"id": d.id, **d.to_dict()} for d in docs]
        return {"alerts": alerts}
    except Exception as e:
        logger.error(f"Error fetching district alerts: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch alerts list")
