"""
===================================================================================
FASTAPI APPLICATION ENTRY POINT (backend/main.py)
===================================================================================
Description:
  Main entry point for the Aurum Jewellery Search API backend.
  Initializes CORS middleware, static image file serving, API router endpoints,
  and manages server lifespan startup/shutdown hooks (loading CLIP, FAISS, Metadata into RAM).

Usage:
  cd backend
  python main.py
  OR
  uvicorn main:app --reload --port 8000
===================================================================================
"""

import os
import sys

# Configure UTF-8 encoding for Windows terminal stdout
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import Config
from routes import router as api_router
from search_engine import search_engine

# Define Server Lifespan Context Manager (Startup / Shutdown Hooks)
@asynccontextmanager
async def lifespan(app: FastAPI):
    # --- STARTUP PHASE ---
    print("🌟 Starting up Aurum Server...")
    try:
        # Load CLIP Model, FAISS Index, and Metadata Store into RAM/VRAM
        search_engine.initialize()
    except Exception as e:
        print(f"❌ Failed to initialize search engine state: {e}")
    
    yield  # Server runs and handles incoming requests here

    # --- SHUTDOWN PHASE ---
    print("👋 Shutting down Aurum Server...")

# Instantiate FastAPI Application
app = FastAPI(
    title=Config.PROJECT_NAME,
    version=Config.VERSION,
    lifespan=lifespan
)

# Configure Cross-Origin Resource Sharing (CORS) Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=Config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Static File Server for Product Catalog Images
if os.path.exists(Config.DATASET_DIR):
    app.mount("/images", StaticFiles(directory=Config.DATASET_DIR), name="images")
    print(f"✅ Serving static catalog images from {Config.DATASET_DIR}")
else:
    print(f"⚠️ Warning: Dataset directory {Config.DATASET_DIR} not found. Images will not be served static.")

# Register API Endpoint Router under prefix (/api)
app.include_router(api_router, prefix=Config.API_PREFIX)

# Root Health-Check Endpoint
@app.get("/")
async def root():
    return {
        "status": "online",
        "message": "Aurum Multimodal Search API Backend",
        "version": Config.VERSION
    }

# Standalone Uvicorn Execution Entry Point
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=Config.HOST, port=Config.PORT, reload=True)
