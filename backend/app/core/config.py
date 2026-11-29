"""Core configuration and security settings for HASHWATCH backend."""

from pathlib import Path
import os

# Base directory: HASHWATCH/backend
BACKEND_DIR: Path = Path(__file__).resolve().parent.parent.parent
PROJECT_ROOT: Path = BACKEND_DIR.parent

DATA_DIR: Path = BACKEND_DIR / "data"
REPORTS_DIR: Path = BACKEND_DIR / "reports"

# Ensure local storage directories exist
DATA_DIR.mkdir(parents=True, exist_ok=True)
REPORTS_DIR.mkdir(parents=True, exist_ok=True)

# Network settings: bind to localhost only (Security Requirement)
API_HOST: str = os.getenv("HASHWATCH_HOST", "127.0.0.1")
API_PORT: int = int(os.getenv("HASHWATCH_PORT", "8000"))

# Allowed local frontend origins for CORS
ALLOWED_ORIGINS: list[str] = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

APP_NAME: str = "HASHWATCH API"
APP_VERSION: str = "0.1.0"
