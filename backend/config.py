"""
===================================================================================
CENTRALIZED CONFIGURATION MODULE (backend/config.py)
===================================================================================
Description:
  Centralizes application constants, directory paths, ML model IDs,
  and environment variable resolution for the Aurum backend engine.
===================================================================================
"""

import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    # --- APPLICATION METADATA ---
    PROJECT_NAME = "Aurum Jewellery Search"
    VERSION = "1.0.0"
    API_PREFIX = "/api"
    
    # --- DIRECTORY & FILE PATHS ---
    BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
    ROOT_DIR = os.path.dirname(BACKEND_DIR)
    
    # External Data Directory (outside backend)
    DATA_DIR = os.path.join(ROOT_DIR, "data")
    DATASET_DIR = os.path.join(DATA_DIR, "tanishq-jewellery-dataset")
    SAVE_DIR = os.path.join(DATA_DIR, "faiss_index")
    METADATA_PATH = os.path.join(DATA_DIR, "tanishq_metadata.json")
    
    # --- NEURAL MODEL CONFIGURATION ---
    CLIP_MODEL = "openai/clip-vit-base-patch32"
    DEVICE = "cuda" if (os.environ.get("CUDA_VISIBLE_DEVICES") or os.environ.get("USE_CUDA")) else "cpu"
    
    # --- HYPER-PARAMETERS FOR RETRIEVAL & RE-RANKING ---
    DEFAULT_TOP_K = 10
    RERANK_K = 40
    CONFIDENCE_THRESHOLD = 0.4
    
    # --- GEMINI INTENT NORMALIZER CONFIGURATION ---
    GEMINI_MODEL = "gemini-1.5-flash"
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
    
    # --- FASTAPI SERVER NETWORKING CONFIGURATION ---
    HOST = "0.0.0.0"
    PORT = 8000
    CORS_ORIGINS = ["*"]
