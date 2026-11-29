"""Local JSON persistence layer for HASHWATCH.

Stores monitored target paths, the trusted baseline, scan history, and
security events inside backend/data/. Thread-safe for background watchdog writes.
"""

import json
import logging
from pathlib import Path
import threading
from typing import Any, Optional

from app.core.config import DATA_DIR

logger = logging.getLogger(__name__)

MAX_HISTORY_ENTRIES: int = 50
MAX_SECURITY_EVENTS: int = 200


class JsonStore:
    """Manages reading and writing HASHWATCH JSON state files."""

    def __init__(self, data_dir: Path = DATA_DIR) -> None:
        self.data_dir = data_dir
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.targets_file = self.data_dir / "monitored_targets.json"
        self.baseline_file = self.data_dir / "baseline.json"
        self.history_file = self.data_dir / "scan_history.json"
        self.events_file = self.data_dir / "security_events.json"
        self._lock = threading.Lock()

    def _read_json(self, path: Path, default: Any) -> Any:
        if not path.exists():
            return default
        try:
            with path.open("r", encoding="utf-8") as handle:
                return json.load(handle)
        except (json.JSONDecodeError, OSError) as exc:
            logger.error("Failed to read JSON file %s: %s", path, exc)
            return default

    def _write_json(self, path: Path, payload: Any) -> None:
        self.data_dir.mkdir(parents=True, exist_ok=True)
        tmp_path = path.with_suffix(".tmp")
        with tmp_path.open("w", encoding="utf-8") as handle:
            json.dump(payload, handle, indent=2)
        tmp_path.replace(path)

    # --- Monitored Targets ---
    def get_targets(self) -> list[str]:
        with self._lock:
            data = self._read_json(self.targets_file, {"targets": []})
            targets = data.get("targets", []) if isinstance(data, dict) else []
            return [str(t) for t in targets]

    def save_targets(self, targets: list[str]) -> None:
        with self._lock:
            self._write_json(self.targets_file, {"targets": targets})

    # --- Trusted Baseline ---
    def baseline_exists(self) -> bool:
        return self.baseline_file.exists()

    def get_baseline(self) -> Optional[dict[str, Any]]:
        with self._lock:
            if not self.baseline_file.exists():
                return None
            data = self._read_json(self.baseline_file, None)
            if not isinstance(data, dict) or "files" not in data:
                logger.error("Baseline file is malformed or corrupted: %s", self.baseline_file)
                return None
            return data

    def save_baseline(self, baseline: dict[str, Any]) -> None:
        with self._lock:
            self._write_json(self.baseline_file, baseline)

    # --- Scan History ---
    def get_scan_history(self) -> list[dict[str, Any]]:
        with self._lock:
            data = self._read_json(self.history_file, [])
            return data if isinstance(data, list) else []

    def append_scan_result(self, scan_summary: dict[str, Any]) -> None:
        with self._lock:
            history = self._read_json(self.history_file, [])
            if not isinstance(history, list):
                history = []
            history.insert(0, scan_summary)
            self._write_json(self.history_file, history[:MAX_HISTORY_ENTRIES])

    # --- Security Events ---
    def get_events(self) -> list[dict[str, Any]]:
        with self._lock:
            data = self._read_json(self.events_file, [])
            return data if isinstance(data, list) else []

    def append_event(self, event: dict[str, Any]) -> None:
        with self._lock:
            events = self._read_json(self.events_file, [])
            if not isinstance(events, list):
                events = []
            events.insert(0, event)
            self._write_json(self.events_file, events[:MAX_SECURITY_EVENTS])
