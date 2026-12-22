"""
===================================================================================
GEMINI INTENT & SECURITY GATEWAY (backend/gateway.py)
===================================================================================
Description:
  Singleton-friendly Gemini intent normalizer that:
    - Pre-loads the system prompt once at initialization.
    - Reuses a single verified GenerativeModel instance (no per-request rebuilds).
    - Uses a bounded TTL/LRU cache keyed by sha256(image_bytes + normalized_text).
    - Enforces a strict per-request timeout (<= 12s) with fast fail-open fallback.
    - Explicitly classifies image_kind as "photo" | "sketch" | "text_only".
===================================================================================
"""

import hashlib
import io
import json
import logging
import math
import os
import re
import threading
import time
from collections import OrderedDict
from typing import Any, Dict, Optional

from PIL import Image

from config import Config

logger = logging.getLogger(__name__)

try:
    from cachetools import TTLCache
except ImportError:
    TTLCache = None

try:
    import google.generativeai as genai
except ImportError:
    genai = None

VALID_IMAGE_KINDS = {"photo", "sketch", "text_only"}
MAX_REWRITTEN_QUERY_LEN = 120
MAX_REASONING_LEN = 400

ALLOWED_TAXONOMY = {
    "jewellery_type": {
        "ring", "necklace", "earring", "bracelet", "pendant", "bangle",
        "choker", "mangalsutra", "anklet", "brooch", "cufflinks", "other_jewellery",
    },
    "metal_finish": {
        "yellow_gold", "rose_gold", "white_gold", "platinum",
        "two_tone", "antique_finish", "silver",
    },
    "stone_presence": {
        "diamond", "gemstone", "ruby", "emerald", "sapphire", "pearl", "plain_metal",
    },
    "design_motif": {
        "minimalist", "traditional", "floral", "geometric", "abstract",
        "peacock", "heart", "bridal", "custom_motif",
    },
    "occasion": {"bridal", "festive", "daily_wear", "office"},
}


def sanitize_output_text(value: Any, max_len: int) -> str:
    """Strips control chars and angle brackets, collapses whitespace, and caps length."""
    if not isinstance(value, str):
        return ""
    cleaned = re.sub(r"[\x00-\x1f\x7f<>]+", " ", value)
    cleaned = " ".join(cleaned.split())
    return cleaned[:max_len].strip()


def sanitize_attributes(raw_attrs: Any) -> Dict[str, str]:
    """Allow-lists attribute keys and values strictly against ALLOWED_TAXONOMY."""
    if not isinstance(raw_attrs, dict):
        return {}
    clean: Dict[str, str] = {}
    for field, allowed_values in ALLOWED_TAXONOMY.items():
        val = raw_attrs.get(field)
        if not isinstance(val, str):
            continue
        norm = val.strip().lower().replace("-", "_").replace(" ", "_")
        if norm in allowed_values:
            clean[field] = norm
    return clean


def wrap_untrusted_user_text(text: str) -> str:
    """Neutralizes closing delimiter tags and wraps user input as untrusted data."""
    safe = (text or "").replace("</user_query>", "").replace("<user_query>", "")
    return f"<user_query>\n{safe[:500]}\n</user_query>"

FALLBACK_SYSTEM_PROMPT = (
    "You are an AI Security & Intent Gateway for a Luxury Jewellery Search Engine. "
    "Output strict JSON with keys: is_valid_jewellery, input_type, image_kind "
    '("photo" | "sketch" | "text_only"), rewritten_query, confidence, reasoning, attributes.'
)


class _BoundedTTLCache:
    """Thread-safe bounded LRU+TTL cache fallback when cachetools is unavailable."""

    def __init__(self, maxsize: int = 256, ttl: int = 600):
        self.maxsize = max(1, maxsize)
        self.ttl = max(1, ttl)
        self._data: "OrderedDict[str, tuple[float, Dict[str, Any]]]" = OrderedDict()
        self._lock = threading.Lock()

    def get(self, key: str) -> Optional[Dict[str, Any]]:
        now = time.monotonic()
        with self._lock:
            entry = self._data.get(key)
            if entry is None:
                return None
            expires_at, value = entry
            if now >= expires_at:
                del self._data[key]
                return None
            self._data.move_to_end(key)
            return value

    def __setitem__(self, key: str, value: Dict[str, Any]) -> None:
        now = time.monotonic()
        with self._lock:
            if key in self._data:
                del self._data[key]
            self._data[key] = (now + self.ttl, value)
            while len(self._data) > self.maxsize:
                self._data.popitem(last=False)

    def __contains__(self, key: str) -> bool:
        return self.get(key) is not None

    def __getitem__(self, key: str) -> Dict[str, Any]:
        value = self.get(key)
        if value is None:
            raise KeyError(key)
        return value


