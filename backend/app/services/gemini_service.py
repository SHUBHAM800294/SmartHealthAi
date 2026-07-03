"""
Google Gemini AI Service
Handles all AI operations: forecasting, recommendations, chat, reports, translation
All operations call the real Google Gemini API.
"""

import google.generativeai as genai
from google.generativeai.types import HarmCategory, HarmBlockThreshold
import logging
import json
from typing import Optional
from tenacity import retry, stop_after_attempt, wait_exponential
from cachetools import TTLCache
from ..config.settings import settings

logger = logging.getLogger(__name__)

# In-memory cache for AI responses (avoid duplicate API calls)
_response_cache = TTLCache(maxsize=100, ttl=settings.CACHE_TTL_SECONDS)

# ------------------------------------
# Initialize Gemini
# ------------------------------------
def init_gemini():
    if settings.GEMINI_API_KEY:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        logger.info("✅ Gemini AI initialized")
    else:
        logger.error("❌ GEMINI_API_KEY is not set in settings!")
        raise ValueError("GEMINI_API_KEY environment variable is required. Please set it in your .env file.")

# Safety settings (allow health-related content)
SAFETY_SETTINGS = {
    HarmCategory.HARM_CATEGORY_HARASSMENT:        HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    HarmCategory.HARM_CATEGORY_HATE_SPEECH:       HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
    HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT: HarmBlockThreshold.BLOCK_ONLY_HIGH,
}

# Generation config
GENERATION_CONFIG = genai.GenerationConfig(
    max_output_tokens = settings.GEMINI_MAX_OUTPUT_TOKENS,
    temperature       = settings.GEMINI_TEMPERATURE,
)

def _get_model():
    """Get configured Gemini model instance."""
    if not settings.GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY is not set. Please set the GEMINI_API_KEY environment variable.")
    return genai.GenerativeModel(
        model_name         = settings.GEMINI_MODEL,
        generation_config  = GENERATION_CONFIG,
        safety_settings    = SAFETY_SETTINGS,
        system_instruction = SYSTEM_PROMPT,
    )

# ------------------------------------
# System Prompt
# ------------------------------------
SYSTEM_PROMPT = """
You are an expert AI Health Operations Assistant for India's District Health Administration.
You are integrated into the Smart Health Command Center — an AI platform managing PHCs (Primary Health Centres) 
    and CHCs (Community Health Centres) across a district.

Your responsibilities:
1. Analyze real-time health data (medicine stock, patient counts, bed occupancy, doctor attendance)
2. Generate actionable recommendations for district health officers
3. Predict medicine shortages, patient load spikes, and operational issues
4. Answer operational health questions clearly and concisely
5. Generate professional district health reports
6. Format output strictly as markdown or requested JSON strings

Guidelines:
- Be concise, data-driven, and actionable
- Always prioritize patient safety in recommendations  
- When suggesting medicine redistribution, specify quantities and source/destination centres
- Identify patterns that signal disease outbreaks early
- Use Indian healthcare context (PHC, CHC, CMHO, ASHA workers, NHM)
- Respond in the same language as the user's question
- Format output as structured markdown for clarity
"""

def _clean_json_text(text: str) -> str:
    """Strip markdown code block ticks from response text."""
    text = text.strip()
    if text.startswith("```json"):
        text = text[7:]
    elif text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return text.strip()

# ------------------------------------
# AI Chat
# ------------------------------------
@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
async def ai_chat(messages: list[dict], language: str = "en", context: dict = None) -> str:
    """
    Multi-turn conversation with Gemini.
    """
    try:
        model = _get_model()
        
        # Build history & inject context into the last user prompt
        chat = model.start_chat(history=[])
        
        context_prompt = ""
        if context:
            context_prompt = f"""
Current District Health Data Context:
- Total Patients Today: {context.get('total_patients', 'N/A')}
- Critical Centres: {context.get('critical_centres', 'N/A')}
- Medicine Alerts: {context.get('medicine_alerts', 'N/A')}
- Bed Occupancy: {context.get('bed_occupancy', 'N/A')}%
- Doctor Attendance: {context.get('doctor_attendance', 'N/A')}%

"""

        # Populate prior turns in chat history
        # (The google SDK start_chat history accepts list of content parts)
        # For simplicity, we can pass context_prompt combined with the last message
        user_message = context_prompt + messages[-1]["content"]
        if language != "en":
            user_message += f"\n\n[Please respond in {_get_language_name(language)}]"
            
        response = chat.send_message(user_message)
        return response.text

    except Exception as e:
        logger.error(f"Gemini chat error: {e}")
        raise ValueError(f"Gemini chat request failed: {str(e)}")

