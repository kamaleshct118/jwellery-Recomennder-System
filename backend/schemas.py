"""
===================================================================================
PYDANTIC DATA MODELS & API SCHEMAS (backend/schemas.py)
===================================================================================
Description:
  Defines strict data schemas for API request payloads and response contracts.
===================================================================================
"""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    """Client input schema for POST /api/search."""
    query: Optional[str] = Field(default=None, max_length=500)
    image_data: Optional[str] = None
    limit: Optional[int] = Field(default=10, ge=1, le=30)
    category: Optional[str] = Field(default="All", max_length=64)
    metal: Optional[str] = Field(default="All", max_length=64)
    stone: Optional[str] = Field(default="All", max_length=64)
    occasion: Optional[str] = Field(default="All", max_length=64)


class JewelleryItem(BaseModel):
    """Product item schema for individual search/collection results."""
    id: str
    name: str
    category: str
    price: str
    image: str
    description: str
    material: str
    gemstone: Optional[str] = None
    occasion: Optional[str] = None
    confidence: float
    score_label: Optional[str] = None
    metadata: Dict[str, Any]


class SearchResponse(BaseModel):
    """Client output schema for API search & collection results."""
    text: str
    items: List[JewelleryItem]
    intent_info: Optional[Dict[str, Any]] = None
    applied_filters: Optional[Dict[str, str]] = None
    total_candidates: Optional[int] = None


class HealthResponse(BaseModel):
    """System health check response schema for GET /health."""
    status: str
    ready: bool
    encoder_ready: bool
    index_ready: bool
    gemini_ready: bool
    total_items: int


class FilterOption(BaseModel):
    """Single filter facet value with catalog item count."""
    value: str
    label: str
    count: int


class FilterOptionsResponse(BaseModel):
    """Available catalog filter options and counts for GET /api/filters."""
    categories: List[FilterOption]
    metals: List[FilterOption]
    stones: List[FilterOption]
    occasions: List[FilterOption]
    total_items: int
