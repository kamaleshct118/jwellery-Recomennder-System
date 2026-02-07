import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from core.config import Config
from api.endpoints import router as api_router
from services.search_engine import search_engine

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🌟 Starting up Aurum Server...")
    try:
        search_engine.initialize()
    except Exception as e:
        print(f"❌ Failed to initialize search engine: {e}")
    yield
    # Shutdown
    print("👋 Shutting down Aurum Server...")

app = FastAPI(
    title=Config.PROJECT_NAME,
    version=Config.VERSION,
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=Config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static Files (dataset images)
# Assumes dataset is in the 'tanishq-jewellery-dataset' folder inside server
if os.path.exists(Config.DATASET_DIR):
    app.mount("/images", StaticFiles(directory=Config.DATASET_DIR), name="images")
    print(f"✅ Serving images from {Config.DATASET_DIR}")
else:
    print(f"⚠️ Warning: Dataset directory {Config.DATASET_DIR} not found. Images will not be served.")

# Fallback for images if the structure is slightly different (e.g. nested)
# The dataset structure seems to be `tanishq-jewellery-dataset/Jewellery_Data/...`
# So mounting `tanishq-jewellery-dataset` at `/images` means accessing `/images/Jewellery_Data/...`

app.include_router(api_router, prefix=Config.API_PREFIX)

@app.get("/")
async def root():
    return {"message": "Aurum Jewellery Search API is running", "version": Config.VERSION}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=Config.HOST, port=Config.PORT, reload=True)