# ------------------------------------
# Medicine Demand Forecast
# ------------------------------------
async def forecast_medicine_demand(
    medicine_name:     str,
    current_stock:     int,
    daily_consumption: float,
    health_centre:     str,
    historical_data:   list = None,
) -> dict:
    """Generate AI-powered medicine demand forecast using real Gemini API."""
    prompt = f"""
Analyze medicine demand and provide a forecast for:

**Medicine:** {medicine_name}
**Health Centre:** {health_centre}
**Current Stock:** {current_stock} units
**Average Daily Consumption:** {daily_consumption} units/day
**Historical Trend Data:** {historical_data or 'Not available'}

Provide a JSON response with:
{{
  "days_remaining": <number>,
  "stock_out_date": "<date string YYYY-MM-DD>",
  "recommended_order_quantity": <number>,
  "risk_level": "low|medium|high|critical",
  "reason": "<explanation>",
  "recommendation": "<action to take>"
}}
"""
    try:
        model = _get_model()
        response = model.generate_content(prompt)
        text = _clean_json_text(response.text)
        return json.loads(text)
    except Exception as e:
        logger.error(f"Forecast error: {e}")
        raise ValueError(f"Gemini forecasting failed: {str(e)}")

# ------------------------------------
# Patient Footfall Forecast
# ------------------------------------
async def forecast_patient_footfall(
    health_centre: str,
    historical_patients: list,
    upcoming_events: list = None,
) -> dict:
    """Predict patient load for the next 7 days using real Gemini API."""
    prompt = f"""
Predict patient footfall for {health_centre} for the next 7 days.

Historical data (last 14 days): {historical_patients}
Upcoming events/festivals: {upcoming_events or 'None known'}
Current season: Monsoon (disease burden expected higher)

Return JSON:
{{
  "predictions": [
    {{"date": "YYYY-MM-DD", "predicted_patients": <number>, "confidence": "low|medium|high"}}
  ],
  "total_7_day": <number>,
  "peak_day": "YYYY-MM-DD",
  "recommendation": "<staffing and resource recommendation>"
}}
"""
    try:
        model = _get_model()
        response = model.generate_content(prompt)
        text = _clean_json_text(response.text)
        return json.loads(text)
    except Exception as e:
        logger.error(f"Footfall forecast error: {e}")
        raise ValueError(f"Gemini footfall prediction failed: {str(e)}")

# ------------------------------------
# District Report Generation
# ------------------------------------
async def generate_district_report(report_data: dict, report_type: str = "daily") -> str:
    """Generate a comprehensive district health report using real Gemini API."""
    prompt = f"""
Generate a professional {report_type} District Health Report in markdown format.

Data:
{report_data}

Include sections:
1. Executive Summary
2. Critical Issues Requiring Immediate Action  
3. Medicine Status Analysis
4. Bed Occupancy Analysis
5. Doctor Attendance Summary
6. AI Recommendations
7. Predicted Issues for Next 7 Days
8. Positive Indicators

Make it suitable for a District Health Officer / CMHO review.
Use bullet points, bold text for critical items, and clear section headers.
"""
    try:
        model = _get_model()
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        logger.error(f"Report generation error: {e}")
        raise ValueError(f"Gemini report generation failed: {str(e)}")

# ------------------------------------
# AI Recommendations Engine
# ------------------------------------
async def get_ai_recommendations(district_data: dict) -> list[dict]:
    """Generate prioritized operational recommendations using real Gemini API."""
    prompt = f"""
Analyze this district health data and generate top 5 prioritized recommendations:

{district_data}

Return a JSON array of recommendations:
[
  {{
    "priority": 1,
    "type": "medicine_transfer|staff_deploy|procurement|bed_management|alert",
    "title": "<short title>",
    "description": "<detailed action>",
    "impact": "high|medium|low",
    "urgency": "immediate|24_hours|this_week",
    "centres_involved": ["<centre names>"]
  }}
]
"""
    try:
        model = _get_model()
        response = model.generate_content(prompt)
        text = _clean_json_text(response.text)
        return json.loads(text)
    except Exception as e:
        logger.error(f"Recommendations error: {e}")
        raise ValueError(f"Gemini recommendation engine failed: {str(e)}")

