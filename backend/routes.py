"""
===================================================================================
FASTAPI ENDPOINT ROUTER LAYER (backend/routes.py)
===================================================================================
Description:
  Defines RESTful HTTP endpoints for client interaction:
    1. POST /api/search     - Accepts Base64 image & text query, routes to Search Engine.
    2. GET  /api/collection - Retrieves random product sample collection.

Dependencies:
  - backend/search_engine.py (SearchEngine instance)
  - backend/schemas.py (Pydantic Request & Response Schemas)
===================================================================================
"""

import base64
import io
import traceback
from typing import Optional
from PIL import Image
from fastapi import APIRouter, HTTPException

from search_engine import search_engine
from schemas import SearchResponse, SearchRequest

# Create API Router instance
router = APIRouter()

@router.post("/search", response_model=SearchResponse)
async def search_jewellery(request: SearchRequest):
    """
    Primary Multimodal Search Endpoint.
    
    Processing Steps:
      1. Decodes Base64 image payload (if present) into PIL Image object.
      2. Validates query limit parameters.
      3. Passes inputs to SearchEngine for Gemini intent normalization, CLIP vector embedding,
         FAISS candidate retrieval, and 2-layer post-re-ranking.
      4. Serializes hydrated product list into JSON response schema.
    """
    try:
        image = None
        # 1. Base64 Image Ingestion & Decoding
        if request.image_data:
            try:
                raw_b64 = request.image_data
                if "," in raw_b64:
                    raw_b64 = raw_b64.split(",")[1]
                
                image_bytes = base64.b64decode(raw_b64)
                image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Invalid image payload: {str(e)}")

        # 2. Limit Validation
        if request.limit < 1:
            request.limit = 10

        # 3. Route Query to Search Engine
        results = search_engine.search(
            text_input=request.query,
            image_input=image,
            top_k=request.limit,
            category=request.category
        )
        
        # 4. Handle Search Errors / Empty Results
        if "error" in results and not results.get("items"):
            return SearchResponse(
                text=results.get("reasoning", results.get("error", "No matches found")),
                items=[],
                intent_info=None
            )

        # 5. Return Valid Search Response
        return SearchResponse(
            text=results["text"],
            items=results["items"],
            intent_info=results.get("intent_info")
        )

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")


@router.get("/collection", response_model=SearchResponse)
async def get_collection():
    """
    Catalog Collection Sample Endpoint.
    Returns a random selection of products for initial UI grid population.
    """
    try:
        results = search_engine.get_random_items(limit=50)
        return SearchResponse(
            text="Explore our complete collection.",
            items=results["items"],
            intent_info=None
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")
