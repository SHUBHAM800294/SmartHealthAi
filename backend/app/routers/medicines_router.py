"""
Medicines Router — Complete CRUD and stock/alert tracking for medicine inventory
"""

from fastapi      import APIRouter, Depends, HTTPException, Query, status
from pydantic     import BaseModel, Field
from typing       import Optional, List
import logging
from datetime     import datetime, timedelta

from ..middleware.auth_middleware import require_permission, require_roles
from ..config.firebase_config    import get_db
from google.cloud                import firestore

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/medicines", tags=["Medicines"])

# ------------------------------------
# Schemas
# ------------------------------------
class MedicineCreate(BaseModel):
    name:             str  = Field(..., min_length=2)
    category:         str
    quantity:         int  = Field(..., ge=0)
    min_stock:        int  = Field(..., ge=0)
    unit:             str  = "tablets"
    expiry_date:      str  # YYYY-MM-DD
    supplier:         Optional[str] = None
    batch_no:         Optional[str] = None
    health_center_id: Optional[str] = None

class MedicineUpdate(BaseModel):
    name:             Optional[str] = None
    category:         Optional[str] = None
    quantity:         Optional[int] = None
    min_stock:        Optional[int] = None
    unit:             Optional[str] = None
    expiry_date:      Optional[str] = None
    supplier:         Optional[str] = None
    batch_no:         Optional[str] = None

class StockUpdate(BaseModel):
    quantity_change:  int
    reason:           str   # "procurement" | "dispensed" | "expired" | "transfer"
    notes:            Optional[str] = None

# ------------------------------------
# Endpoints
# ------------------------------------

@router.get("")
async def get_medicines(
    health_center_id: Optional[str] = None,
    category:         Optional[str] = None,
    status:           Optional[str] = None,
    q:                Optional[str] = None, # Search query
    page:             int = Query(1, ge=1),
    page_size:        int = Query(50, ge=1, le=100),
    user:             dict = Depends(require_permission("medicines")),
):
    """Get medicines list with search, pagination, and status filters."""
    try:
        db = get_db()
        query = db.collection("medicines")
        
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        
        if user_role != "district_admin" and user_center:
            query = query.where("health_center_id", "==", user_center)
        elif health_center_id:
            query = query.where("health_center_id", "==", health_center_id)
            
        if category:
            query = query.where("category", "==", category)
            
        docs = query.stream()
        result = [{"id": d.id, **d.to_dict()} for d in docs]
        
        # Calculate status dynamically and filter
        for med in result:
            qty = med.get("quantity", 0)
            min_q = med.get("min_stock", 0)
            med["status"] = (
                "critical" if qty <= min_q * 0.5 else
                "warning"  if qty <= min_q        else
                "normal"
            )
            
        if status and status != "all":
            result = [m for m in result if m["status"] == status]
            
        if q:
            q_lower = q.lower()
            result = [
                m for m in result
                if q_lower in m.get("name", "").lower() 
                or q_lower in m.get("category", "").lower()
                or q_lower in m.get("supplier", "").lower()
                or q_lower in m.get("batch_no", "").lower()
            ]
            
        total = len(result)
        start = (page - 1) * page_size
        paginated = result[start:start + page_size]
        
        return {"medicines": paginated, "total": total}
        
    except Exception as e:
        logger.error(f"Get medicines error: {e}")
        return {"medicines": [], "total": 0}


@router.get("/low-stock")
async def get_low_stock(user: dict = Depends(require_permission("medicines"))):
    """Get all medicines below minimum stock level."""
    try:
        db = get_db()
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        
        query = db.collection("medicines")
        if user_role != "district_admin" and user_center:
            query = query.where("health_center_id", "==", user_center)
            
        docs = query.stream()
        low = []
        for d in docs:
            data = d.to_dict()
            if data.get("quantity", 0) <= data.get("min_stock", 0):
                low.append({"id": d.id, **data})
        return {"medicines": low, "count": len(low)}
    except Exception as e:
        return {"medicines": [], "error": str(e)}


