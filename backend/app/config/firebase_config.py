"""
Firebase Admin SDK Initialization
"""

import firebase_admin
from firebase_admin import credentials, firestore, auth, storage
import json
import logging
import os
from .settings import settings

logger = logging.getLogger(__name__)

_firebase_app = None
_db           = None

def init_firebase() -> None:
    """Initialize Firebase Admin SDK."""
    global _firebase_app, _db

    if _firebase_app:
        return

    # Check if we should configure for the local emulator
    import os
    is_emulator = (
        os.environ.get("FIRESTORE_EMULATOR_HOST") is not None or
        settings.FIREBASE_PROJECT_ID == "your-project-id" or
        not settings.FIREBASE_PRIVATE_KEY or
        "YOUR_PRIVATE_KEY" in settings.FIREBASE_PRIVATE_KEY
    )

    if is_emulator:
        # Set standard emulator environment variables if not already set
        if not os.environ.get("FIRESTORE_EMULATOR_HOST"):
            os.environ["FIRESTORE_EMULATOR_HOST"] = "localhost:8080"
        if not os.environ.get("FIREBASE_AUTH_EMULATOR_HOST"):
            os.environ["FIREBASE_AUTH_EMULATOR_HOST"] = "localhost:9099"
        logger.info(f"🔥 Firebase Emulator detected: Firestore={os.environ['FIRESTORE_EMULATOR_HOST']}, Auth={os.environ['FIREBASE_AUTH_EMULATOR_HOST']}")

    try:
        p_key = settings.FIREBASE_PRIVATE_KEY
        
        # If running in emulator and key is invalid/placeholder, generate a valid PEM key on-the-fly
        if is_emulator and (not p_key or "YOUR_PRIVATE_KEY" in p_key):
            try:
                from cryptography.hazmat.primitives.asymmetric import rsa
                from cryptography.hazmat.primitives import serialization
                logger.info("Generating temporary RSA private key for local emulator...")
                key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
                p_key = key.private_bytes(
                    encoding=serialization.Encoding.PEM,
                    format=serialization.PrivateFormat.PKCS8,
                    encryption_algorithm=serialization.NoEncryption()
                ).decode("utf-8")
            except Exception as e:
                logger.warning(f"Could not generate dummy private key on-the-fly: {e}")
                p_key = "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC7\n-----END PRIVATE KEY-----\n"

        # Build credentials dict from settings
        cred_dict = {
            "type":                         "service_account",
            "project_id":                   settings.FIREBASE_PROJECT_ID if settings.FIREBASE_PROJECT_ID != "your-project-id" else "smart-health-cc",
            "private_key_id":               settings.FIREBASE_PRIVATE_KEY_ID or "dummy-key-id",
            "private_key":                  p_key.replace("\\n", "\n"),
            "client_email":                 settings.FIREBASE_CLIENT_EMAIL or "firebase-adminsdk@dummy.iam.gserviceaccount.com",
            "client_id":                    settings.FIREBASE_CLIENT_ID or "1234567890",
            "auth_uri":                     settings.FIREBASE_AUTH_URI,
            "token_uri":                    settings.FIREBASE_TOKEN_URI,
            "auth_provider_x509_cert_url":  settings.FIREBASE_AUTH_PROVIDER_CERT,
            "client_x509_cert_url":         settings.FIREBASE_CLIENT_CERT_URL or "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk@dummy.iam.gserviceaccount.com",
        }

        cred          = credentials.Certificate(cred_dict)
        _firebase_app = firebase_admin.initialize_app(cred, {
            "storageBucket": settings.FIREBASE_STORAGE_BUCKET or "smart-health-cc.appspot.com",
        })
        _db = firestore.client()

        logger.info("✅ Firebase Admin SDK initialized")

    except Exception as e:
        logger.error(f"❌ Firebase initialization failed: {e}")
        if settings.ENVIRONMENT == "development":
            logger.warning("Running without Firebase (development mode)")
        else:
            raise


def get_db() -> firestore.Client:
    """Get Firestore client."""
    if _db is None:
        init_firebase()
    return _db


def get_auth() -> auth:
    """Get Firebase Auth module."""
    return auth
