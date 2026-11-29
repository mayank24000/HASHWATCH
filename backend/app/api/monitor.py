"""Real-time monitoring and security event API endpoints."""

from typing import Any, Optional
from fastapi import APIRouter, HTTPException, Query, status

from app.services.monitor_service import MonitorService, monitor_service

router = APIRouter(tags=["Real-Time Monitoring"])


def get_monitor_service() -> MonitorService:
    """Dependency provider for MonitorService (overridable in tests)."""
    return monitor_service


@router.post("/monitor/start")
def start_monitoring() -> dict[str, Any]:
    """Start watchdog real-time monitoring on user-selected targets."""
    service = get_monitor_service()
    try:
        return service.start()
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/monitor/stop")
def stop_monitoring() -> dict[str, Any]:
    """Stop active real-time monitoring."""
    service = get_monitor_service()
    return service.stop()


@router.get("/monitor/status")
def monitoring_status() -> dict[str, Any]:
    """Return live watchdog monitoring status."""
    service = get_monitor_service()
    return service.get_status()


@router.get("/events")
def list_security_events(
    event_type: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
) -> dict[str, Any]:
    """Retrieve recorded security events with optional type and severity filters."""
    service = get_monitor_service()
    events = service.get_events(event_type=event_type, severity=severity)
    return {"events": events, "total": len(events)}
