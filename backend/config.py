"""
===================================================================================
CENTRALIZED CONFIGURATION MODULE (backend/config.py)
===================================================================================
Description:
  Centralizes application constants, directory paths, ML model IDs,
  prompt templates, and environment variable resolution for the Aurum backend engine.
===================================================================================
"""

import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    # --- APPLICATION METADATA ---
    PROJECT_NAME = "Aurum Jewellery Search Engine"
    VERSION = "1.0.0"
    API_PREFIX = "/api"
    
    # --- DIRECTORY & FILE PATHS ---
    BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
    ROOT_DIR = os.path.dirname(BACKEND_DIR)
    
    # External Data Directory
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
    
    # --- GOOGLE GEMINI 3.6 FLASH INTENT NORMALIZER CONFIGURATION ---
    GEMINI_MODEL = "gemini-3.6-flash"
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY") or os.getenv("NVIDIA_API_KEY")
    GEMINI_TIMEOUT = 30.0  # Seconds allowed for Gemini intent normalization
    
    # Aliases for backward compatibility
    NVIDIA_MODEL = GEMINI_MODEL
    NVIDIA_API_KEY = GOOGLE_API_KEY
    AI_TIMEOUT = GEMINI_TIMEOUT

    
    # --- FASTAPI SERVER NETWORKING CONFIGURATION ---
    HOST = "0.0.0.0"
    PORT = 8000
    CORS_ORIGINS = ["*"]

    # --- CANONICAL CLIP PROMPT MAP (Prompt-Engineered Natural Language Templates) ---
    CLIP_PROMPT_MAP = {
        "jewellery_type": {
            "ring": "a photo of a jewellery ring worn on a finger",
            "necklace": "a photo of a gold necklace or chain worn around the neck",
            "earring": "a photo of a pair of dangling or stud earrings",
            "bracelet": "a photo of a wrist bracelet or wristband jewellery",
            "pendant": "a photo of a pendant charm hanging from a chain",
            "bangle": "a photo of traditional gold bangles or kangan worn on the wrist",
            "choker": "a photo of a tight choker necklace worn high on the neck",
            "mangalsutra": "a photo of an Indian mangalsutra black beads necklace",
            "anklet": "a photo of an anklet or payal worn around the ankle",
            "brooch": "a photo of a brooch pin ornament attached to clothing",
            "cufflinks": "a photo of luxury metal cufflinks for shirt cuffs"
        },
        "metal_finish": {
            "yellow_gold": "a photo of shiny yellow gold metal jewellery",
            "rose_gold": "a photo of pink rose gold metal jewellery",
            "white_gold": "a photo of silver white gold metal jewellery",
            "platinum": "a photo of pure platinum metal jewellery",
            "two_tone": "a photo of dual tone yellow and white gold combined jewellery",
            "antique_finish": "a photo of dark antique vintage gold jewellery",
            "silver": "a photo of sterling silver metal jewellery"
        },
        "stone_presence": {
            "diamond": "a photo of jewellery studded with clear sparkling diamonds",
            "gemstone": "a photo of jewellery crafted with colorful gemstones",
            "ruby": "a photo of jewellery set with red ruby gemstones",
            "emerald": "a photo of jewellery set with green emerald gemstones",
            "sapphire": "a photo of jewellery set with blue sapphire gemstones",
            "pearl": "a photo of jewellery adorned with natural pearls",
            "plain_metal": "a photo of solid smooth gold metal without any stones"
        },
        "design_motif": {
            "floral": "a photo of jewellery featuring flower and leaf floral design patterns",
            "geometric": "a photo of modern clean geometric shape line jewellery",
            "traditional": "a photo of intricate ornate traditional royal heritage jewellery",
            "minimalist": "a photo of thin subtle minimalist simple contemporary jewellery",
            "abstract": "a photo of abstract modern artistic jewellery design",
            "peacock": "a photo of Indian peacock motif jewellery design",
            "bridal": "a photo of grand wedding bridal jewellery set"
        },
        "occasion": {
            "bridal": "a photo of heavy grand wedding bridal jewellery set",
            "festive": "a photo of glamorous festive celebration party jewellery",
            "daily_wear": "a photo of simple casual lightweight daily wear jewellery",
            "office": "a photo of professional subtle office wear jewellery"
        }
    }
