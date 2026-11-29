"""Tests for watchdog real-time monitoring and security event logging."""

from pathlib import Path
import time

from fastapi.testclient import TestClient
import pytest

from app.api import fim as fim_api
from app.api import monitor as monitor_api
from app.main import app
from app.services.fim_service import FimService
from app.services.monitor_service import MonitorService
from app.storage.json_store import JsonStore


def _wait_for_event(
    monitor: MonitorService,
    event_type: str,
    timeout: float = 4.0,
) -> list[dict]:
    """Poll isolated store briefly until watchdog delivers the expected event."""
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        events = monitor.get_events(event_type=event_type)
        if events:
            return events
        time.sleep(0.1)
    return []


def test_realtime_monitoring_lifecycle_and_events(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify watchdog detects create, modify, rename, and delete without altering baseline."""
    data_dir = tmp_path / "hw_data"
    monitored_dir = tmp_path / "watched"
    monitored_dir.mkdir()

    initial_file = monitored_dir / "initial.txt"
    initial_file.write_text("trusted-v1", encoding="utf-8")

    store = JsonStore(data_dir=data_dir)
    fim = FimService(store=store)
    monitor = MonitorService(store=store)

    monkeypatch.setattr(fim_api, "get_fim_service", lambda: fim)
    monkeypatch.setattr(monitor_api, "get_monitor_service", lambda: monitor)

    client = TestClient(app)

    # 1. Starting without targets must fail cleanly
    res_empty = client.post("/api/monitor/start")
    assert res_empty.status_code == 400

    # 2. Select directory and create baseline
    assert client.post("/api/files/select", json={"paths": [str(monitored_dir)]}).status_code == 200
    assert (
        client.post("/api/baseline/create", json={"confirm_replace": False}).status_code == 201
    )
    baseline_before = store.get_baseline()

    # 3. Start real-time monitoring
    res_start = client.post("/api/monitor/start")
    assert res_start.status_code == 200
    assert res_start.json()["active"] is True

    try:
        # Create
        created_file = monitored_dir / "new_script.py"
        created_file.write_text("print('hello')", encoding="utf-8")
        assert _wait_for_event(monitor, "CREATED"), "Expected CREATED event from watchdog"

        # Modify initial file (wait past debounce window)
        time.sleep(0.7)
        initial_file.write_text("tampered-v2", encoding="utf-8")
        assert _wait_for_event(monitor, "MODIFIED"), "Expected MODIFIED event from watchdog"

        # Rename / Move created file
        time.sleep(0.7)
        renamed_file = monitored_dir / "renamed_script.py"
        created_file.rename(renamed_file)
        assert _wait_for_event(monitor, "MOVED"), "Expected MOVED event from watchdog"

        # Delete renamed file
        time.sleep(0.7)
        renamed_file.unlink()
        assert _wait_for_event(monitor, "DELETED"), "Expected DELETED event from watchdog"
    finally:
        res_stop = client.post("/api/monitor/stop")
        assert res_stop.status_code == 200
        assert res_stop.json()["active"] is False

    # 4. Verify event fields & filtering via API
    res_events = client.get("/api/events")
    assert res_events.status_code == 200
    events = res_events.json()["events"]
    assert len(events) >= 5
    for evt in events:
        assert "event_id" in evt
        assert "event_type" in evt
        assert "timestamp" in evt
        assert "severity" in evt
        assert "description" in evt

    res_high = client.get("/api/events?severity=HIGH")
    assert res_high.status_code == 200
    assert all(e["severity"] == "HIGH" for e in res_high.json()["events"])

    # 5. Baseline must remain untouched by real-time events
    assert store.get_baseline() == baseline_before

    # 6. Manual SHA-256 integrity scan still works and detects the modification
    res_scan = client.post("/api/scan")
    assert res_scan.status_code == 200
    assert res_scan.json()["modified"] == 1
    assert res_scan.json()["overall_status"] == "ALERT"