@router.get("/expiring-soon")
async def get_expiring_soon(
    days: int = Query(30, ge=1, le=90),
    user: dict = Depends(require_permission("medicines")),
):
    """Get medicines expiring within the specified number of days."""
    try:
        db = get_db()
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        
        query = db.collection("medicines")
        if user_role != "district_admin" and user_center:
            query = query.where("health_center_id", "==", user_center)
            
        cutoff = (datetime.now() + timedelta(days=days)).strftime("%Y-%m-%d")
        docs = query.stream()
        expiring = []
        for d in docs:
            data = d.to_dict()
            if data.get("expiry_date", "9999-12-31") <= cutoff:
                expiring.append({"id": d.id, **data})
        return {"medicines": expiring, "count": len(expiring)}
    except Exception as e:
        return {"medicines": [], "error": str(e)}


@router.get("/categories")
async def get_categories(user: dict = Depends(require_permission("medicines"))):
    """Get all medicine categories."""
    return {
        "categories": [
            "Antibiotics", "Analgesics", "Antivirals", "Antifungals",
            "Antimalaria", "Antidiabetics", "Antihypertensives", "Vaccines",
            "ORS/Fluids", "Vitamins", "Antacids", "Antihistamines",
            "Antiseptics", "Surgical Supplies", "Other",
        ]
    }


