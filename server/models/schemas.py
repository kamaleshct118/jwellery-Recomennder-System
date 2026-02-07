from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class SearchRequest(BaseModel):
    query: str
    image_data: Optional[str] = None # Base64 encoded image
    limit: Optional[int] = 10
    category: Optional[str] = "All"

class JewelleryItem(BaseModel):
    id: str
    name: str
    category: str
    price: str
    image: str
    description: str
    material: str
    gemstone: Optional[str] = None
    confidence: float
    metadata: Dict[str, Any]

class SearchResponse(BaseModel):
    text: str
    items: List[JewelleryItem]
    intent_info: Optional[Dict[str, Any]] = None
