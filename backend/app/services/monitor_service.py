"""Real-time filesystem monitoring service using watchdog.

Watches only user-selected files and folders, logs security events to local
JSON storage, deduplicates noisy OS bursts, and never modifies monitored files
or automatically updates the trusted baseline.
"""

from datetime import datetime, timezone
import logging
import os
from pathlib import Path
import threading
import time
from typing import Any, Optional
import uuid

from watchdog.events import FileSystemEvent, FileSystemEventHandler
from watchdog.observers import Observer

from app.core.config import DATA_DIR, REPORTS_DIR
from app.core.scanner import contains_symlink, normalize_path_key, validate_user_path
from app.storage.json_store import JsonStore

logger = logging.getLogger(__name__)

DEBOUNCE_SECONDS: float = 0.6


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _make_event(
    event_type: str,
    severity: str,
    description: str,
    file_path: Optional[str] = None,
) -> dict[str, Any]:
    return {
        "event_id": str(uuid.uuid4()),
        "event_type": event_type,
        "file_path": file_path,
        "timestamp": _now_iso(),
        "severity": severity,
        "description": description,
        "source": "realtime",
    }


class _HashwatchEventHandler(FileSystemEventHandler):
    """Watchdog event handler scoped strictly to selected files and directories."""

    def __init__(
        self,
        store: JsonStore,
        allowed_files: set[str],
        allowed_dirs: set[str],
        explicit_keys: set[str],
    ) -> None:
        super().__init__()
        self.store = store
        self.allowed_files = allowed_files
        self.allowed_dirs = allowed_dirs
        self.explicit_keys = explicit_keys
        self._recent: dict[tuple[str, str], float] = {}
        self._lock = threading.Lock()

    def _is_path_monitored(self, path_str: str) -> bool:
        try:
            candidate = Path(path_str)
            if contains_symlink(candidate):
                return False
            key = normalize_path_key(candidate)
        except OSError:
            return False

        # Exclude internal HASHWATCH data/reports unless explicitly selected
        for internal in (DATA_DIR, REPORTS_DIR):
            internal_key = normalize_path_key(internal)
            if internal_key not in self.explicit_keys and self._is_within(key, internal_key):
                return False

        if key in self.allowed_files:
            return True

        for dir_key in self.allowed_dirs:
            if self._is_within(key, dir_key):
                return True

        return False

    @staticmethod
    def _is_within(candidate_key: str, root_key: str) -> bool:
        try:
            return os.path.commonpath((candidate_key, root_key)) == root_key
        except ValueError:
            return False

    def _should_record(self, event_type: str, path_str: str) -> bool:
        now = time.monotonic()
        dedup_key = (event_type, os.path.normcase(path_str))
        with self._lock:
            last = self._recent.get(dedup_key)
            if last is not None and (now - last) < DEBOUNCE_SECONDS:
                return False
            self._recent[dedup_key] = now
            # Prune stale keys occasionally
            if len(self._recent) > 500:
                cutoff = now - (DEBOUNCE_SECONDS * 4)
                self._recent = {k: v for k, v in self._recent.items() if v > cutoff}
            return True

    def _record(
        self, event_type: str, severity: str, description: str, path_str: str
    ) -> None:
        if not self._should_record(event_type, path_str):
            return
        event = _make_event(
            event_type=event_type,
            severity=severity,
            description=description,
            file_path=path_str,
        )
        try:
            self.store.append_event(event)
        except OSError:
            logger.exception("Unable to persist filesystem event %s", event_type)

    def on_created(self, event: FileSystemEvent) -> None:
        if event.is_directory:
            return
        if self._is_path_monitored(event.src_path):
            self._record(
                "CREATED",
                "MEDIUM",
                "New file created in monitored location.",
                event.src_path,
            )

    def on_modified(self, event: FileSystemEvent) -> None:
        if event.is_directory:
            return
        if self._is_path_monitored(event.src_path):
            self._record(
                "MODIFIED",
                "HIGH",
                "Monitored file content or metadata modified.",
                event.src_path,
            )

    def on_deleted(self, event: FileSystemEvent) -> None:
        if event.is_directory:
            return
        if self._is_path_monitored(event.src_path):
            self._record(
                "DELETED",
                "HIGH",
                "Monitored file deleted from disk.",
                event.src_path,
            )

    def on_moved(self, event: FileSystemEvent) -> None:
        if event.is_directory:
            return
        dest_path = getattr(event, "dest_path", "")
        if self._is_path_monitored(event.src_path) or (
            dest_path and self._is_path_monitored(dest_path)
        ):
            combined = f"{event.src_path} -> {dest_path}" if dest_path else event.src_path
            self._record(
                "MOVED",
                "MEDIUM",
                "Monitored file moved or renamed.",
                combined,
            )