@router.get("/{medicine_id}")
async def get_medicine(
    medicine_id: str,
    user:        dict = Depends(require_permission("medicines")),
):
    """Get medicine details."""
    try:
        db = get_db()
        doc = db.collection("medicines").document(medicine_id).get()
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Medicine not found")
        
        med_data = doc.to_dict()
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        if user_role != "district_admin" and user_center:
            if med_data.get("health_center_id") != user_center:
                raise HTTPException(status_code=403, detail="Access denied.")
                
        return {"id": doc.id, **med_data}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching medicine {medicine_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch medicine details")


@router.post("")
async def create_medicine(
    medicine: MedicineCreate,
    user:     dict = Depends(require_roles("health_centre_admin")),
):
    """Add a new medicine to inventory."""
    try:
        db = get_db()
        
        # Enforce registration to admin's health center
        data = {
            **medicine.model_dump(exclude_none=True),
            "health_center_id": user.get("healthCenterId"),
            "created_at":    firestore.SERVER_TIMESTAMP,
            "updated_at":    firestore.SERVER_TIMESTAMP,
            "created_by":    user.get("uid"),
        }
        ref = db.collection("medicines").document()
        ref.set(data)
        return {"id": ref.id, "message": "Medicine added"}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to add medicine")


@router.put("/{medicine_id}")
async def update_medicine(
    medicine_id: str,
    updates:     MedicineUpdate,
    user:        dict = Depends(require_roles("health_centre_admin")),
):
    """Update medicine parameters."""
    try:
        db = get_db()
        ref = db.collection("medicines").document(medicine_id)
        doc_snap = ref.get()
        if not doc_snap.exists:
            raise HTTPException(status_code=404, detail="Medicine not found")
            
        med_data = doc_snap.to_dict()
        user_center = user.get("healthCenterId")
        if med_data.get("health_center_id") != user_center:
            raise HTTPException(status_code=403, detail="Access denied.")
            
        update_data = {k: v for k, v in updates.model_dump(exclude_none=True).items()}
        update_data["updated_at"] = firestore.SERVER_TIMESTAMP
        ref.update(update_data)
        return {"message": "Medicine updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating medicine: {e}")
        raise HTTPException(status_code=500, detail="Failed to update medicine details")


@router.delete("/{medicine_id}")
async def delete_medicine(
    medicine_id: str,
    user:        dict = Depends(require_roles("health_centre_admin")),
):
    """Delete a medicine record from inventory."""
    try:
        db = get_db()
        ref = db.collection("medicines").document(medicine_id)
        doc_snap = ref.get()
        if not doc_snap.exists:
            raise HTTPException(status_code=404, detail="Medicine not found")
            
        med_data = doc_snap.to_dict()
        user_center = user.get("healthCenterId")
        if med_data.get("health_center_id") != user_center:
            raise HTTPException(status_code=403, detail="Access denied.")
            
        ref.delete()
        return {"message": "Medicine deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting medicine: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete medicine")


@router.get("/{medicine_id}/stock-history")
async def get_stock_history(
    medicine_id: str,
    limit:       int = Query(30, ge=1, le=100),
    user:        dict = Depends(require_permission("medicines")),
):
    """Retrieve history of stock adjustments/transactions for a medicine."""
    try:
        db = get_db()
        doc_snap = db.collection("medicines").document(medicine_id).get()
        if not doc_snap.exists:
            raise HTTPException(status_code=404, detail="Medicine not found")
            
        med_data = doc_snap.to_dict()
        user_role = user.get("role", "")
        user_center = user.get("healthCenterId")
        if user_role != "district_admin" and user_center:
            if med_data.get("health_center_id") != user_center:
                raise HTTPException(status_code=403, detail="Access denied.")
                
        docs = db.collection("stock_logs")\
                 .where("medicine_id", "==", medicine_id)\
                 .order_by("timestamp", direction=firestore.Query.DESCENDING)\
                 .limit(limit)\
                 .stream()
        logs = [{"id": d.id, **d.to_dict()} for d in docs]
        return logs
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching stock logs for {medicine_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve stock logs")


@router.post("/{medicine_id}/stock-update")
async def update_stock(
    medicine_id: str,
    update:      StockUpdate,
    user:        dict = Depends(require_roles("health_centre_admin")),
):
    """Update stock level, record transactions log, and automatically trigger low-stock alerts."""
    try:
        db = get_db()
        ref = db.collection("medicines").document(medicine_id)
        doc_snap = ref.get()
        if not doc_snap.exists:
            raise HTTPException(status_code=404, detail="Medicine not found")
            
        med_data = doc_snap.to_dict()
        user_center = user.get("healthCenterId")
        if med_data.get("health_center_id") != user_center:
            raise HTTPException(status_code=403, detail="Access denied.")
            
        current_qty = med_data.get("quantity", 0)
        new_qty = max(0, current_qty + update.quantity_change)
        
        ref.update({"quantity": new_qty, "updated_at": firestore.SERVER_TIMESTAMP})
        
        # Log stock change
        db.collection("stock_logs").document().set({
            "medicine_id":     medicine_id,
            "quantity_change": update.quantity_change,
            "new_quantity":    new_qty,
            "reason":          update.reason,
            "notes":           update.notes,
            "updated_by":      user.get("uid"),
            "timestamp":       firestore.SERVER_TIMESTAMP,
        })
        
        # Automatic alert generation when stock drops below threshold
        min_stock = med_data.get("min_stock", 0)
        if new_qty <= min_stock:
            center_id = med_data.get("health_center_id", "")
            center_name = "Health Centre"
            if center_id:
                c_snap = db.collection("health_centers").document(center_id).get()
                if c_snap.exists:
                    center_name = c_snap.to_dict().get("name", center_name)
                    
            db.collection("alerts").document().set({
                "severity": "critical" if new_qty <= min_stock * 0.5 else "warning",
                "title": "Medicine Stock Critical",
                "message": f"'{med_data.get('name')}' is low at {center_name}: {new_qty} units left.",
                "healthCenterId": center_id,
                "isActive": True,
                "isRead": False,
                "createdAt": firestore.SERVER_TIMESTAMP
            })
            
        return {"message": "Stock updated", "new_quantity": new_qty}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating stock: {e}")
        raise HTTPException(status_code=500, detail="Failed to update stock levels")
