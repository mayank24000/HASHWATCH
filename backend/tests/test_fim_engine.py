"""Unit and API integration tests for the HASHWATCH SHA-256 Integrity Engine.

All tests run exclusively inside pytest's temporary directories (tmp_path)
and never touch real user files or production data storage.
"""

import hashlib
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
import pytest

from app.api import fim as fim_api
from app.core.hasher import calculate_sha256, inspect_file
from app.main import app
from app.services.fim_service import BaselineExistsError, FimService, NoBaselineError
from app.storage.json_store import JsonStore


def _make_service(tmp_path: Path) -> FimService:
    """Create a FimService isolated in a temporary data directory."""
    data_dir = tmp_path / "hashwatch_data"
    return FimService(store=JsonStore(data_dir=data_dir))


def test_sha256_calculation_chunked(tmp_path: Path) -> None:
    """Verify SHA-256 calculation matches hashlib across multiple read chunks."""
    sample_file = tmp_path / "large_sample.bin"
    # 200 KB (> 64 KB default chunk size) to exercise chunked streaming
    payload = b"HASHWATCH_TEST_BLOCK_" * 10000
    sample_file.write_bytes(payload)

    expected = hashlib.sha256(payload).hexdigest()
    assert calculate_sha256(sample_file, chunk_size=1024) == expected

    info = inspect_file(sample_file)
    assert info["sha256"] == expected
    assert info["size"] == len(payload)
    assert info["path"] == str(sample_file)
    assert info["modified_at"]


def test_baseline_creation_and_replacement_confirmation(tmp_path: Path) -> None:
    """Verify baseline creation and that replacing an existing baseline requires confirmation."""
    monitored = tmp_path / "monitored"
    monitored.mkdir()
    (monitored / "config.txt").write_text("port=8000", encoding="utf-8")

    service = _make_service(tmp_path)
    service.select_paths([str(monitored)])

    first = service.create_baseline(confirm_replace=False)
    assert first["schema_version"] == 1
    assert first["file_count"] == 1
    assert first["created_at"]

    # Second call without confirm_replace must fail
    with pytest.raises(BaselineExistsError):
        service.create_baseline(confirm_replace=False)

    # Explicit confirmation replaces the baseline
    (monitored / "extra.txt").write_text("added", encoding="utf-8")
    replaced = service.create_baseline(confirm_replace=True)
    assert replaced["file_count"] == 2


def test_unchanged_modified_deleted_and_new_detection(tmp_path: Path) -> None:
    """Verify UNCHANGED, MODIFIED, DELETED, and NEW classifications."""
    monitored = tmp_path / "target_dir"
    monitored.mkdir()

    file_unchanged = monitored / "unchanged.txt"
    file_modified = monitored / "modified.txt"
    file_deleted = monitored / "deleted.txt"

    file_unchanged.write_text("original-content", encoding="utf-8")
    file_modified.write_text("v1-content", encoding="utf-8")
    file_deleted.write_text("will-be-removed", encoding="utf-8")

    service = _make_service(tmp_path)
    service.select_paths([str(monitored)])
    service.create_baseline()

    # Verify clean scan first -> SECURE
    clean_scan = service.run_scan()
    assert clean_scan["overall_status"] == "SECURE"
    assert clean_scan["unchanged"] == 3
    assert clean_scan["modified"] == 0
    assert clean_scan["deleted"] == 0
    assert clean_scan["new"] == 0

    # Introduce modifications, deletion, and a new file
    file_modified.write_text("v2-tampered-content", encoding="utf-8")
    file_deleted.unlink()
    file_new = monitored / "backdoor.py"
    file_new.write_text("print('alert')", encoding="utf-8")

    alert_scan = service.run_scan()
    assert alert_scan["overall_status"] == "ALERT"
    assert alert_scan["unchanged"] == 1
    assert alert_scan["modified"] == 1
    assert alert_scan["deleted"] == 1
    assert alert_scan["new"] == 1

    statuses = {Path(item["path"]).name: item["status"] for item in alert_scan["results"]}
    assert statuses["unchanged.txt"] == "UNCHANGED"
    assert statuses["modified.txt"] == "MODIFIED"
    assert statuses["deleted.txt"] == "DELETED"
    assert statuses["backdoor.py"] == "NEW"


