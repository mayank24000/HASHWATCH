"""FastAPI application entry point for HASHWATCH.

Binds strictly to localhost (127.0.0.1) and restricts CORS to the local React frontend.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.fim import router as fim_router
from app.api.health import router as health_router
from app.api.monitor import router as monitor_router
from app.api.reports import router as reports_router
from app.core.config import ALLOWED_ORIGINS, API_HOST, API_PORT, APP_NAME, APP_VERSION
from app.services.monitor_service import monitor_service


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Ensure background watchdog observer stops cleanly on server shutdown."""
    yield
    monitor_service.stop()


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    app = FastAPI(
        title=APP_NAME,
        version=APP_VERSION,
        description="Local File Integrity Monitoring API using SHA-256 cryptographic hashing.",
        lifespan=lifespan,
    )

    # Restrict CORS to local frontend origin only
    app.add_middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register API routes under /api prefix
    app.include_router(health_router, prefix="/api")
    app.include_router(fim_router, prefix="/api")
    app.include_router(monitor_router, prefix="/api")
    app.include_router(reports_router, prefix="/api")

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=API_HOST, port=API_PORT, reload=True)
