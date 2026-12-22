"""
===================================================================================
CENTRALIZED CONFIGURATION MODULE (backend/config.py)
===================================================================================
Description:
  Centralizes application constants, directory paths, ML model IDs,
  limits, CORS origins, and environment variable resolution for the Aurum backend.
===================================================================================
"""

import os
from typing import List

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass


def _parse_origins(raw: str) -> List[str]:
    default_origins = [
        "http://localhost:5173",
        "http://localhost:8080",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8080",
    ]
    if not raw or not raw.strip():
        return default_origins
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    return origins or default_origins


class Config:
    # --- APPLICATION METADATA ---
    PROJECT_NAME = "Aurum Jewellery Search Engine"
    VERSION = "2.0.0"
    API_PREFIX = "/api"

    # --- DIRECTORY & FILE PATHS (Env-overridable for Docker / portability) ---
    BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
    ROOT_DIR = os.path.dirname(BACKEND_DIR)

    DATA_DIR = os.getenv("DATA_DIR") or os.path.join(ROOT_DIR, "data")
    DATASET_DIR = os.getenv("DATASET_DIR") or os.path.join(DATA_DIR, "tanishq-jewellery-dataset")
    SAVE_DIR = os.getenv("SAVE_DIR") or os.path.join(DATA_DIR, "faiss_index")
    METADATA_PATH = os.getenv("METADATA_PATH") or os.path.join(DATA_DIR, "tanishq_metadata.json")
    GATEWAY_PROMPT_PATH = os.getenv("GATEWAY_PROMPT_PATH") or os.path.join(
        BACKEND_DIR, "prompts", "gemini_gateway_prompt.txt"
    )

    # --- NEURAL MODEL CONFIGURATION ---
    # Default: Marqo-FashionSigLIP (768-D, shared Text+Image ViT-B/16 space via open_clip).
    # Legacy fallback: "openai/clip-vit-base-patch32" (512-D via transformers).
    EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL") or os.getenv("CLIP_MODEL", "Marqo/marqo-fashionSigLIP")
    EMBEDDING_BACKEND = os.getenv("EMBEDDING_BACKEND", "auto")  # "auto" | "open_clip" | "transformers_clip"
    CLIP_MODEL = EMBEDDING_MODEL  # Backward-compatible alias
    DEVICE = os.getenv("DEVICE") or (
        "cuda" if (os.environ.get("CUDA_VISIBLE_DEVICES") or os.environ.get("USE_CUDA")) else "cpu"
    )

    # --- HYPER-PARAMETERS FOR RETRIEVAL & RE-RANKING ---
    DEFAULT_TOP_K = 10
    MAX_TOP_K = 30
    RERANK_K = 30

    # --- IMAGE & REQUEST SAFETY LIMITS ---
    MAX_IMAGE_BYTES = int(os.getenv("MAX_IMAGE_BYTES", str(5 * 1024 * 1024)))  # 5 MB
    MAX_REQUEST_BYTES = int(os.getenv("MAX_REQUEST_BYTES", str(10 * 1024 * 1024)))  # 10 MB (base64 overhead)
    MAX_IMAGE_DIMENSION = int(os.getenv("MAX_IMAGE_DIMENSION", "4096"))

    # --- GOOGLE GEMINI INTENT GATEWAY CONFIGURATION ---
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-flash-lite-latest")
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
    GEMINI_TIMEOUT = min(float(os.getenv("GEMINI_TIMEOUT", "12.0")), 12.0)
    GEMINI_CACHE_MAX_SIZE = int(os.getenv("GEMINI_CACHE_MAX_SIZE", "256"))
    GEMINI_CACHE_TTL_SECONDS = int(os.getenv("GEMINI_CACHE_TTL_SECONDS", "600"))

    # --- FASTAPI SERVER NETWORKING CONFIGURATION ---
    HOST = os.getenv("HOST", "0.0.0.0")
    PORT = int(os.getenv("PORT", "8000"))
    FRONTEND_ORIGINS = _parse_origins(os.getenv("FRONTEND_ORIGINS", ""))
