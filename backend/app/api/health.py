"""Health check API endpoint."""

from datetime import datetime, timezone
from fastapi import APIRouter

from app.core.config import APP_NAME, APP_VERSION

router = APIRouter(tags=["Health"])


@router.get("/health")
def get_health() -> dict[str, str]:
    """Return backend service health status and metadata."""
    return {
        "status": "ok",
        "service": APP_NAME,
        "version": APP_VERSION,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