def test_file_read_error_handling(tmp_path: Path) -> None:
    """Verify unreadable files during scan are classified as ERROR without crashing."""
    monitored = tmp_path / "err_dir"
    monitored.mkdir()
    locked_file = monitored / "secret.txt"
    locked_file.write_text("confidential", encoding="utf-8")

    service = _make_service(tmp_path)
    service.select_paths([str(monitored)])
    service.create_baseline()

    with patch("app.core.comparator.inspect_file", side_effect=PermissionError("Access denied")):
        scan = service.run_scan()

    assert scan["overall_status"] == "WARNING"
    assert scan["errors"] == 1
    assert scan["deleted"] == 0
    assert scan["results"][0]["status"] == "ERROR"
    assert "Access denied" in scan["results"][0]["error"]


def test_scan_without_baseline_raises(tmp_path: Path) -> None:
    """Verify scanning without a baseline raises NoBaselineError."""
    service = _make_service(tmp_path)
    with pytest.raises(NoBaselineError):
        service.run_scan()


def test_scan_history_keeps_every_completed_scan(tmp_path: Path) -> None:
    """Persist scans beyond the former 50-record limit with timing and snapshots."""
    monitored = tmp_path / "history_target"
    monitored.mkdir()
    (monitored / "state.txt").write_text("stable", encoding="utf-8")
    service = _make_service(tmp_path)
    service.select_paths([str(monitored)])
    service.create_baseline()

    completed = [service.run_scan() for _ in range(51)]
    history = service.get_scan_history()

    assert len(history) == 51
    assert history[0]["scan_id"] == completed[-1]["scan_id"]
    assert len({scan["scan_id"] for scan in history}) == 51
    assert all(scan["duration_seconds"] >= 0 for scan in history)
    assert all(scan["files_scanned"] == 1 for scan in history)
    assert history[0]["targets"] == [str(monitored.resolve())]
    assert JsonStore(data_dir=tmp_path / "hashwatch_data").get_scan_history() == history


def test_api_endpoints_integration(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify Phase 2 FastAPI endpoints end-to-end with an isolated JsonStore."""
    service = _make_service(tmp_path)
    monkeypatch.setattr(fim_api, "get_fim_service", lambda: service)

    monitored = tmp_path / "api_target"
    monitored.mkdir()
    target_file = monitored / "app.conf"
    target_file.write_text("mode=prod", encoding="utf-8")

    client = TestClient(app)

    # 1. Select folder
    res_select = client.post("/api/files/select", json={"paths": [str(monitored)]})
    assert res_select.status_code == 200
    assert len(res_select.json()["targets"]) == 1

    # 2. List files before baseline
    res_files = client.get("/api/files")
    assert res_files.status_code == 200
    assert res_files.json()["total_discovered"] == 1

    # 3. Create baseline
    res_base = client.post("/api/baseline/create", json={"confirm_replace": False})
    assert res_base.status_code == 201
    assert res_base.json()["file_count"] == 1

    # 4. Duplicate baseline creation without confirm_replace -> 409 Conflict
    res_conflict = client.post("/api/baseline/create", json={"confirm_replace": False})
    assert res_conflict.status_code == 409

    # 5. Get baseline
    res_get_base = client.get("/api/baseline")
    assert res_get_base.status_code == 200
    assert res_get_base.json()["exists"] is True

    # 6. Modify file and run scan
    target_file.write_text("mode=debug", encoding="utf-8")
    res_scan = client.post("/api/scan")
    assert res_scan.status_code == 200
    assert res_scan.json()["modified"] == 1
    assert res_scan.json()["overall_status"] == "ALERT"

    # 7. Dashboard & Scan History
    res_dash = client.get("/api/dashboard")
    assert res_dash.status_code == 200
    assert res_dash.json()["overall_status"] == "ALERT"
    assert res_dash.json()["counts"]["modified"] == 1

    res_hist = client.get("/api/scan/history")
    assert res_hist.status_code == 200
    assert len(res_hist.json()["scans"]) == 1
