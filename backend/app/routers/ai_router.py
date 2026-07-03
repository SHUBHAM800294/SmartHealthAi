"""
AI Router — Gemini-powered endpoints
"""

from fastapi         import APIRouter, Depends, HTTPException, Query, status
from pydantic        import BaseModel
from typing          import List, Optional
from datetime        import datetime, timedelta
import logging

from ..middleware.auth_middleware import get_current_user
from ..config.firebase_config    import get_db
from ..services.gemini_service   import (
    ai_chat, forecast_medicine_demand, forecast_patient_footfall,
    generate_district_report, get_ai_recommendations,
    calculate_risk_score, translate_text, get_insights_from_gemini,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ai", tags=["AI"])


# ------------------------------------
# Request / Response Models
# ------------------------------------
class ChatMessage(BaseModel):
    role:    str    # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    language: str = "en"
    context:  Optional[dict] = None


class ChatResponse(BaseModel):
    reply:   str
    tokens:  Optional[int] = None


class ForecastRequest(BaseModel):
    type:            str    # "medicine" | "patient" | "disease"
    medicine_name:   Optional[str]   = None
    current_stock:   Optional[int]   = None
    daily_consumption: Optional[float] = None
    health_centre:   Optional[str]   = None
    historical_data: Optional[list]  = None


class ReportRequest(BaseModel):
    type:        str    # "daily" | "weekly" | "monthly" | "district"
    report_data: Optional[dict] = None


class TranslateRequest(BaseModel):
    text:            str
    target_language: str


# ------------------------------------
# Endpoints
# ------------------------------------

@router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(
    request: ChatRequest,
    user:    dict = Depends(get_current_user),
):
    """
    Multi-turn AI chat with Gemini.
    Supports multilingual responses based on the language parameter.
    """
    try:
        messages_dicts = [{"role": m.role, "content": m.content} for m in request.messages]
        reply          = await ai_chat(messages_dicts, request.language, request.context)
        return ChatResponse(reply=reply)
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail="AI service temporarily unavailable")


@router.post("/forecast")
async def get_forecast(
    request: ForecastRequest,
    user:    dict = Depends(get_current_user),
):
    """Generate AI-powered forecasts for medicine demand or patient footfall."""
    try:
        if request.type == "medicine":
            return await forecast_medicine_demand(
                medicine_name     = request.medicine_name or "",
                current_stock     = request.current_stock or 0,
                daily_consumption = request.daily_consumption or 1.0,
                health_centre     = request.health_centre or "Unknown",
                historical_data   = request.historical_data,
            )
        elif request.type == "patient":
            return await forecast_patient_footfall(
                health_centre       = request.health_centre or "Unknown",
                historical_patients = request.historical_data or [],
            )
        else:
            raise HTTPException(status_code=400, detail=f"Unknown forecast type: {request.type}")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Forecast error: {e}")
        raise HTTPException(status_code=500, detail="Forecast generation failed")


@router.post("/recommendations")
async def get_recommendations(
    data: dict,
    user: dict = Depends(get_current_user),
):
    """Get AI-powered operational recommendations for the district."""
    try:
        return await get_ai_recommendations(data)
    except Exception as e:
        logger.error(f"Recommendations error: {e}")
        raise HTTPException(status_code=500, detail="Recommendation generation failed")


@router.post("/reports")
async def generate_report(
    request: ReportRequest,
    user:    dict = Depends(get_current_user),
):
    """Generate AI-written health reports."""
    try:
        report = await generate_district_report(
            report_data = request.report_data or {},
            report_type = request.type,
        )
        return {"content": report, "type": request.type}
    except Exception as e:
        logger.error(f"Report error: {e}")
        raise HTTPException(status_code=500, detail="Report generation failed")


