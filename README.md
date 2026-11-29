# HASHWATCH — File Integrity Monitoring System

> *"Every File. Every Change. Every Time."*

**HASHWATCH** is a locally running File Integrity Monitoring (FIM) system built as an Ethical Hacking & Defensive Cybersecurity project. It monitors user-selected files and folders, computes cryptographic **SHA-256** fingerprints, establishes trusted baselines, and detects unauthorized modifications, deletions, and newly introduced files through a modern Security Operations Center (SOC) dashboard.

---

## Architecture

```text
React Frontend (http://localhost:5173)
        │
        ▼  REST API (CORS restricted to localhost)
FastAPI Local Backend (http://127.0.0.1:8000)
        │
        ▼
Python Security Engine (hashlib, pathlib, watchdog, ReportLab)
        │
        ▼
Local JSON Storage (backend/data/) & PDF Reports (backend/reports/)
```

---

## Technology Stack

- **Frontend:** React, Vite, JavaScript, Tailwind CSS, Framer Motion, Lucide React, GSAP, Lenis
- **Backend:** Python 3.11+, FastAPI, Uvicorn, `hashlib` (SHA-256), `pathlib`, `os`, `json`, `watchdog`
- **Reporting:** ReportLab (PDF)
- **Testing:** `pytest`

---

## Important Security Notice & Limitations

1. **Detection, Not Prevention:** SHA-256 cryptographic hashing detects content changes reliably, but it does **not** prevent an attacker from modifying files.
2. **Baseline Integrity:** A baseline stored in a writable local directory (`backend/data/`) can potentially be tampered with if an attacker gains write access to that folder. In production environments, baselines should be stored on read-only media, cryptographically signed, or shipped to a remote write-once log server.
3. **Local-Only Binding:** The FastAPI backend binds strictly to `127.0.0.1:8000` and is never exposed to the public internet.
4. **Non-Destructive Auditing:** HASHWATCH never modifies, deletes, encrypts, or executes monitored files.

---

## Project Structure

```text
HASHWATCH/
├── frontend/               # React + Vite + Tailwind CSS application
├── backend/                # FastAPI + Python Security Engine
│   ├── app/
│   │   ├── api/            # REST API endpoints
│   │   ├── core/           # Hashing, scanning, baseline, verification
│   │   ├── services/       # Monitoring & reporting services
│   │   ├── models/         # Pydantic request/response schemas
│   │   ├── storage/        # JSON persistence layer
│   │   └── utils/          # Path & logging helpers
│   ├── data/               # Untracked local baseline & scan history JSON
│   ├── reports/            # Untracked generated PDF reports
│   └── tests/              # Automated pytest suite
├── docs/                   # Project, API, and Testing documentation
├── run_hashwatch.bat       # One-click Windows launcher
└── README.md
```

---

## Getting Started (Windows)

### Quick Launch
Once dependencies are installed, double-click **`run_hashwatch.bat`** or run it from PowerShell:
```powershell
.\run_hashwatch.bat
```

### Manual Backend Setup & Run
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Manual Frontend Setup & Run
```powershell
cd frontend
npm install
npm run dev
```

### Running Backend Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
