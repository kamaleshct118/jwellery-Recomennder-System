"""
===================================================================================
CORE MULTIMODAL SEARCH ENGINE ORCHESTRATOR (backend/search_engine.py)
===================================================================================
Description:
  Thin orchestrator coordinating:
    - gateway.GeminiGateway  : Intent & security normalization + image_kind detection
    - encoder.QueryEncoder   : CLIP text/image encoding with letterboxing
    - retriever.CatalogRetriever : Pre-filtered FAISS retrieval & filter options
    - reranker               : Honest multi-factor scoring & deterministic hydration
===================================================================================
"""

import logging
import math
from typing import Any, Dict, Optional, Tuple

from PIL import Image

from config import Config
from encoder import QueryEncoder
from gateway import GeminiGateway
from reranker import hydrate_item, rerank_candidates
from retriever import CatalogRetriever

logger = logging.getLogger(__name__)

try:
    import numpy as np
except ImportError:
    np = None

GREETINGS = {
    "hi",
    "hello",
    "hey",
    "greetings",
    "good morning",
    "good evening",
    "who are you",
    "who r u",
    "what can you do",
    "what can u do",
    "what is this",
    "help",
}

CORE_CATEGORIES = {
    "ring",
    "necklace",
    "earring",
    "bracelet",
    "pendant",
    "bangle",
    "choker",
    "mangalsutra",
    "anklet",
}

EMOJI_MAP = {
    "💍": "ring",
    "💎": "diamond",
    "📿": "necklace",
    "👑": "bridal jewellery",
    "✨": "shiny gold",
    "🌸": "floral motif",
    "🌺": "floral motif",
}

JEWELLERY_TERMS = CORE_CATEGORIES | {
    "brooch",
    "cufflinks",
    "gold",
    "diamond",
    "silver",
    "jewellery",
    "jewelry",
    "gemstone",
    "ruby",
    "emerald",
    "sapphire",
    "pearl",
    "chain",
    "payal",
    "kangan",
    "platinum",
    "floral",
    "bridal",
}


def compute_fusion_weights(
    has_image: bool,
    has_text: bool,
    image_kind: str,
    is_generic_fallback_text: bool = False,
) -> Tuple[float, float]:
    """
    Determines multimodal fusion weights (w_text, w_img) based on image_kind:
      - text_only (or no image): (1.0, 0.0) -> image encoding skipped
      - sketch: (0.95, 0.05) -> avoids white-paper doodle noise
      - photo with no text & generic fallback ("jewellery"): (0.0, 1.0) -> no text dilution
      - photo: (0.25, 0.75) for photo-only, (0.55, 0.45) for photo+text
    """
    if not has_image or image_kind == "text_only":
        return 1.0, 0.0
    if image_kind == "sketch":
        return 0.95, 0.05
    # Real photograph
    if not has_text:
        if is_generic_fallback_text:
            return 0.0, 1.0
        return 0.25, 0.75
    return 0.55, 0.45


def check_embedding_dimension_match(encoder: QueryEncoder, retriever: CatalogRetriever) -> bool:
    """
    Startup guard ensuring the loaded encoder output dimension matches the FAISS index.
    Prevents silent startup followed by crash on first search when swapping 512-D <-> 768-D models.
    """
    enc_dim = getattr(encoder, "embedding_dim", None)
    idx = getattr(retriever, "faiss_index", None)
    idx_dim = getattr(idx, "d", None) if idx is not None else None
    if enc_dim is not None and idx_dim is not None and int(enc_dim) != int(idx_dim):
        logger.error(
            "Embedding dimension mismatch! Encoder outputs %d-D but FAISS index expects %d-D. "
            "Rebuild the index with: python backend/pipeline_build/build_faiss_index.py",
            int(enc_dim),
            int(idx_dim),
        )
        return False
    return True


def _blend_embeddings(text_emb, img_emb, w_text: float, w_img: float):
    if w_text <= 0.0 or text_emb is None:
        return img_emb
    if w_img <= 0.0 or img_emb is None:
        return text_emb
    if np is not None:
        t_arr = np.asarray(text_emb, dtype="float32")
        i_arr = np.asarray(img_emb, dtype="float32")
        fused = (w_text * t_arr) + (w_img * i_arr)
        norm = float(np.linalg.norm(fused))
        return fused / norm if norm > 0 else fused
    fused = [(w_text * float(a)) + (w_img * float(b)) for a, b in zip(text_emb, img_emb)]
    norm = math.sqrt(sum(v * v for v in fused))
    return [v / norm for v in fused] if norm > 0 else fused


