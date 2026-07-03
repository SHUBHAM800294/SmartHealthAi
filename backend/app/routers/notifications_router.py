"""
Notifications Router — Manages user alerts, notifications, and FCM registration tokens
"""

from fastapi      import APIRouter, Depends, HTTPException, Query, status
from pydantic     import BaseModel
from typing       import Optional, List
import logging

from ..middleware.auth_middleware import get_current_user
from ..config.firebase_config    import get_db
from google.cloud                import firestore

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/notifications", tags=["Notifications"])

# ------------------------------------
# Schemas
# ------------------------------------
class FCMTokenSave(BaseModel):
    token:            str

# ------------------------------------
# Endpoints
# ------------------------------------

@router.get("")
async def get_notifications(
    limit: int  = Query(30, ge=1, le=100),
    user:  dict = Depends(get_current_user),
):
    """Retrieve notifications for the authenticated user."""
    try:
        db = get_db()
        user_uid = user.get("uid")
        
        # In a real environment, query notifications where userId == uid
        # We can also fetch general alerts as notifications
        docs = db.collection("notifications")\
                 .where("userId", "==", user_uid)\
                 .order_by("createdAt", direction=firestore.Query.DESCENDING)\
                 .limit(limit)\
                 .stream()
                 
        notifications = [{"id": d.id, **d.to_dict()} for d in docs]
        
        # If empty, return a list based on general active alerts as fallback notifications
        if not notifications:
            alert_docs = db.collection("alerts").limit(limit).stream()
            notifications = []
            for d in alert_docs:
                a_data = d.to_dict()
                notifications.append({
                    "id":        d.id,
                    "title":     a_data.get("title", "Notification"),
                    "message":   a_data.get("message", ""),
                    "isRead":    a_data.get("isRead", False),
                    "createdAt": a_data.get("createdAt"),
                })
        return notifications
    except Exception as e:
        logger.error(f"Error getting notifications: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve notifications")


@router.put("/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    user:            dict = Depends(get_current_user),
):
    """Mark a specific notification as read."""
    try:
        db = get_db()
        # Look in notifications collection first
        ref = db.collection("notifications").document(notification_id)
        if ref.get().exists:
            ref.update({"isRead": True, "readAt": firestore.SERVER_TIMESTAMP})
        else:
            # Check alerts collection in case fallback alert was used
            alert_ref = db.collection("alerts").document(notification_id)
            if alert_ref.get().exists:
                alert_ref.update({"isRead": True, "readAt": firestore.SERVER_TIMESTAMP})
            else:
                raise HTTPException(status_code=404, detail="Notification not found")
                
        return {"message": "Notification marked as read"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error marking notification read: {e}")
        raise HTTPException(status_code=500, detail="Failed to update notification status")


@router.put("/read-all")
async def mark_all_notifications_read(
    user: dict = Depends(get_current_user),
):
    """Mark all active notifications for the current user as read."""
    try:
        db = get_db()
        user_uid = user.get("uid")
        
        # Fetch user's unread notifications
        docs = db.collection("notifications")\
                 .where("userId", "==", user_uid)\
                 .where("isRead", "==", False)\
                 .stream()
                 
        batch = db.batch()
        count = 0
        for d in docs:
            batch.update(db.collection("notifications").document(d.id), {"isRead": True, "readAt": firestore.SERVER_TIMESTAMP})
            count += 1
            
        # Also mark alerts as read for the user's center or district
        user_center = user.get("healthCenterId")
        if user_center:
            alerts = db.collection("alerts").where("healthCenterId", "==", user_center).where("isRead", "==", False).stream()
        else:
            alerts = db.collection("alerts").where("isRead", "==", False).stream()
            
        for d in alerts:
            batch.update(db.collection("alerts").document(d.id), {"isRead": True, "readAt": firestore.SERVER_TIMESTAMP})
            count += 1
            
        if count > 0:
            batch.commit()
            
        return {"message": f"Successfully marked {count} notifications/alerts as read"}
    except Exception as e:
        logger.error(f"Error marking all notifications read: {e}")
        raise HTTPException(status_code=500, detail="Failed to mark all notifications as read")


@router.post("/fcm-token")
async def save_fcm_token(
    payload: FCMTokenSave,
    user:    dict = Depends(get_current_user),
):
    """Register or update user's FCM Token for push notifications."""
    try:
        db = get_db()
        user_uid = user.get("uid")
        
        # Save token in users collection
        db.collection("users").document(user_uid).update({
            "fcmToken": payload.token,
            "updatedAt": firestore.SERVER_TIMESTAMP
        })
        return {"message": "FCM registration token updated successfully"}
    except Exception as e:
        logger.error(f"Error saving FCM token: {e}")
        raise HTTPException(status_code=500, detail="Failed to save FCM registration token")
