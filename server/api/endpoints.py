from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Optional
import base64
import io
from PIL import Image
from services.search_engine import search_engine
from models.schemas import SearchResponse, SearchRequest

router = APIRouter()

@router.post("/search", response_model=SearchResponse)
async def search_jewellery(request: SearchRequest):
    """
    Search for jewellery using text and/or image.
    Interprets user intent using Gemini and retrieves results using FAISS/CLIP.
    """
    try:
        image = None
        if request.image_data:
            try:
                # Remove header if present (data:image/jpeg;base64,...)
                if "," in request.image_data:
                    request.image_data = request.image_data.split(",")[1]
                
                image_bytes = base64.b64decode(request.image_data)
                image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Invalid image data: {str(e)}")

        if request.limit < 1:
            request.limit = 10 # Default to 10 if invalid number
            
        results = search_engine.search(request.query, image, top_k=request.limit, category=request.category)
        
        if "error" in results:
             # Depending on frontend logic, might want to return empty items instead of 400
             # But if it's an "error", maybe 400 is appropriate or just 200 with error message in text
             if results["items"] == []:
                 return SearchResponse(
                     text=results.get("reasoning", results["error"]),
                     items=[],
                     intent_info=None
                 )

        return SearchResponse(
            text=results["text"],
            items=results["items"],
            intent_info=results.get("intent_info")
        )

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/collection", response_model=SearchResponse)
async def get_collection():
    """
    Get a random collection of jewellery items.
    """
    try:
        results = search_engine.get_random_items(limit=50)
        return SearchResponse(
            text="Explore our complete collection.",
            items=results["items"],
            intent_info=None
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