class MonitorService:
    """Manages the watchdog Observer lifecycle for HASHWATCH."""

    def __init__(self, store: JsonStore | None = None) -> None:
        self.store = store or JsonStore()
        self._lock = threading.Lock()
        self._observer: Optional[Any] = None
        self._active: bool = False
        self._started_at: Optional[str] = None
        self._watched_targets: list[str] = []
        self._last_error: Optional[str] = None

    def start(self) -> dict[str, Any]:
        """Start real-time monitoring on all user-selected targets."""
        with self._lock:
            if self._active and self._observer is not None:
                return self.get_status_unlocked()

            targets = self.store.get_targets()
            if not targets:
                raise ValueError(
                    "No files or folders selected. Add at least one target path before starting monitoring."
                )

            allowed_files: set[str] = set()
            allowed_dirs: set[str] = set()
            explicit_keys: set[str] = set()
            watch_roots: dict[str, tuple[Path, bool]] = {}
            target_roots: dict[str, str] = {}
            valid_targets: dict[str, str] = {}

            for raw in targets:
                try:
                    resolved = validate_user_path(raw)
                    key = normalize_path_key(resolved)
                    explicit_keys.add(key)

                    if resolved.is_file():
                        allowed_files.add(key)
                        parent_key = normalize_path_key(resolved.parent)
                        if parent_key not in watch_roots:
                            watch_roots[parent_key] = (resolved.parent, False)
                        target_roots[key] = parent_key
                        valid_targets[key] = str(resolved)
                    elif resolved.is_dir():
                        allowed_dirs.add(key)
                        watch_roots[key] = (resolved, True)
                        target_roots[key] = key
                        valid_targets[key] = str(resolved)
                except (ValueError, FileNotFoundError, OSError) as exc:
                    logger.warning("Skipping inaccessible monitor target %r: %s", raw, exc)
                    self.store.append_event(
                        _make_event(
                            event_type="ERROR",
                            severity="HIGH",
                            description=f"Unable to watch target path: {exc}",
                            file_path=raw,
                        )
                    )

            if not watch_roots:
                raise ValueError("None of the selected target paths are accessible for monitoring.")

            observer = Observer()
            handler = _HashwatchEventHandler(
                store=self.store,
                allowed_files=allowed_files,
                allowed_dirs=allowed_dirs,
                explicit_keys=explicit_keys,
            )

            scheduled_roots = 0
            schedule_errors: list[str] = []
            scheduled_root_keys: set[str] = set()
            for root_key, (watch_path, recursive) in watch_roots.items():
                try:
                    observer.schedule(handler, str(watch_path), recursive=recursive)
                    scheduled_roots += 1
                    scheduled_root_keys.add(root_key)
                except (OSError, RuntimeError, ValueError) as exc:
                    logger.error("Failed to schedule watch on %s: %s", watch_path, exc)
                    schedule_errors.append(f"{watch_path}: {exc}")
                    self.store.append_event(
                        _make_event(
                            event_type="ERROR",
                            severity="HIGH",
                            description=f"Watcher error on {watch_path}: {exc}",
                            file_path=str(watch_path),
                        )
                    )

            if scheduled_roots == 0:
                self._last_error = "; ".join(schedule_errors) or "No filesystem paths could be watched."
                raise ValueError(f"Unable to start monitoring: {self._last_error}")

            try:
                observer.start()
            except (OSError, RuntimeError) as exc:
                self._last_error = str(exc)
                self.store.append_event(
                    _make_event(
                        event_type="ERROR",
                        severity="HIGH",
                        description=f"Unable to start filesystem watcher: {exc}",
                    )
                )
                raise ValueError(f"Unable to start filesystem watcher: {exc}") from exc
            self._observer = observer
            self._active = True
            self._started_at = _now_iso()
            self._watched_targets = [
                path for key, path in valid_targets.items()
                if target_roots.get(key) in scheduled_root_keys
            ]
            self._last_error = "; ".join(schedule_errors) or None

            self.store.append_event(
                _make_event(
                    event_type="MONITOR_STARTED",
                    severity="INFO",
                    description=f"Real-time monitoring started for {len(self._watched_targets)} target(s).",
                )
            )
            return self.get_status_unlocked()

    def stop(self) -> dict[str, Any]:
        """Stop the active watchdog Observer cleanly."""
        with self._lock:
            if not self._active or self._observer is None:
                self._active = False
                return self.get_status_unlocked()

            try:
                self._observer.stop()
                self._observer.join(timeout=3.0)
                if self._observer.is_alive():
                    self._last_error = "Filesystem observer did not stop within 3 seconds."
                    logger.error(self._last_error)
            except Exception as exc:
                logger.warning("Error while stopping watchdog observer: %s", exc)
                self._last_error = str(exc)
            finally:
                self._observer = None
                self._active = False
                self._started_at = None
                self._watched_targets = []

            self.store.append_event(
                _make_event(
                    event_type="MONITOR_STOPPED",
                    severity="INFO",
                    description="Real-time monitoring stopped by user.",
                )
            )
            return self.get_status_unlocked()

    def get_status_unlocked(self) -> dict[str, Any]:
        return {
            "active": self._active,
            "started_at": self._started_at,
            "watched_targets": self._watched_targets,
            "event_count": len(self.store.get_events()),
            "last_error": self._last_error,
        }

    def get_status(self) -> dict[str, Any]:
        with self._lock:
            return self.get_status_unlocked()

    def get_events(
        self,
        event_type: Optional[str] = None,
        severity: Optional[str] = None,
    ) -> list[dict[str, Any]]:
        events = self.store.get_events()
        if event_type and event_type != "ALL":
            events = [e for e in events if e.get("event_type") == event_type]
        if severity and severity != "ALL":
            events = [e for e in events if e.get("severity") == severity]
        return events


# Singleton instance for the local FastAPI process
monitor_service = MonitorService()
