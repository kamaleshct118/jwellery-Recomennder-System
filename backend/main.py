"""
===================================================================================
FASTAPI APPLICATION ENTRY POINT (backend/main.py)
===================================================================================
Description:
  Main entry point for the Aurum Jewellery Search API backend.
  Configures structured logging, GZip compression, request-ID/latency/security
  headers middleware, early Content-Length guard, strict CORS, static catalog
  serving, health check endpoint, API router, and lifespan startup/shutdown hooks.
===================================================================================
"""

import logging
import os
import sys
import time
import uuid
from contextlib import asynccontextmanager

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from config import Config
from routes import router as api_router
from schemas import HealthResponse
from search_engine import search_engine

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO").upper(),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up %s v%s...", Config.PROJECT_NAME, Config.VERSION)
    try:
        search_engine.initialize()
    except Exception:
        logger.exception("Failed to initialize search engine during startup.")
    yield
    logger.info("Shutting down %s...", Config.PROJECT_NAME)


app = FastAPI(
    title=Config.PROJECT_NAME,
    version=Config.VERSION,
    lifespan=lifespan,
)

# Compress larger JSON payloads (e.g. /api/collection, /api/search)
app.add_middleware(GZipMiddleware, minimum_size=1024)

# Strict CORS: never pair wildcard origins with allow_credentials=True.
allow_credentials = "*" not in Config.FRONTEND_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=Config.FRONTEND_ORIGINS,
    allow_credentials=allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_and_observability_middleware(request: Request, call_next):
    # Early Content-Length guard prevents parsing oversized JSON/base64 payloads into RAM.
    content_length = request.headers.get("content-length")
    if content_length is not None:
        try:
            if int(content_length) > Config.MAX_REQUEST_BYTES:
                return JSONResponse(
                    status_code=413,
                    content={"detail": f"Request body exceeds maximum allowed size ({Config.MAX_REQUEST_BYTES // (1024 * 1024)} MB)."},
                )
        except ValueError:
            return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header."})

    request_id = request.headers.get("x-request-id") or uuid.uuid4().hex[:12]
    start = time.perf_counter()
    response = await call_next(request)
    duration_ms = round((time.perf_counter() - start) * 1000, 1)

    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time-Ms"] = str(duration_ms)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"

    logger.info(
        "%s %s -> %d (%.1f ms) [req=%s]",
        request.method,
        request.url.path,
        response.status_code,
        duration_ms,
        request_id,
    )
    return response


if os.path.exists(Config.DATASET_DIR):
    app.mount("/images", StaticFiles(directory=Config.DATASET_DIR), name="images")
    logger.info("Serving static catalog images from %s", Config.DATASET_DIR)
else:
    logger.warning("Dataset directory %s not found; static images disabled.", Config.DATASET_DIR)

app.include_router(api_router, prefix=Config.API_PREFIX)


@app.get("/")
def root():
    return {
        "status": "online",
        "message": "Aurum Multimodal Search API Backend",
        "version": Config.VERSION,
    }


@app.get("/health", response_model=HealthResponse)
def health():
    return search_engine.get_status()


if __name__ == "__main__":
    import uvicorn

    reload_enabled = os.getenv("RELOAD", "false").strip().lower() in {"1", "true", "yes"}
    uvicorn.run("main:app", host=Config.HOST, port=Config.PORT, reload=reload_enabled)
