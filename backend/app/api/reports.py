"""FastAPI router for HASHWATCH PDF report generation and listing.

Endpoints:
  POST /api/reports/generate  — generate a PDF for the latest (or specific) scan
  GET  /api/reports            — list previously generated PDF reports
  GET  /api/reports/{filename} — download a generated PDF by filename
"""

import logging
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from app.core.config import REPORTS_DIR
from app.services.report_service import ReportService

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Reports"])

# Singleton service (shares the same JsonStore defaults)
_report_service = ReportService()


@router.post("/reports/generate")
def generate_report(
    scan_id: str | None = Query(
        default=None,
        description="Specific scan ID to report on. Omit to use the most recent scan.",
    ),
):
    """Generate a PDF security assessment report.

    Uses the most recent scan by default. Provide scan_id to target a specific scan.
    Returns metadata about the generated PDF file.
    """
    try:
        result = _report_service.generate_report(scan_id=scan_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Unexpected error during report generation")
        raise HTTPException(status_code=500, detail=f"Report generation failed: {exc}") from exc

    return {
        "message": "Report generated successfully.",
        "report": result,
    }


@router.get("/reports")
def list_reports():
    """Return a list of previously generated PDF reports, newest first."""
    try:
        reports = _report_service.list_reports()
    except Exception as exc:
        logger.exception("Failed to list reports")
        raise HTTPException(status_code=500, detail=f"Could not list reports: {exc}") from exc

    return {"reports": reports}


@router.get("/reports/{filename}")
def download_report(filename: str):
    """Download a generated PDF report by filename.

    Only PDF files inside backend/reports/ are served; path traversal is rejected.
    """
    # Security: strip any directory traversal from the filename
    safe_name = Path(filename).name
    if not safe_name.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files can be downloaded.")

    pdf_path = REPORTS_DIR / safe_name
    if not pdf_path.exists() or not pdf_path.is_file():
        raise HTTPException(status_code=404, detail=f"Report '{safe_name}' not found.")

    return FileResponse(
        path=str(pdf_path),
        media_type="application/pdf",
        filename=safe_name,
    )
