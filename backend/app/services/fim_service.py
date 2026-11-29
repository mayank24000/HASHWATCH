"""File Integrity Monitoring (FIM) orchestration service."""

from datetime import datetime, timezone
import logging
from pathlib import Path
import time
from typing import Any

from app.core.comparator import compare_with_baseline
from app.core.hasher import inspect_file
from app.core.scanner import collect_monitored_files, normalize_path_key, validate_user_path
from app.storage.json_store import JsonStore

logger = logging.getLogger(__name__)


class BaselineExistsError(Exception):
    """Raised when creating a baseline without explicit replacement confirmation."""


class NoBaselineError(Exception):
    """Raised when attempting an integrity scan without an existing baseline."""


class NoTargetsError(Exception):
    """Raised when an operation requires monitored paths but none are selected."""


class FimService:
    """Coordinates file selection, SHA-256 baseline creation, and integrity scanning."""

    def __init__(self, store: JsonStore | None = None) -> None:
        self.store = store or JsonStore()

    def select_paths(self, paths: list[str]) -> dict[str, Any]:
        """Validate and add user-selected files/folders to the monitored list."""
        existing = self.store.get_targets()
        by_key: dict[str, str] = {}
        for item in existing:
            try:
                by_key[normalize_path_key(Path(item))] = item
            except OSError:
                by_key[item.lower()] = item

        added: list[str] = []
        rejected: list[dict[str, str]] = []

        for raw in paths:
            try:
                resolved = validate_user_path(raw)
                key = normalize_path_key(resolved)
                if key not in by_key:
                    resolved_str = str(resolved)
                    by_key[key] = resolved_str
                    added.append(resolved_str)
            except (ValueError, FileNotFoundError, OSError) as exc:
                rejected.append({"path": raw, "error": str(exc)})

        if not added and rejected and not existing:
            raise ValueError(rejected[0]["error"])

        updated_targets = list(by_key.values())
        self.store.save_targets(updated_targets)
        return {
            "targets": updated_targets,
            "added": added,
            "rejected": rejected,
        }

    def remove_path(self, path: str) -> dict[str, Any]:
        """Remove a path from the monitored targets list."""
        targets = self.store.get_targets()
        target_key = path.strip().lower()
        try:
            target_key = normalize_path_key(Path(path.strip()))
        except OSError:
            pass

        remaining: list[str] = []
        removed = False
        for item in targets:
            try:
                item_key = normalize_path_key(Path(item))
            except OSError:
                item_key = item.lower()
            if item_key == target_key or item == path.strip():
                removed = True
            else:
                remaining.append(item)

        self.store.save_targets(remaining)
        return {"targets": remaining, "removed": removed}

    def get_monitored_files(self) -> dict[str, Any]:
        """Return selected targets, discovered files, and their latest known status."""
        targets = self.store.get_targets()
        discovered_files, scan_errors = collect_monitored_files(targets)
        baseline = self.store.get_baseline()
        baseline_files = baseline.get("files", {}) if baseline else {}
        baseline_by_key = {
            normalize_path_key(Path(p)): meta for p, meta in baseline_files.items()
        }

        history = self.store.get_scan_history()
        latest_scan = history[0] if history else None
        latest_by_key: dict[str, dict[str, Any]] = {}
        if latest_scan:
            for item in latest_scan.get("results", []):
                try:
                    latest_by_key[normalize_path_key(Path(item["path"]))] = item
                except OSError:
                    latest_by_key[item["path"].lower()] = item

        files_view: list[dict[str, Any]] = []
        seen_keys: set[str] = set()

        for file_path in discovered_files:
            key = normalize_path_key(file_path)
            seen_keys.add(key)
            base_meta = baseline_by_key.get(key)
            scan_meta = latest_by_key.get(key)

            try:
                stat = file_path.stat()
                size = stat.st_size
                modified_at = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat()
            except OSError:
                size = base_meta.get("size") if base_meta else None
                modified_at = base_meta.get("modified_at") if base_meta else None

            files_view.append(
                {
                    "path": str(file_path),
                    "status": scan_meta["status"] if scan_meta else "PENDING",
                    "baseline_sha256": base_meta["sha256"] if base_meta else None,
                    "current_sha256": scan_meta.get("current_sha256") if scan_meta else None,
                    "size": size,
                    "modified_at": modified_at,
                    "error": scan_meta.get("error") if scan_meta else None,
                }
            )

        # Include deleted baseline files if present in latest scan or baseline
        for orig_path, meta in baseline_files.items():
            key = normalize_path_key(Path(orig_path))
            if key not in seen_keys:
                scan_meta = latest_by_key.get(key)
                files_view.append(
                    {
                        "path": orig_path,
                        "status": scan_meta["status"] if scan_meta else "DELETED",
                        "baseline_sha256": meta.get("sha256"),
                        "current_sha256": None,
                        "size": meta.get("size"),
                        "modified_at": meta.get("modified_at"),
                        "error": scan_meta.get("error") if scan_meta else None,
                    }
                )

        return {
            "targets": targets,
            "total_discovered": len(discovered_files),
            "files": files_view,
            "errors": scan_errors,
        }

    def create_baseline(self, confirm_replace: bool = False) -> dict[str, Any]:
        """Hash all selected files and store a new versioned JSON baseline."""
        if self.store.baseline_exists() and not confirm_replace:
            raise BaselineExistsError(
                "A trusted baseline already exists. Explicit confirmation is required to replace it."
            )

        targets = self.store.get_targets()
        if not targets:
            raise NoTargetsError("Select at least one file or folder before creating a baseline.")

        discovered_files, scan_errors = collect_monitored_files(targets)
        hashed_files: dict[str, dict[str, Any]] = {}
        file_errors: list[dict[str, str]] = list(scan_errors)

        for file_path in discovered_files:
            try:
                info = inspect_file(file_path)
                hashed_files[info["path"]] = {
                    "sha256": info["sha256"],
                    "size": info["size"],
                    "modified_at": info["modified_at"],
                }
            except (FileNotFoundError, PermissionError, OSError) as exc:
                logger.warning("Failed to hash %s for baseline: %s", file_path, exc)
                file_errors.append({"path": str(file_path), "error": str(exc)})

        if not hashed_files:
            raise ValueError(
                "No readable files were found in the selected targets to create a baseline."
            )

        baseline_payload: dict[str, Any] = {
            "schema_version": 1,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "targets": targets,
            "files": hashed_files,
        }
        self.store.save_baseline(baseline_payload)

        return {
            "schema_version": baseline_payload["schema_version"],
            "created_at": baseline_payload["created_at"],
            "file_count": len(hashed_files),
            "targets": targets,
            "errors": file_errors,
        }

    def get_baseline_info(self) -> dict[str, Any]:
        """Return stored baseline metadata and file records."""
        baseline = self.store.get_baseline()
        if baseline is None:
            return {
                "exists": False,
                "schema_version": None,
                "created_at": None,
                "file_count": 0,
                "targets": [],
                "files": {},
            }

        files = baseline.get("files", {})
        return {
            "exists": True,
            "schema_version": baseline.get("schema_version", 1),
            "created_at": baseline.get("created_at"),
            "file_count": len(files),
            "targets": baseline.get("targets", []),
            "files": files,
        }

    def run_scan(self) -> dict[str, Any]:
        """Run a full SHA-256 integrity scan against the saved baseline."""
        baseline = self.store.get_baseline()
        if baseline is None:
            raise NoBaselineError(
                "No baseline found. Create a trusted baseline before running an integrity scan."
            )

        targets = self.store.get_targets()
        if not targets:
            targets = baseline.get("targets", [])

        started = time.perf_counter()
        current_files, scan_errors = collect_monitored_files(targets)
        summary = compare_with_baseline(baseline, current_files, scan_errors)
        summary["duration_seconds"] = round(time.perf_counter() - started, 6)
        summary["targets"] = list(targets)
        summary["baseline_file_count"] = len(baseline.get("files", {}))
        summary["baseline_schema_version"] = baseline.get("schema_version", 1)
        summary["baseline_targets"] = list(baseline.get("targets", []))
        self.store.append_scan_result(summary)
        return summary

    def get_scan_history(self) -> list[dict[str, Any]]:
        """Return stored scan history."""
        return self.store.get_scan_history()

    def get_dashboard(self) -> dict[str, Any]:
        """Return real aggregated metrics for the HASHWATCH dashboard."""
        targets = self.store.get_targets()
        baseline = self.store.get_baseline()
        history = self.store.get_scan_history()
        latest_scan = history[0] if history else None

        if latest_scan:
            overall_status = latest_scan["overall_status"]
            counts = {
                "total_files": latest_scan["total_files"],
                "unchanged": latest_scan["unchanged"],
                "modified": latest_scan["modified"],
                "deleted": latest_scan["deleted"],
                "new": latest_scan["new"],
                "errors": latest_scan["errors"],
            }
            last_scan_at = latest_scan["scanned_at"]
        else:
            overall_status = "UNVERIFIED"
            counts = {
                "total_files": len(baseline.get("files", {})) if baseline else 0,
                "unchanged": 0,
                "modified": 0,
                "deleted": 0,
                "new": 0,
                "errors": 0,
            }
            last_scan_at = None

        return {
            "targets_count": len(targets),
            "targets": targets,
            "baseline_exists": baseline is not None,
            "baseline_created_at": baseline.get("created_at") if baseline else None,
            "baseline_file_count": len(baseline.get("files", {})) if baseline else 0,
            "last_scan_at": last_scan_at,
            "overall_status": overall_status,
            "counts": counts,
            "latest_scan": latest_scan,
            "recent_scans": [
                {
                    "scan_id": s["scan_id"],
                    "scanned_at": s["scanned_at"],
                    "total_files": s["total_files"],
                    "unchanged": s["unchanged"],
                    "modified": s["modified"],
                    "deleted": s["deleted"],
                    "new": s["new"],
                    "errors": s["errors"],
                    "overall_status": s["overall_status"],
                }
                for s in history[:10]
            ],
        }
