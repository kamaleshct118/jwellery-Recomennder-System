import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    PROJECT_NAME = "Aurum Jewellery Search"
    VERSION = "1.0.0"
    API_PREFIX = "/api"
    
    # Paths
    BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    DATASET_DIR = os.path.join(BASE_DIR, "tanishq-jewellery-dataset")
    SAVE_DIR = os.path.join(BASE_DIR, "faiss_index")
    METADATA_PATH = os.path.join(BASE_DIR, "tanishq_metadata.json")
    
    # Model Config
    CLIP_MODEL = "openai/clip-vit-base-patch32"
    DEVICE = "cuda" if os.environ.get("CUDA_VISIBLE_DEVICES") else "cpu" # Simply check if env var set or rely on torch later
    
    # Search Config
    DEFAULT_TOP_K = 10
    RERANK_K = 20
    CONFIDENCE_THRESHOLD = 0.4
    
    # Gemini Config
    GEMINI_MODEL = "gemini-2.5-flash"
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
    
    # Server Config
    HOST = "0.0.0.0"
    PORT = 8000
    CORS_ORIGINS = ["*"] # Allow all for dev to avoid 400 Bad Request on OPTIONS if origin mismatch
