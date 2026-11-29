@echo off
title HASHWATCH - File Integrity Monitoring System
echo ============================================================
echo   HASHWATCH - File Integrity Monitoring System
echo   "Every File. Every Change. Every Time."
echo ============================================================
echo.

REM 1. Check Backend Virtual Environment
if not exist "backend\.venv\Scripts\python.exe" (
    echo [ERROR] Backend virtual environment not found at backend\.venv
    echo Please create it and install dependencies first:
    echo   cd backend
    echo   python -m venv .venv
    echo   .venv\Scripts\activate
    echo   pip install -r requirements.txt
    pause
    exit /b 1
)

REM 2. Check Frontend Dependencies
if not exist "frontend\node_modules" (
    echo [ERROR] Frontend dependencies not found at frontend\node_modules
    echo Please install them first:
    echo   cd frontend
    echo   npm install
    pause
    exit /b 1
)

echo [1/2] Starting HASHWATCH FastAPI Backend (http://127.0.0.1:8000)...
start "HASHWATCH Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

echo [2/2] Starting HASHWATCH React Frontend (http://localhost:5173)...
start "HASHWATCH Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Both services are starting in separate windows.
echo Open your browser to: http://localhost:5173
echo.
pause
