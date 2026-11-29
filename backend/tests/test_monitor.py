"""Tests for watchdog real-time monitoring and security event logging."""

from pathlib import Path
import time
import uuid

from fastapi.testclient import TestClient
import pytest

from app.api import fim as fim_api
from app.api import monitor as monitor_api
from app.main import app
from app.services.fim_service import FimService
from app.services.monitor_service import MonitorService
from app.storage.json_store import JsonStore
from app.core.scanner import validate_user_path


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
    res_modified = client.get("/api/events?event_type=MODIFIED")
    assert res_modified.status_code == 200
    assert all(e["event_type"] == "MODIFIED" for e in res_modified.json()["events"])
    persisted_events = JsonStore(data_dir=data_dir).get_events()
    assert {event["event_id"] for event in persisted_events} == {
        event["event_id"] for event in events
    }

    # 5. Baseline must remain untouched by real-time events
    assert store.get_baseline() == baseline_before

    # 6. Manual SHA-256 integrity scan still works and detects the modification
    res_scan = client.post("/api/scan")
    assert res_scan.status_code == 200
    assert res_scan.json()["modified"] == 1
    assert res_scan.json()["overall_status"] == "ALERT"


def test_monitor_scopes_events_to_selected_targets_and_uses_unique_ids(tmp_path: Path) -> None:
    """A directory watch must not report activity outside the selected tree."""
    selected = tmp_path / "selected"
    outside = tmp_path / "outside"
    selected.mkdir()
    outside.mkdir()
    store = JsonStore(data_dir=tmp_path / "state")
    store.save_targets([str(selected)])
    monitor = MonitorService(store=store)

    status = monitor.start()
    assert status["active"] is True
    assert status["watched_targets"] == [str(selected.resolve())]
    try:
        (selected / "visible.txt").write_text("selected", encoding="utf-8")
        (outside / "ignored.txt").write_text("outside", encoding="utf-8")
        events = _wait_for_event(monitor, "CREATED")
        assert any(event["file_path"].endswith("visible.txt") for event in events)
        assert all("ignored.txt" not in str(event.get("file_path")) for event in monitor.get_events())
    finally:
        stopped = monitor.stop()
        assert stopped["active"] is False

    ids = [event["event_id"] for event in monitor.get_events()]
    assert len(ids) == len(set(ids))
    assert all(str(uuid.UUID(event_id)) == event_id for event_id in ids)


def test_selected_symlink_is_rejected(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """A user-selected symlink is not resolved and monitored implicitly."""
    target = tmp_path / "real.txt"
    target.write_text("content", encoding="utf-8")
    link = tmp_path / "link.txt"
    try:
        link.symlink_to(target)
    except (OSError, NotImplementedError):
        # Keep the path validation assertion meaningful on Windows hosts where
        # symlink creation is disabled for the current user.
        original_is_symlink = Path.is_symlink
        monkeypatch.setattr(
            Path,
            "is_symlink",
            lambda path: path == link or original_is_symlink(path),
        )

    with pytest.raises(ValueError, match="Symbolic links are not followed"):
        validate_user_path(str(link))


def test_unavailable_targets_return_error_event(tmp_path: Path) -> None:
    """Unavailable selected targets are reported and never yield a fake active watcher."""
    store = JsonStore(data_dir=tmp_path / "state")
    missing = tmp_path / "missing"
    store.save_targets([str(missing)])
    monitor = MonitorService(store=store)

    with pytest.raises(ValueError, match="None of the selected target paths"):
        monitor.start()

    status = monitor.get_status()
    assert status["active"] is False
    errors = monitor.get_events(event_type="ERROR")
    assert len(errors) == 1
    assert errors[0]["file_path"] == str(missing)
