"""
Authentication Middleware
Verifies Firebase JWT tokens and extracts user context
"""

from fastapi            import HTTPException, Depends, status
from fastapi.security   import HTTPBearer, HTTPAuthorizationCredentials
from firebase_admin     import auth
from functools          import wraps
import logging

logger  = logging.getLogger(__name__)
bearer  = HTTPBearer(auto_error=False)

# Role permission mapping
ROLE_PERMISSIONS = {
    "district_officer": ["all"],
    "cmho":             ["all"],
    "hospital_admin":   ["dashboard", "patients", "medicines", "doctors", "beds", "laboratory", "reports"],
    "phc_admin":        ["dashboard", "patients", "medicines", "doctors", "beds", "laboratory"],
    "doctor":           ["dashboard", "patients", "beds"],
    "pharmacist":       ["dashboard", "medicines"],
    "lab_tech":         ["dashboard", "laboratory"],
    "receptionist":     ["dashboard", "patients", "beds"],
    "patient":          ["dashboard"],
}


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
) -> dict:
    """
    Verify Firebase ID token and return decoded user claims.
    """
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token required",
        )

    token = credentials.credentials

    try:
        decoded_token = auth.verify_id_token(token)
        return decoded_token
    except auth.ExpiredIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired. Please log in again.",
        )
    except auth.InvalidIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        )
    except Exception as e:
        logger.error(f"Token verification error: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication failed.",
        )


async def get_optional_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
) -> dict | None:
    """Optional authentication — returns None if no token provided."""
    if not credentials:
        return None
    try:
        return await get_current_user(credentials)
    except HTTPException:
        return None


def require_roles(*roles: str):
    """Dependency factory: Require one of the specified roles."""
    async def role_checker(user: dict = Depends(get_current_user)) -> dict:
        user_role = user.get("role", "")
        if user_role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required roles: {', '.join(roles)}",
            )
        return user
    return role_checker


def require_permission(module: str):
    """Dependency factory: Require access to a specific module."""
    async def permission_checker(user: dict = Depends(get_current_user)) -> dict:
        user_role = user.get("role", "")
        permissions = ROLE_PERMISSIONS.get(user_role, [])
        if "all" not in permissions and module not in permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"You don't have access to the {module} module",
            )
        return user
    return permission_checker
