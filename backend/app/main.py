"""
Smart Health Command Center — FastAPI Backend
Main application entry point
"""

from fastapi                            import FastAPI, Request, status
from fastapi.middleware.cors            import CORSMiddleware
from fastapi.middleware.gzip            import GZipMiddleware
from fastapi.responses                  import JSONResponse
from fastapi.exceptions                 import RequestValidationError
from contextlib                         import asynccontextmanager
import logging
import time
import uvicorn

from app.config.settings                import settings
from app.config.firebase_config         import init_firebase
from app.services.gemini_service        import init_gemini

# Routers
from app.routers.ai_router              import router as ai_router
from app.routers.dashboard_router       import router as dashboard_router
from app.routers.patients_router        import router as patients_router
from app.routers.medicines_router       import router as medicines_router
from app.routers.doctors_router         import router as doctors_router
from app.routers.beds_router            import router as beds_router
from app.routers.laboratory_router      import router as laboratory_router
from app.routers.health_centers_router  import router as health_centers_router
from app.routers.district_router        import router as district_router
from app.routers.reports_router         import router as reports_router
from app.routers.notifications_router   import router as notifications_router

# ------------------------------------
# Logging
# ------------------------------------
logging.basicConfig(
    level   = logging.INFO if not settings.DEBUG else logging.DEBUG,
    format  = "%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    datefmt = "%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger(__name__)


# ------------------------------------
# Lifespan — startup & shutdown events
# ------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize services on startup."""
    logger.info(f"🚀 Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    logger.info(f"🌍 Environment: {settings.ENVIRONMENT}")

    # Initialize Firebase Admin SDK
    try:
        init_firebase()
    except Exception as e:
        logger.warning(f"Firebase init skipped: {e}")

    # Initialize Gemini AI
    try:
        init_gemini()
    except Exception as e:
        logger.warning(f"Gemini init skipped: {e}")

    logger.info("✅ Server ready to accept requests")
    yield
    logger.info("🛑 Server shutting down")


# ------------------------------------
# Create FastAPI App
# ------------------------------------
app = FastAPI(
    title          = settings.APP_NAME,
    description    = "AI-powered district health command center API",
    version        = settings.APP_VERSION,
    docs_url       = "/api/docs"       if settings.DEBUG else None,
    redoc_url      = "/api/redoc"      if settings.DEBUG else None,
    openapi_url    = "/api/openapi.json" if settings.DEBUG else None,
    lifespan       = lifespan,
)

# ------------------------------------
# Middleware
# ------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins     = settings.ALLOWED_ORIGINS,
    allow_credentials = True,
    allow_methods     = ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers     = ["*"],
)

app.add_middleware(GZipMiddleware, minimum_size=1000)


@app.middleware("http")
async def add_request_timing(request: Request, call_next):
    """Log request timing."""
    start    = time.time()
    response = await call_next(request)
    duration = (time.time() - start) * 1000
    response.headers["X-Process-Time"] = f"{duration:.1f}ms"
    if duration > 1000:
        logger.warning(f"Slow request: {request.method} {request.url.path} took {duration:.0f}ms")
    return response


# ------------------------------------
# Exception Handlers
# ------------------------------------
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = []
    for error in exc.errors():
        field   = " → ".join(str(loc) for loc in error["loc"])
        message = error["msg"]
        errors.append({"field": field, "message": message})
    return JSONResponse(
        status_code = status.HTTP_422_UNPROCESSABLE_ENTITY,
        content     = {"detail": "Validation failed", "errors": errors},
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code = status.HTTP_500_INTERNAL_SERVER_ERROR,
        content     = {"detail": "An internal server error occurred"},
    )


# ------------------------------------
# Routes
# ------------------------------------
API_PREFIX = "/api/v1"

app.include_router(dashboard_router, prefix=API_PREFIX)
app.include_router(patients_router,  prefix=API_PREFIX)
app.include_router(medicines_router, prefix=API_PREFIX)
app.include_router(ai_router,        prefix=API_PREFIX)
app.include_router(doctors_router,   prefix=API_PREFIX)
app.include_router(beds_router,      prefix=API_PREFIX)
app.include_router(laboratory_router, prefix=API_PREFIX)
app.include_router(health_centers_router, prefix=API_PREFIX)
app.include_router(district_router,  prefix=API_PREFIX)
app.include_router(reports_router,   prefix=API_PREFIX)
app.include_router(notifications_router, prefix=API_PREFIX)


# ------------------------------------
# Health Check
# ------------------------------------
@app.get("/health", tags=["Health"])
async def health_check():
    """Server health check endpoint."""
    return {
        "status":      "healthy",
        "app":         settings.APP_NAME,
        "version":     settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
    }


@app.get("/", tags=["Root"])
async def root():
    return {
        "app":     settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs":    "/api/docs" if settings.DEBUG else "Disabled in production",
    }


# ------------------------------------
# Development server entry point
# ------------------------------------
if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host     = "0.0.0.0",
        port     = 8000,
        reload   = settings.DEBUG,
        log_level= "debug" if settings.DEBUG else "info",
    )
