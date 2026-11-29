"""Integrity comparison engine for HASHWATCH.

Compares current filesystem state against a trusted SHA-256 baseline.
Content integrity is determined strictly by SHA-256 digest comparison.
"""

from datetime import datetime, timezone
import logging
from pathlib import Path
from typing import Any
import uuid

from app.core.hasher import inspect_file
from app.core.scanner import normalize_path_key

logger = logging.getLogger(__name__)


def compare_with_baseline(
    baseline: dict[str, Any],
    current_files: list[Path],
    scan_errors: list[dict[str, str]],
) -> dict[str, Any]:
    """Compare current scanned files against the stored baseline.

    Classifies each file as UNCHANGED, MODIFIED, DELETED, NEW, or ERROR.
    """
    baseline_files: dict[str, dict[str, Any]] = baseline.get("files", {})
    baseline_by_key: dict[str, tuple[str, dict[str, Any]]] = {
        normalize_path_key(Path(path_str)): (path_str, meta)
        for path_str, meta in baseline_files.items()
    }

    results: list[dict[str, Any]] = []
    seen_baseline_keys: set[str] = set()
    errored_keys: set[str] = set()

    unchanged_count = 0
    modified_count = 0
    deleted_count = 0
    new_count = 0
    error_count = 0

    # Record directory/target-level errors first
    for err in scan_errors:
        err_path = err["path"]
        try:
            errored_keys.add(normalize_path_key(Path(err_path)))
        except OSError:
            pass
        results.append(
            {
                "path": err_path,
                "status": "ERROR",
                "baseline_sha256": None,
                "current_sha256": None,
                "size": None,
                "modified_at": None,
                "error": err["error"],
            }
        )
        error_count += 1

    # Hash and classify every currently discovered file
    for file_path in current_files:
        key = normalize_path_key(file_path)
        baseline_entry = baseline_by_key.get(key)

        try:
            info = inspect_file(file_path)
        except (FileNotFoundError, PermissionError, OSError) as exc:
            logger.warning("Failed to hash %s during scan: %s", file_path, exc)
            if baseline_entry is not None:
                seen_baseline_keys.add(key)
            results.append(
                {
                    "path": str(file_path),
                    "status": "ERROR",
                    "baseline_sha256": baseline_entry[1]["sha256"] if baseline_entry else None,
                    "current_sha256": None,
                    "size": None,
                    "modified_at": None,
                    "error": str(exc),
                }
            )
            error_count += 1
            continue

        if baseline_entry is None:
            results.append(
                {
                    "path": info["path"],
                    "status": "NEW",
                    "baseline_sha256": None,
                    "current_sha256": info["sha256"],
                    "size": info["size"],
                    "modified_at": info["modified_at"],
                    "error": None,
                }
            )
            new_count += 1
        else:
            seen_baseline_keys.add(key)
            base_hash = baseline_entry[1]["sha256"]
            if info["sha256"] == base_hash:
                results.append(
                    {
                        "path": info["path"],
                        "status": "UNCHANGED",
                        "baseline_sha256": base_hash,
                        "current_sha256": info["sha256"],
                        "size": info["size"],
                        "modified_at": info["modified_at"],
                        "error": None,
                    }
                )
                unchanged_count += 1
            else:
                results.append(
                    {
                        "path": info["path"],
                        "status": "MODIFIED",
                        "baseline_sha256": base_hash,
                        "current_sha256": info["sha256"],
                        "size": info["size"],
                        "modified_at": info["modified_at"],
                        "error": None,
                    }
                )
                modified_count += 1

    # Any baseline file not seen and not directly errored as an individual file is DELETED
    for key, (orig_path, meta) in baseline_by_key.items():
        if key not in seen_baseline_keys and key not in errored_keys:
            results.append(
                {
                    "path": orig_path,
                    "status": "DELETED",
                    "baseline_sha256": meta["sha256"],
                    "current_sha256": None,
                    "size": meta.get("size"),
                    "modified_at": meta.get("modified_at"),
                    "error": None,
                }
            )
            deleted_count += 1

    # Determine overall integrity status honestly
    if modified_count > 0 or deleted_count > 0 or new_count > 0:
        overall_status = "ALERT"
    elif error_count > 0:
        overall_status = "WARNING"
    elif unchanged_count > 0:
        overall_status = "SECURE"
    else:
        overall_status = "UNVERIFIED"

    return {
        "scan_id": str(uuid.uuid4()),
        "scanned_at": datetime.now(timezone.utc).isoformat(),
        "baseline_created_at": baseline.get("created_at", ""),
        "total_files": len(results),
        "files_scanned": len(current_files),
        "unchanged": unchanged_count,
        "modified": modified_count,
        "deleted": deleted_count,
        "new": new_count,
        "errors": error_count,
        "overall_status": overall_status,
        "results": results,
    }