def _active_filter_value(value: Optional[str]) -> str:
    return value.strip() if (value and value.strip()) else "All"


class SearchEngine:
    """Singleton orchestrator composing gateway, encoder, retriever, and reranker."""

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(SearchEngine, cls).__new__(cls)
            cls._instance.initialized = False
            cls._instance.retriever = CatalogRetriever()
            cls._instance.encoder = QueryEncoder()
            cls._instance.gateway = GeminiGateway()
        return cls._instance

    def initialize(self) -> None:
        """Loads FAISS index, metadata store, CLIP encoder, and Gemini gateway once on startup."""
        if self.initialized:
            return

        logger.info("Initializing Aurum Search Engine pipeline...")
        self.retriever.load()
        self.encoder.load()
        self.gateway.initialize()
        self._dim_compatible = check_embedding_dimension_match(self.encoder, self.retriever)
        self.initialized = True
        logger.info(
            "Search Engine ready (index=%s, encoder=%s, dim_ok=%s, gemini=%s, items=%d).",
            self.retriever.ready,
            self.encoder.ready,
            self._dim_compatible,
            self.gateway.ready,
            self.retriever.total_items,
        )

    def get_status(self) -> Dict[str, Any]:
        encoder_ready = self.encoder.ready
        index_ready = self.retriever.ready
        gemini_ready = self.gateway.ready
        dim_ok = getattr(self, "_dim_compatible", True)
        ready = encoder_ready and index_ready and dim_ok
        return {
            "status": "ok" if ready else "degraded",
            "ready": ready,
            "encoder_ready": encoder_ready,
            "index_ready": index_ready,
            "gemini_ready": gemini_ready,
            "total_items": self.retriever.total_items,
        }

    def get_filter_options(self) -> Dict[str, Any]:
        return self.retriever.get_filter_options()

    def _apply_fallback_domain_check(
        self,
        analysis: Dict[str, Any],
        query_text: Optional[str],
        has_image: bool,
        category: str,
    ) -> Dict[str, Any]:
        translated = query_text or ""
        for emoji, word in EMOJI_MAP.items():
            if emoji in translated:
                translated = translated.replace(emoji, f" {word} ")
        translated = translated.strip()

        words = set(translated.lower().split()) if translated else set()
        has_domain_overlap = bool(words & JEWELLERY_TERMS) or has_image

        updated = dict(analysis)
        updated["is_valid_jewellery"] = has_domain_overlap
        updated["input_type"] = "text_only" if not has_image else ("image_text" if query_text else "image_only")
        updated["image_kind"] = "photo" if has_image else "text_only"
        updated["rewritten_query"] = (
            translated if (translated and has_domain_overlap) else (category if category != "All" else "jewellery")
        )
        updated["attributes"] = {}
        updated["reasoning"] = (
            f"I am an AI assistant specializing exclusively in fine luxury jewellery. "
            f"'{query_text}' is not related to jewellery."
            if not has_domain_overlap
            else "Local search fallback active."
        )
        return updated

    def search(
        self,
        text_input: Optional[str] = None,
        image_input: Optional[Image.Image] = None,
        image_bytes: Optional[bytes] = None,
        top_k: int = 10,
        category: str = "All",
        metal: str = "All",
        stone: str = "All",
        occasion: str = "All",
    ) -> Dict[str, Any]:
        """Runs the multimodal search pipeline with pre-filtering and honest scoring."""
        query_text = text_input.strip() if text_input else None
        has_image = image_input is not None
        has_text = bool(query_text)

        category = _active_filter_value(category)
        metal = _active_filter_value(metal)
        stone = _active_filter_value(stone)
        occasion = _active_filter_value(occasion)
        top_k = max(1, min(int(top_k or Config.DEFAULT_TOP_K), Config.MAX_TOP_K))

        if not query_text and not has_image:
            query_text = category if category != "All" else "jewellery"

        applied_filters = {
            "category": category,
            "metal": metal,
            "stone": stone,
            "occasion": occasion,
        }

        logger.info(
            "Search request: query=%r has_image=%s top_k=%d filters=%s",
            query_text,
            has_image,
            top_k,
            applied_filters,
        )

        if not self.retriever.ready or not self.encoder.ready:
            return {
                "error": "Search engine is not ready. Verify the FAISS index and embedding model are loaded.",
                "status_code": 503,
                "items": [],
                "intent_info": None,
                "applied_filters": applied_filters,
                "total_candidates": 0,
            }

        if not getattr(self, "_dim_compatible", True):
            return {
                "error": (
                    "Embedding model dimension does not match the FAISS index on disk. "
                    "Rebuild the index with: python backend/pipeline_build/build_faiss_index.py"
                ),
                "status_code": 503,
                "items": [],
                "intent_info": None,
                "applied_filters": applied_filters,
                "total_candidates": 0,
            }

        # Fast-path 1: Greeting
        if not has_image and query_text and query_text.lower() in GREETINGS:
            showcase = self.get_random_items(limit=top_k, category="All")
            return {
                "text": (
                    "Hello! Welcome to the Aurum Jewellery Recommender System. "
                    "I am your AI assistant for discovering luxury rings, necklaces, earrings, "
                    "bracelets, and fine jewellery. How can I help you find the perfect piece today?"
                ),
                "items": showcase["items"],
                "intent_info": {
                    "is_valid_jewellery": True,
                    "input_type": "text_only",
                    "image_kind": "text_only",
                    "rewritten_query": "jewellery",
                },
                "applied_filters": applied_filters,
                "total_candidates": showcase.get("total_candidates", len(showcase["items"])),
            }

        # Fast-path 2: Direct category pill query (skip LLM gateway latency)
        if not has_image and query_text and query_text.lower() in CORE_CATEGORIES:
            analysis = {
                "is_valid_jewellery": True,
                "input_type": "text_only",
                "image_kind": "text_only",
                "rewritten_query": query_text.lower(),
                "confidence": 1.0,
                "reasoning": f"Showing top matches for {query_text.lower()}s.",
                "attributes": {"jewellery_type": query_text.lower()},
            }
        else:
            analysis = self.gateway.analyze(
                image=image_input,
                text=query_text,
                image_bytes=image_bytes,
            )

        if analysis.get("gemini_failed"):
            analysis = self._apply_fallback_domain_check(
                analysis=analysis,
                query_text=query_text,
                has_image=has_image,
                category=category,
            )

        # Security / domain gate
        if not analysis.get("is_valid_jewellery", True):
            logger.info("Query rejected by gateway as non-jewellery: %r", query_text)
            random_results = self.get_random_items(
                limit=top_k,
                category=category,
                metal=metal,
                stone=stone,
                occasion=occasion,
            )
            rejection_text = (
                analysis.get("reasoning")
                or f"I am an AI assistant specializing exclusively in fine luxury jewellery. '{query_text}' is not related to jewellery."
            )
            return {
                "text": rejection_text,
                "items": random_results["items"],
                "intent_info": analysis,
                "applied_filters": applied_filters,
                "total_candidates": random_results.get("total_candidates", 0),
                "reasoning": rejection_text,
            }

        final_query = (analysis.get("rewritten_query") or query_text or "jewellery").strip()
        if category != "All" and category.lower() not in final_query.lower():
            final_query = f"{final_query} {category}"

        # Smart category lock when user left dropdown on 'All'
        effective_category = category
        extracted_attrs = analysis.get("attributes") or {}
        if effective_category == "All" and isinstance(extracted_attrs, dict):
            extracted_type = extracted_attrs.get("jewellery_type")
            if isinstance(extracted_type, str) and extracted_type.strip().lower() in CORE_CATEGORIES:
                effective_category = extracted_type.strip().lower()

        # Respect explicit image_kind from gateway
        image_kind = str(analysis.get("image_kind") or ("photo" if has_image else "text_only")).lower()
        if image_kind not in {"photo", "sketch", "text_only"}:
            image_kind = "photo" if has_image else "text_only"

        is_generic_fallback = (
            not has_text
            and final_query.lower() in {"jewellery", "jewelry", "all"}
        )
        w_text, w_img = compute_fusion_weights(
            has_image=has_image,
            has_text=has_text,
            image_kind=image_kind,
            is_generic_fallback_text=is_generic_fallback,
        )

        # Encode only the active modalities (skip text on pure image fallback; skip image on text_only)
        text_emb = self.encoder.encode_text(final_query) if w_text > 0.0 else None
        img_emb = self.encoder.encode_image(image_input) if (has_image and w_img > 0.0) else None
        if img_emb is None and text_emb is None:
            text_emb = self.encoder.encode_text(final_query)
            w_text, w_img = 1.0, 0.0
        elif img_emb is None:
            w_text, w_img = 1.0, 0.0
        elif text_emb is None:
            w_text, w_img = 0.0, 1.0

        final_emb = _blend_embeddings(text_emb, img_emb, w_text=w_text, w_img=w_img)

        logger.info(
            "Encoded query: image_kind=%s weights=(text=%.2f, img=%.2f) effective_category=%s",
            image_kind,
            w_text,
            w_img,
            effective_category,
        )

        # Pre-filtered retrieval (fetch wider pool for MMR diversity)
        retrieval_limit = min(max(top_k * 2, top_k), Config.MAX_TOP_K * 2)
        candidates, total_candidates = self.retriever.retrieve(
            query_emb=final_emb,
            top_k=retrieval_limit,
            category=effective_category,
            metal=metal,
            stone=stone,
            occasion=occasion,
        )

        # Graceful filter relaxation (occasion -> stone -> metal, keeping category locked)
        relaxed_filters = []
        eff_metal, eff_stone, eff_occasion = metal, stone, occasion
        if not candidates:
            relax_plan = [
                ("occasion", eff_occasion),
                ("stone", eff_stone),
                ("metal", eff_metal),
            ]
            for field_name, current_val in relax_plan:
                if current_val == "All":
                    continue
                if field_name == "occasion":
                    eff_occasion = "All"
                elif field_name == "stone":
                    eff_stone = "All"
                elif field_name == "metal":
                    eff_metal = "All"
                relaxed_filters.append(field_name)
                candidates, total_candidates = self.retriever.retrieve(
                    query_emb=final_emb,
                    top_k=retrieval_limit,
                    category=effective_category,
                    metal=eff_metal,
                    stone=eff_stone,
                    occasion=eff_occasion,
                )
                if candidates:
                    logger.info("Gracefully relaxed filters %s -> found %d candidates.", relaxed_filters, total_candidates)
                    break

        if not candidates:
            if any(val != "All" for val in (category, metal, stone, occasion)):
                return {
                    "text": "No exact matches found for the selected filters. Try broadening one or more filters.",
                    "items": [],
                    "intent_info": analysis,
                    "applied_filters": applied_filters,
                    "total_candidates": 0,
                }
            random_results = self.get_random_items(limit=top_k, category="All")
            return {
                "text": "No exact matches found. Exploring curated pieces instead.",
                "items": random_results["items"],
                "intent_info": analysis,
                "applied_filters": applied_filters,
                "total_candidates": random_results.get("total_candidates", 0),
            }

        # Honest multi-factor reranking with soft intent boosts, synonym groups & MMR diversity
        items = rerank_candidates(
            candidates=candidates,
            query_emb=final_emb,
            query_text=final_query,
            gateway_confidence=float(analysis.get("confidence", 0.8)),
            query_attributes=extracted_attrs if isinstance(extracted_attrs, dict) else None,
            top_k=top_k,
            enable_mmr=True,
        )

        raw_reasoning = (analysis.get("reasoning") or "").strip()
        lower_r = raw_reasoning.lower()
        is_robotic = (
            lower_r.startswith("the user")
            or lower_r.startswith("user is ")
            or "valid fine jewellery" in lower_r
            or "valid jewellery search" in lower_r
            or "clean search query" in lower_r
            or "refined it to" in lower_r
        )

        if relaxed_filters:
            relaxed_str = ", ".join(relaxed_filters)
            response_text = (
                f"I broadened the {relaxed_str} filter slightly so you can see "
                f"{len(items)} closest pieces from our collection."
            )
        elif analysis.get("gemini_failed") or analysis.get("gemini_bypassed") or not raw_reasoning or is_robotic:
            label = query_text or final_query
            response_text = (
                f"Here are {len(items)} pieces curated around '{label}' for you. "
                "Tap any piece for details or refine by metal, stone, and occasion."
            )
        else:
            response_text = raw_reasoning

        return {
            "text": response_text,
            "items": items,
            "intent_info": analysis,
            "applied_filters": {
                **applied_filters,
                "effective_category": effective_category,
                **({"relaxed": ",".join(relaxed_filters)} if relaxed_filters else {}),
            },
            "total_candidates": total_candidates,
        }

    def get_random_items(
        self,
        limit: int = 50,
        category: str = "All",
        metal: str = "All",
        stone: str = "All",
        occasion: str = "All",
    ) -> Dict[str, Any]:
        """Returns random catalog items matching the requested filters."""
        records, total_candidates = self.retriever.sample_records(
            limit=limit,
            category=category,
            metal=metal,
            stone=stone,
            occasion=occasion,
        )
        items = [hydrate_item(record=rec, confidence=1.0, score_label="Featured") for rec in records]
        return {"items": items, "total_candidates": total_candidates}


# Singleton SearchEngine instance
search_engine = SearchEngine()
