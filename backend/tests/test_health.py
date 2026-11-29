"""Tests for HASHWATCH FastAPI health and application startup."""

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_health_endpoint() -> None:
    """Verify that /api/health returns 200 OK with expected service metadata."""
    response = client.get("/api/health")
    assert response.status_code == 200

    data = response.json()
    assert data["status"] == "ok"
    assert data["service"] == "HASHWATCH API"
    assert "version" in data
    assert "timestamp" in data