@router.get("/risk-score/{centre_id}")
async def get_risk_score(
    centre_id: str,
    user:      dict = Depends(get_current_user),
):
    """Calculate AI risk score for a health centre."""
    try:
        db = get_db()
        
        # 1. Medicines stock metrics
        meds = db.collection("medicines").where("health_center_id", "==", centre_id).stream()
        total_meds = 0
        low_stock_meds = 0
        for m in meds:
            m_data = m.to_dict()
            total_meds += 1
            if m_data.get("quantity", 0) <= m_data.get("min_stock", 0):
                low_stock_meds += 1
        med_ratio = int((low_stock_meds / total_meds * 100)) if total_meds > 0 else 0
        medicine_stock = f"{med_ratio}% of medicines below minimum stock"
        
        # 2. Bed occupancy
        beds = list(db.collection("beds").where("health_center_id", "==", centre_id).stream())
        total_beds = len(beds)
        occupied_beds = len([b for b in beds if b.to_dict().get("status") == "occupied"])
        bed_occ = f"{int(occupied_beds/total_beds*100)}%" if total_beds > 0 else "0%"
        
        # 3. Doctor present
        docs = list(db.collection("doctors").where("health_center_id", "==", centre_id).stream())
        total_docs = len(docs)
        present_docs = len([d for d in docs if d.to_dict().get("today_status") == "present"])
        doctor_present = f"{present_docs}/{total_docs}"
        
        # 4. Patients today
        tz_offset = timedelta(hours=5, minutes=30)
        now_ist = datetime.utcnow() + tz_offset
        start_dt = datetime(now_ist.year, now_ist.month, now_ist.day, 0, 0, 0) - tz_offset
        end_dt = datetime(now_ist.year, now_ist.month, now_ist.day, 23, 59, 59) - tz_offset
        
        patients = db.collection("patients")\
                     .where("health_center_id", "==", centre_id)\
                     .where("created_at", ">=", start_dt)\
                     .where("created_at", "<=", end_dt).stream()
        patients_today = len(list(patients))
        
        centre_data = {
            "centre_id":       centre_id,
            "medicine_stock":  medicine_stock,
            "bed_occupancy":   bed_occ,
            "doctor_present":  doctor_present,
            "patients_today":  patients_today,
        }
        return await calculate_risk_score(centre_data)
    except Exception as e:
        logger.error(f"Risk score error: {e}")
        raise HTTPException(status_code=500, detail="Risk score calculation failed")


@router.post("/translate")
async def translate(
    request: TranslateRequest,
    user:    dict = Depends(get_current_user),
):
    """Translate text to target language using Gemini."""
    try:
        translated = await translate_text(request.text, request.target_language)
        return {"translated": translated, "language": request.target_language}
    except Exception as e:
        logger.error(f"Translation error: {e}")
        raise HTTPException(status_code=500, detail="Translation failed")


@router.get("/insights")
async def get_insights(
    center_id: Optional[str] = Query(None, alias="center_id"),
    user:      dict          = Depends(get_current_user),
):
    """Get proactive AI insights for the current user's context."""
    try:
        db = get_db()
        
        # Aggregate statistics
        # Today patients
        tz_offset = timedelta(hours=5, minutes=30)
        now_ist = datetime.utcnow() + tz_offset
        start_dt = datetime(now_ist.year, now_ist.month, now_ist.day, 0, 0, 0) - tz_offset
        end_dt = datetime(now_ist.year, now_ist.month, now_ist.day, 23, 59, 59) - tz_offset
        
        patients_ref = db.collection("patients")
        if center_id:
            patients_ref = patients_ref.where("health_center_id", "==", center_id)
        today_patients = len(list(patients_ref.where("created_at", ">=", start_dt).where("created_at", "<=", end_dt).stream()))
        
        # Medicine alerts
        meds_query = db.collection("medicines")
        if center_id:
            meds_query = meds_query.where("health_center_id", "==", center_id)
        meds_docs = meds_query.stream()
        medicine_alerts = 0
        for m in meds_docs:
            m_data = m.to_dict()
            if m_data.get("quantity", 0) <= m_data.get("min_stock", 0):
                medicine_alerts += 1
                
        # Beds occupancy
        beds_query = db.collection("beds")
        if center_id:
            beds_query = beds_query.where("health_center_id", "==", center_id)
        beds_list = list(beds_query.stream())
        total_beds = len(beds_list)
        available_beds = len([b for b in beds_list if b.to_dict().get("status") == "available"])
        
        # Doctor attendance
        docs_query = db.collection("doctors")
        if center_id:
            docs_query = docs_query.where("health_center_id", "==", center_id)
        docs_list = list(docs_query.stream())
        total_doctors = len(docs_list)
        doctor_attendance = len([d for d in docs_list if d.to_dict().get("today_status") == "present"])
        
        # Health centers critical (if district-wide)
        critical_centres = 0
        if not center_id:
            centers_docs = db.collection("health_centers").stream()
            critical_centres = len([c for c in centers_docs if c.to_dict().get("status") == "critical"])
            
        district_data = {
            "total_patients": today_patients,
            "medicine_alerts": medicine_alerts,
            "available_beds": available_beds,
            "total_beds": total_beds,
            "doctor_attendance": doctor_attendance,
            "total_doctors": total_doctors,
            "critical_centres": critical_centres,
        }
        
        return await get_insights_from_gemini(district_data)
        
    except Exception as e:
        logger.error(f"Error compiling insights: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve AI insights")