# ------------------------------------
# Translation
# ------------------------------------
async def translate_text(text: str, target_language: str) -> str:
    """Translate text to target language using Gemini."""
    if target_language == "en":
        return text
        
    lang_name = _get_language_name(target_language)
    prompt = f"Translate the following health-related text to {lang_name}. Return only the translation, no explanations:\n\n{text}"
    
    try:
        model = _get_model()
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        logger.error(f"Translation error: {e}")
        return text  # fallback to original

# ------------------------------------
# Risk Score Calculator
# ------------------------------------
async def calculate_risk_score(centre_data: dict) -> dict:
    """Calculate AI health risk score for a health centre using real Gemini API."""
    prompt = f"""
Calculate a health risk score (0-100) for this health centre.

Data: {centre_data}

Scoring criteria:
- Medicine stock levels (weight: 30%)
- Bed occupancy (weight: 25%)
- Doctor availability (weight: 25%)
- Patient load vs capacity (weight: 20%)

Return JSON:
{{
  "overall_score": <0-100>,
  "risk_level": "low|medium|high|critical",
  "breakdown": {{
    "medicine_score": <0-100>,
    "bed_score": <0-100>,
    "doctor_score": <0-100>,
    "patient_score": <0-100>
  }},
  "critical_factors": ["<list of critical issues>"],
  "improvement_actions": ["<list of actions>"]
}}
"""
    try:
        model = _get_model()
        response = model.generate_content(prompt)
        text = _clean_json_text(response.text)
        return json.loads(text)
    except Exception as e:
        logger.error(f"Risk score error: {e}")
        raise ValueError(f"Gemini risk score calculation failed: {str(e)}")

# ------------------------------------
# Helper Functions
# ------------------------------------
def _get_language_name(code: str) -> str:
    LANGUAGE_MAP = {
        "hi": "Hindi",
        "gu": "Gujarati",
        "ta": "Tamil",
        "mr": "Marathi",
        "pa": "Punjabi",
        "bn": "Bengali",
        "en": "English",
    }
    return LANGUAGE_MAP.get(code, "Hindi")


async def get_insights_from_gemini(district_data: dict) -> dict:
    """Generate proactive AI insights from district-wide or center-specific data using real Gemini API."""
    prompt = f"""
    Analyze this healthcare operational metrics data:
    {json.dumps(district_data, indent=2)}

    Based on the parameters, identify current operational risk level ("low", "medium", "high", or "critical"),
    a short summary, a top prioritized recommendation, and a list of predicted issues for the next 7 days.

    Return your response strictly in the following JSON format:
    {{
      "summary": "<short overview of the operations, patient load, bed occupancy, doctor coverage>",
      "topRecommendation": "<specific actionable operational recommendation>",
      "riskLevel": "low|medium|high|critical",
      "predictedIssues": [
        "<predicted issue 1>",
        "<predicted issue 2>",
        "<predicted issue 3>"
      ]
    }}
    """
    try:
        model = _get_model()
        response = model.generate_content(prompt)
        text = _clean_json_text(response.text)
        return json.loads(text)
    except Exception as e:
        logger.error(f"Error generating insights: {e}")
        # Fallback heuristic calculation if Gemini fails
        total_beds = district_data.get("total_beds", 0)
        available_beds = district_data.get("available_beds", 0)
        bed_occ = ((total_beds - available_beds) / total_beds * 100) if total_beds > 0 else 0
        
        total_docs = district_data.get("total_doctors", 0)
        doc_pres = district_data.get("doctor_attendance", 0)
        doc_att = (doc_pres / total_docs * 100) if total_docs > 0 else 100
        
        crit = "low"
        if bed_occ > 85 or doc_att < 60 or district_data.get("critical_centres", 0) > 0:
            crit = "critical"
        elif bed_occ > 70 or doc_att < 75 or district_data.get("medicine_alerts", 0) > 0:
            crit = "high"
        elif bed_occ > 50 or doc_att < 85:
            crit = "medium"
            
        return {
            "summary": f"District health operations are running at {crit} risk level. Bed occupancy is {bed_occ:.0f}% and doctor attendance is at {doc_att:.0f}%.",
            "topRecommendation": "Redistribute medicines and optimize shift schedules to balance doctor attendance.",
            "riskLevel": crit,
            "predictedIssues": [
                "High occupancy surge expected if patient inflow continues",
                "Potential doctor shortages during evening shifts",
                "Stock monitoring critical for centers with low stock alerts"
            ]
        }

