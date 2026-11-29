"""SHA-256 cryptographic hashing engine for HASHWATCH.

Reads files in fixed-size chunks so large files can be hashed safely without
loading entire file contents into memory. Never modifies or executes files.
"""

from datetime import datetime, timezone
import hashlib
import logging
from pathlib import Path
from typing import TypedDict

logger = logging.getLogger(__name__)

# 64 KB chunk size for memory-efficient streaming reads
DEFAULT_CHUNK_SIZE: int = 65536


class HashedFileInfo(TypedDict):
    """Metadata returned after hashing a file."""

    path: str
    sha256: str
    size: int
    modified_at: str


def calculate_sha256(file_path: Path, chunk_size: int = DEFAULT_CHUNK_SIZE) -> str:
    """Compute the SHA-256 hex digest of a file using chunked binary reads."""
    sha256 = hashlib.sha256()
    with file_path.open("rb") as handle:
        while True:
            chunk = handle.read(chunk_size)
            if not chunk:
                break
            sha256.update(chunk)
    return sha256.hexdigest()


def inspect_file(file_path: Path) -> HashedFileInfo:
    """Hash a file and collect its size and UTC modification timestamp.

    Raises:
        FileNotFoundError: If the file does not exist or disappeared mid-scan.
        PermissionError: If the process lacks read permissions.
        OSError: For other filesystem read errors.
    """
    if not file_path.exists():
        raise FileNotFoundError(f"File not found: {file_path}")
    if not file_path.is_file():
        raise OSError(f"Target is not a regular file: {file_path}")

    stat_result = file_path.stat()
    digest = calculate_sha256(file_path)
    modified_at = datetime.fromtimestamp(stat_result.st_mtime, tz=timezone.utc).isoformat()

    return HashedFileInfo(
        path=str(file_path),
        sha256=digest,
        size=stat_result.st_size,
        modified_at=modified_at,
    )
