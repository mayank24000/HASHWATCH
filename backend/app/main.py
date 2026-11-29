"""FastAPI application entry point for HASHWATCH.

Binds strictly to localhost (127.0.0.1) and restricts CORS to the local React frontend.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.fim import router as fim_router
from app.api.health import router as health_router
from app.core.config import ALLOWED_ORIGINS, API_HOST, API_PORT, APP_NAME, APP_VERSION


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    app = FastAPI(
        title=APP_NAME,
        version=APP_VERSION,
        description="Local File Integrity Monitoring API using SHA-256 cryptographic hashing.",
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

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=API_HOST, port=API_PORT, reload=True)
