"""Pydantic schemas for HASHWATCH File Integrity Monitoring API."""

from typing import Literal, Optional
from pydantic import BaseModel, Field


FileStatus = Literal["UNCHANGED", "MODIFIED", "DELETED", "NEW", "ERROR", "PENDING"]


class FileSelectionRequest(BaseModel):
    """Request payload for selecting files or folders to monitor."""

    paths: list[str] = Field(..., min_length=1, description="List of file or folder paths")


class FileRemoveRequest(BaseModel):
    """Request payload for removing a monitored path."""

    path: str = Field(..., min_length=1, description="Path to remove from monitoring")


class BaselineCreateRequest(BaseModel):
    """Request payload for creating or replacing the trusted baseline."""

    confirm_replace: bool = Field(
        default=False,
        description="Must be True to overwrite an existing baseline.",
    )


class FileHashRecord(BaseModel):
    """Cryptographic metadata for a single file."""

    path: str
    sha256: str
    size: int
    modified_at: str


class ScanResultItem(BaseModel):
    """Integrity verification result for an individual file."""

    path: str
    status: FileStatus
    baseline_sha256: Optional[str] = None
    current_sha256: Optional[str] = None
    size: Optional[int] = None
    modified_at: Optional[str] = None
    error: Optional[str] = None


class ScanSummary(BaseModel):
    """Summary and detailed results of an integrity verification scan."""

    scan_id: str
    scanned_at: str
    baseline_created_at: str
    total_files: int
    unchanged: int
    modified: int
    deleted: int
    new: int
    errors: int
    overall_status: Literal["SECURE", "ALERT", "WARNING", "UNVERIFIED"]
    results: list[ScanResultItem]