def compute_cache_key(
    text: Optional[str],
    image: Optional[Image.Image] = None,
    image_bytes: Optional[bytes] = None,
) -> str:
    """Computes a collision-resistant SHA-256 cache key from raw image bytes and normalized text."""
    hasher = hashlib.sha256()

    if image_bytes:
        hasher.update(b"img:")
        hasher.update(image_bytes)
    elif image is not None:
        buf = io.BytesIO()
        image.save(buf, format="PNG")
        hasher.update(b"img:")
        hasher.update(buf.getvalue())
    else:
        hasher.update(b"img:none")

    normalized_text = " ".join((text or "").strip().lower().split())
    hasher.update(b"|txt:")
    hasher.update(normalized_text.encode("utf-8"))
    return hasher.hexdigest()


class GeminiGateway:
    """Manages a single reused Gemini model instance with bounded SHA-256 TTL caching."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        model_name: Optional[str] = None,
        timeout: Optional[float] = None,
        prompt_path: Optional[str] = None,
        cache_max_size: Optional[int] = None,
        cache_ttl_seconds: Optional[int] = None,
    ):
        self.api_key = api_key if api_key is not None else Config.GOOGLE_API_KEY
        self.model_name = model_name or Config.GEMINI_MODEL
        self.timeout = min(float(timeout if timeout is not None else Config.GEMINI_TIMEOUT), 12.0)
        self.prompt_path = prompt_path or Config.GATEWAY_PROMPT_PATH

        max_size = cache_max_size if cache_max_size is not None else Config.GEMINI_CACHE_MAX_SIZE
        ttl = cache_ttl_seconds if cache_ttl_seconds is not None else Config.GEMINI_CACHE_TTL_SECONDS
        if TTLCache is not None:
            self._cache = TTLCache(maxsize=max_size, ttl=ttl)
        else:
            self._cache = _BoundedTTLCache(maxsize=max_size, ttl=ttl)
        self._cache_lock = threading.Lock()

        self.system_instruction = self._load_prompt()
        self.model = None
        self.ready = False

    def _load_prompt(self) -> str:
        if self.prompt_path and os.path.exists(self.prompt_path):
            with open(self.prompt_path, "r", encoding="utf-8") as f:
                prompt = f.read().strip()
        else:
            logger.warning("Gateway prompt file not found at %s; using built-in prompt.", self.prompt_path)
            prompt = FALLBACK_SYSTEM_PROMPT
        return prompt + "\n\nCRITICAL: Output ONLY valid JSON without markdown code block backticks."

    def initialize(self) -> bool:
        """Configures and verifies a single Gemini GenerativeModel instance once at startup."""
        if not self.api_key:
            logger.info("Gemini gateway disabled: GOOGLE_API_KEY / GEMINI_API_KEY not set.")
            self.model = None
            self.ready = False
            return False

        if genai is None:
            logger.warning("Gemini gateway disabled: google-generativeai package is not installed.")
            self.model = None
            self.ready = False
            return False

        try:
            genai.configure(api_key=self.api_key)
            # Keep Google's default safety filters active (do not set BLOCK_NONE).
            try:
                model = genai.GenerativeModel(
                    model_name=self.model_name,
                    system_instruction=self.system_instruction,
                )
            except TypeError:
                model = genai.GenerativeModel(model_name=self.model_name)

            # Lightweight startup verification with bounded timeout
            res = model.generate_content("Ping", request_options={"timeout": self.timeout})
            if res is not None and hasattr(res, "text"):
                self.model = model
                self.ready = True
                logger.info("Gemini gateway initialized with model: %s", self.model_name)
                return True

            logger.warning("Gemini verification returned no text for model: %s", self.model_name)
        except Exception as exc:
            logger.warning("Failed to initialize Gemini gateway (%s): %s", self.model_name, exc)

        self.model = None
        self.ready = False
        return False

    def _cache_get(self, key: str) -> Optional[Dict[str, Any]]:
        with self._cache_lock:
            return self._cache.get(key)

    def _cache_set(self, key: str, value: Dict[str, Any]) -> None:
        with self._cache_lock:
            self._cache[key] = value

    def _default_image_kind(self, image: Optional[Image.Image], reasoning: str, attributes: Dict[str, Any]) -> str:
        if image is None:
            return "text_only"
        reasoning_l = (reasoning or "").lower()
        if any(tok in reasoning_l for tok in ("sketch", "drawing", "handwritten", "doodle")):
            return "sketch"
        if (attributes or {}).get("design_motif") == "custom_motif":
            return "sketch"
        return "photo"

    def _normalize_result(
        self,
        raw: Dict[str, Any],
        image: Optional[Image.Image],
        text: Optional[str],
    ) -> Dict[str, Any]:
        fallback_modality = "image_text" if (image is not None and text) else ("image_only" if image is not None else "text_only")
        result = dict(raw)

        if "is_jewellery" in result and "is_valid_jewellery" not in result:
            result["is_valid_jewellery"] = bool(result["is_jewellery"])
        result["is_valid_jewellery"] = bool(result.get("is_valid_jewellery", True))
        result["attributes"] = sanitize_attributes(result.get("attributes"))

        raw_rewritten = result.get("rewritten_query") or (text.strip() if text else "jewellery")
        result["rewritten_query"] = sanitize_output_text(raw_rewritten, MAX_REWRITTEN_QUERY_LEN) or "jewellery"
        result["reasoning"] = sanitize_output_text(result.get("reasoning", ""), MAX_REASONING_LEN)

        try:
            conf = float(result.get("confidence", 0.7))
            if math.isnan(conf) or math.isinf(conf):
                conf = 0.7
        except (TypeError, ValueError):
            conf = 0.7
        result["confidence"] = round(max(0.0, min(1.0, conf)), 3)

        image_kind = str(result.get("image_kind", "")).strip().lower()
        if image_kind not in VALID_IMAGE_KINDS:
            if image is not None and result.get("input_type") == "text_only":
                image_kind = "text_only"
            else:
                image_kind = self._default_image_kind(image, result.get("reasoning", ""), result["attributes"])
        result["image_kind"] = image_kind

        input_type = result.get("input_type")
        if image is None:
            result["input_type"] = "text_only"
            result["image_kind"] = "text_only"
        elif image_kind == "text_only":
            result["input_type"] = "text_only"
        elif input_type not in {"image_only", "image_text", "text_only"}:
            result["input_type"] = fallback_modality

        return result

    def _fallback_response(
        self,
        image: Optional[Image.Image],
        text: Optional[str],
        failed: bool = False,
    ) -> Dict[str, Any]:
        fallback_modality = "image_text" if (image is not None and text) else ("image_only" if image is not None else "text_only")
        return {
            "gemini_failed": failed,
            "gemini_bypassed": not failed,
            "is_valid_jewellery": True,
            "input_type": fallback_modality,
            "image_kind": "photo" if image is not None else "text_only",
            "rewritten_query": text.strip() if (text and text.strip()) else "jewellery",
            "confidence": 0.5,
            "reasoning": "",
            "attributes": {},
        }

    def analyze(
        self,
        image: Optional[Image.Image] = None,
        text: Optional[str] = None,
        image_bytes: Optional[bytes] = None,
    ) -> Dict[str, Any]:
        """Analyzes text/image input with the reused Gemini model and TTL cache."""
        if self.model is None:
            return self._fallback_response(image, text, failed=False)

        cache_key = compute_cache_key(text=text, image=image, image_bytes=image_bytes)
        cached = self._cache_get(cache_key)
        if cached is not None:
            logger.debug("Gemini intent cache hit (key=%s...)", cache_key[:10])
            return dict(cached)

        contents = []
        if text:
            contents.append(wrap_untrusted_user_text(text))
        if image is not None:
            contents.append(image)
        if not contents:
            contents.append("Analyze input jewellery and output intent JSON.")

        try:
            response = self.model.generate_content(
                contents,
                generation_config={
                    "response_mime_type": "application/json",
                    "temperature": 0.2,
                },
                request_options={"timeout": self.timeout},
            )
            response_text = (response.text or "").strip()
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            elif response_text.startswith("```"):
                response_text = response_text[3:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            response_text = response_text.strip()

            parsed = json.loads(response_text)
            result = self._normalize_result(parsed, image=image, text=text)
            self._cache_set(cache_key, result)
            return dict(result)
        except Exception as exc:
            logger.warning("Gemini gateway call failed on %s (fail-open): %s", self.model_name, exc)
            return self._fallback_response(image, text, failed=True)
