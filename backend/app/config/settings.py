"""
Application Settings — Smart Health Command Center
Loads from environment variables with validation
"""

from pydantic_settings import BaseSettings
from typing import List, Optional
from functools import lru_cache


class Settings(BaseSettings):
    # ----------------------------------------
    # App
    # ----------------------------------------
    APP_NAME:    str = "Smart Health Command Center"
    APP_VERSION: str = "1.0.0"
    DEBUG:       bool = False
    ENVIRONMENT: str = "production"  # development | staging | production

    # ----------------------------------------
    # CORS
    # ----------------------------------------
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "https://smart-health-cc.web.app",
        "https://smart-health-cc.firebaseapp.com",
    ]

    # ----------------------------------------
    # Firebase Admin SDK
    # ----------------------------------------
    FIREBASE_PROJECT_ID:           str = ""
    FIREBASE_PRIVATE_KEY_ID:       str = ""
    FIREBASE_PRIVATE_KEY:          str = ""
    FIREBASE_CLIENT_EMAIL:         str = ""
    FIREBASE_CLIENT_ID:            str = ""
    FIREBASE_AUTH_URI:             str = "https://accounts.google.com/o/oauth2/auth"
    FIREBASE_TOKEN_URI:            str = "https://oauth2.googleapis.com/token"
    FIREBASE_AUTH_PROVIDER_CERT:   str = "https://www.googleapis.com/oauth2/v1/certs"
    FIREBASE_CLIENT_CERT_URL:      str = ""
    FIREBASE_STORAGE_BUCKET:       str = ""

    # ----------------------------------------
    # Google Gemini AI
    # ----------------------------------------
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL:   str = "gemini-pro"
    GEMINI_MAX_OUTPUT_TOKENS: int = 2048
    GEMINI_TEMPERATURE: float = 0.7

    # ----------------------------------------
    # Security
    # ----------------------------------------
    SECRET_KEY:         str = "change-this-in-production-use-256bit-random-key"
    ALGORITHM:          str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # ----------------------------------------
    # Rate Limiting
    # ----------------------------------------
    RATE_LIMIT_PER_MINUTE: int = 60
    AI_RATE_LIMIT_PER_MINUTE: int = 10

    # ----------------------------------------
    # Cache (in-memory)
    # ----------------------------------------
    CACHE_TTL_SECONDS: int = 300  # 5 minutes

    class Config:
        env_file         = ".env"
        env_file_encoding = "utf-8"
        case_sensitive   = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
