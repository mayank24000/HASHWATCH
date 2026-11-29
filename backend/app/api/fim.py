"""File Integrity Monitoring REST API endpoints."""

from typing import Any
from fastapi import APIRouter, HTTPException, status

from app.models.schemas import (
    BaselineCreateRequest,
    FileRemoveRequest,
    FileSelectionRequest,
)
from app.services.fim_service import (
    BaselineExistsError,
    FimService,
    NoBaselineError,
    NoTargetsError,
)

router = APIRouter(tags=["File Integrity Monitoring"])


def get_fim_service() -> FimService:
    """Dependency provider for FimService (overridable in tests)."""
    return FimService()


@router.post("/files/select")
def select_files(payload: FileSelectionRequest) -> dict[str, Any]:
    """Add files or folders to the user-selected monitoring list."""
    service = get_fim_service()
    try:
        return service.select_paths(payload.paths)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/files/remove")
def remove_file_target(payload: FileRemoveRequest) -> dict[str, Any]:
    """Remove a file or folder path from the monitored targets list."""
    service = get_fim_service()
    return service.remove_path(payload.path)


@router.get("/files")
def list_monitored_files() -> dict[str, Any]:
    """List selected targets, discovered files, and their latest verification status."""
    service = get_fim_service()
    return service.get_monitored_files()


@router.post("/baseline/create", status_code=status.HTTP_201_CREATED)
def create_baseline(payload: BaselineCreateRequest) -> dict[str, Any]:
    """Create a trusted SHA-256 baseline from currently selected files/folders."""
    service = get_fim_service()
    try:
        return service.create_baseline(confirm_replace=payload.confirm_replace)
    except BaselineExistsError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    except (NoTargetsError, ValueError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/baseline")
def get_baseline() -> dict[str, Any]:
    """Retrieve stored baseline metadata and file hashes."""
    service = get_fim_service()
    return service.get_baseline_info()


@router.post("/scan")
def run_integrity_scan() -> dict[str, Any]:
    """Run a SHA-256 integrity scan comparing current files against the baseline."""
    service = get_fim_service()
    try:
        return service.run_scan()
    except NoBaselineError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/scan/history")
def get_scan_history() -> dict[str, Any]:
    """Retrieve historical integrity scan summaries."""
    service = get_fim_service()
    return {"scans": service.get_scan_history()}


@router.get("/dashboard")
def get_dashboard() -> dict[str, Any]:
    """Retrieve real-time aggregated metrics for the HASHWATCH dashboard."""
    service = get_fim_service()
    return service.get_dashboard()
