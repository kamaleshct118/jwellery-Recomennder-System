"""
===================================================================================
FASTAPI ENDPOINT ROUTER LAYER (backend/routes.py)
===================================================================================
Description:
  Defines RESTful HTTP endpoints for client interaction:
    1. POST /api/search         - JSON Base64 image & text query.
    2. POST /api/search/upload  - multipart/form-data image file & text query.
    3. GET  /api/collection     - Random product sample with optional filters.
    4. GET  /api/filters        - Real catalog filter options and counts.

  Endpoints are synchronous `def` functions so FastAPI runs blocking PyTorch /
  Gemini calls in its threadpool without freezing the asyncio event loop.
===================================================================================
"""

import base64
import binascii
import io
import logging
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from PIL import Image, UnidentifiedImageError

from config import Config
from schemas import FilterOptionsResponse, SearchRequest, SearchResponse
from search_engine import search_engine

logger = logging.getLogger(__name__)

router = APIRouter()


def _decode_and_validate_image_bytes(image_bytes: bytes) -> Image.Image:
    """Validates image byte size and dimensions before full RGB decoding."""
    if len(image_bytes) > Config.MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"Image exceeds maximum allowed size of {Config.MAX_IMAGE_BYTES // (1024 * 1024)} MB.",
        )

    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            w, h = img.size
            if w > Config.MAX_IMAGE_DIMENSION or h > Config.MAX_IMAGE_DIMENSION:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Image dimensions ({w}x{h}) exceed maximum allowed "
                        f"{Config.MAX_IMAGE_DIMENSION}x{Config.MAX_IMAGE_DIMENSION}."
                    ),
                )
            return img.convert("RGB")
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image payload: {exc}")


def _decode_base64_image(image_data: str) -> tuple[Image.Image, bytes]:
    raw_b64 = image_data.strip()
    if "," in raw_b64:
        raw_b64 = raw_b64.split(",", 1)[1]

    # Quick pre-check before allocating decoded bytes
    max_b64_len = ((Config.MAX_IMAGE_BYTES + 2) // 3) * 4 + 16
    if len(raw_b64) > max_b64_len:
        raise HTTPException(
            status_code=400,
            detail=f"Image exceeds maximum allowed size of {Config.MAX_IMAGE_BYTES // (1024 * 1024)} MB.",
        )

    try:
        image_bytes = base64.b64decode(raw_b64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(status_code=400, detail=f"Invalid base64 image data: {exc}")

    return _decode_and_validate_image_bytes(image_bytes), image_bytes


MAX_QUERY_LENGTH = 500


def _execute_search(
    query: Optional[str],
    image: Optional[Image.Image],
    image_bytes: Optional[bytes],
    limit: Optional[int],
    category: Optional[str],
    metal: Optional[str],
    stone: Optional[str],
    occasion: Optional[str],
) -> SearchResponse:
    if query is not None and len(query) > MAX_QUERY_LENGTH:
        raise HTTPException(
            status_code=400,
            detail=f"Query exceeds maximum allowed length of {MAX_QUERY_LENGTH} characters.",
        )

    effective_limit = Config.DEFAULT_TOP_K if limit is None else max(1, min(limit, Config.MAX_TOP_K))
    results = search_engine.search(
        text_input=query,
        image_input=image,
        image_bytes=image_bytes,
        top_k=effective_limit,
        category=category or "All",
        metal=metal or "All",
        stone=stone or "All",
        occasion=occasion or "All",
    )

    if "error" in results and not results.get("items"):
        if results.get("status_code") == 503:
            raise HTTPException(status_code=503, detail=results["error"])
        return SearchResponse(
            text=results.get("reasoning", results.get("error", "No matches found")),
            items=[],
            intent_info=results.get("intent_info"),
            applied_filters=results.get("applied_filters"),
            total_candidates=results.get("total_candidates", 0),
        )

    return SearchResponse(
        text=results["text"],
        items=results["items"],
        intent_info=results.get("intent_info"),
        applied_filters=results.get("applied_filters"),
        total_candidates=results.get("total_candidates"),
    )


@router.post("/search", response_model=SearchResponse)
def search_jewellery(request: SearchRequest):
    """Primary multimodal search endpoint (JSON payload with optional Base64 image)."""
    try:
        image = None
        image_bytes = None
        if request.image_data:
            image, image_bytes = _decode_base64_image(request.image_data)

        return _execute_search(
            query=request.query,
            image=image,
            image_bytes=image_bytes,
            limit=request.limit,
            category=request.category,
            metal=request.metal,
            stone=request.stone,
            occasion=request.occasion,
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Unhandled error in POST /api/search")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {exc}")


@router.post("/search/upload", response_model=SearchResponse)
def search_jewellery_upload(
    query: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
    limit: Optional[int] = Form(default=10),
    category: Optional[str] = Form(default="All"),
    metal: Optional[str] = Form(default="All"),
    stone: Optional[str] = Form(default="All"),
    occasion: Optional[str] = Form(default="All"),
):
    """Multipart/form-data multimodal search endpoint accepting an uploaded image file."""
    try:
        image = None
        image_bytes = None
        if file is not None:
            image_bytes = file.file.read(Config.MAX_IMAGE_BYTES + 1)
            image = _decode_and_validate_image_bytes(image_bytes)

        return _execute_search(
            query=query,
            image=image,
            image_bytes=image_bytes,
            limit=limit,
            category=category,
            metal=metal,
            stone=stone,
            occasion=occasion,
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Unhandled error in POST /api/search/upload")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {exc}")


@router.get("/collection", response_model=SearchResponse)
def get_collection(
    limit: int = Query(default=50, ge=1, le=200),
    category: str = Query(default="All"),
    metal: str = Query(default="All"),
    stone: str = Query(default="All"),
    occasion: str = Query(default="All"),
):
    """Returns a random selection of catalog items with optional pre-filters."""
    try:
        results = search_engine.get_random_items(
            limit=limit,
            category=category,
            metal=metal,
            stone=stone,
            occasion=occasion,
        )
        return SearchResponse(
            text="Explore our complete collection.",
            items=results["items"],
            intent_info=None,
            applied_filters={
                "category": category,
                "metal": metal,
                "stone": stone,
                "occasion": occasion,
            },
            total_candidates=results.get("total_candidates", len(results["items"])),
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Unhandled error in GET /api/collection")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {exc}")


@router.get("/filters", response_model=FilterOptionsResponse)
def get_filters():
    """Returns real available filter options and counts computed from the loaded catalog."""
    try:
        return search_engine.get_filter_options()
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Unhandled error in GET /api/filters")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {exc}")
