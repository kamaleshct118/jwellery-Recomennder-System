"""
===================================================================================
PYDANTIC DATA MODELS & API SCHEMAS (backend/schemas.py)
===================================================================================
Description:
  Defines strict data schemas for API request payloads and response contracts:
    - SearchRequest: Ingests user query text, Base64 image payload, limit, and category.
    - JewelleryItem: Represents a single hydrated product result.
    - SearchResponse: Response wrapper containing text summary, item list, and intent metadata.
===================================================================================
"""

from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class SearchRequest(BaseModel):
    """Client Input Schema for POST /api/search"""
    query: Optional[str] = None              # Raw user search text query
    image_data: Optional[str] = None         # Base64 encoded image payload
    limit: Optional[int] = 10                # Result count limit (top_k)
    category: Optional[str] = "All"          # Optional category filter string ("Rings", etc.)

class JewelleryItem(BaseModel):
    """Product Item Schema for individual result items"""
    id: str                                  # Relative file path identifier
    name: str                                # Generated human-readable product title
    category: str                            # Product category string
    price: str                               # Product price string
    image: str                               # Image path relative to static server
    description: str                         # Generated product description
    material: str                            # Extracted metal finish (e.g. Gold)
    gemstone: Optional[str] = None           # Extracted gemstone presence (e.g. Diamond)
    confidence: float                        # Calculated confidence score (0.0 - 1.0)
    metadata: Dict[str, Any]                 # Full raw metadata dictionary

class SearchResponse(BaseModel):
    """Client Output Schema for API search results"""
    text: str                                # Response message summary
    items: List[JewelleryItem]               # Array of hydrated product items
    intent_info: Optional[Dict[str, Any]] = None # Gemini intent debug metadata
