"""
===================================================================================
FAISS CATALOG RETRIEVER WITH PRE-FILTERING (backend/retriever.py)
===================================================================================
Description:
  Loads the FAISS index and unified metadata store, normalizes all IDs to POSIX "/",
  avoids duplicating image_embeddings.npy in RAM when using IndexFlatIP, applies
  attribute pre-filtering BEFORE scoring dot products, and exposes real catalog
  filter options with accurate item counts.
===================================================================================
"""

import json
import logging
import os
import random
from collections import Counter
from typing import Any, Dict, List, Optional, Tuple

from config import Config

logger = logging.getLogger(__name__)

try:
    import numpy as np
except ImportError:
    np = None

try:
    import faiss
except ImportError:
    faiss = None


def normalize_posix_path(path: str) -> str:
    """Converts Windows/mixed path separators into normalized POSIX '/' paths."""
    return (path or "").replace("\\", "/").strip()


def _normalize_filter_token(value: Optional[str]) -> str:
    if not value:
        return ""
    return value.strip().lower().replace("-", "_").replace(" ", "_")


def _singularize(token: str) -> str:
    if token.endswith("s") and len(token) > 1:
        return token[:-1]
    return token


def _display_label(value: str) -> str:
    return value.replace("_", " ").strip().title()


def _extract_primary(attributes: Dict[str, Any], field: str) -> str:
    data = attributes.get(field)
    if isinstance(data, dict):
        return _normalize_filter_token(str(data.get("primary", "")))
    if isinstance(data, str):
        return _normalize_filter_token(data)
    return ""


def _extract_folder_category(posix_id: str) -> str:
    parts = [p.lower() for p in posix_id.split("/") if p]
    if len(parts) >= 2:
        return _singularize(_normalize_filter_token(parts[-2]))
    return ""


def _is_active_filter(value: Optional[str]) -> bool:
    return bool(value and value.strip() and value.strip().lower() != "all")


class CatalogRetriever:
    """Manages FAISS index, normalized metadata store, pre-filtering, and exact dot-product retrieval."""

    def __init__(self, save_dir: Optional[str] = None, metadata_path: Optional[str] = None):
        self.save_dir = save_dir or Config.SAVE_DIR
        self.metadata_path = metadata_path or Config.METADATA_PATH
        self.faiss_index = None
        self.metadata_store: List[Dict[str, Any]] = []
        self.is_flat_index = False
        self.original_embeddings = None

    @property
    def ready(self) -> bool:
        return self.faiss_index is not None and len(self.metadata_store) > 0

    @property
    def total_items(self) -> int:
        return len(self.metadata_store)

    def _normalize_metadata_records(self, records: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        normalized: List[Dict[str, Any]] = []
        for record in records:
            item = dict(record)
            item["id"] = normalize_posix_path(str(item.get("id", "")))
            if "attributes" not in item or not isinstance(item["attributes"], dict):
                item["attributes"] = {}
            normalized.append(item)
        return normalized

    def load(self) -> None:
        """Loads FAISS index and metadata.json into RAM, skipping redundant embeddings for IndexFlatIP."""
        if faiss is None or np is None:
            raise RuntimeError("Retriever dependencies (faiss, numpy) are not installed.")

        if not os.path.exists(self.save_dir) and os.path.exists("data/faiss_index"):
            self.save_dir = "data/faiss_index"

        index_path = os.path.join(self.save_dir, "jewellery_faiss.index")
        legacy_index_path = os.path.join(self.save_dir, "faiss_index.bin")
        if os.path.exists(index_path):
            self.faiss_index = faiss.read_index(index_path)
        elif os.path.exists(legacy_index_path):
            self.faiss_index = faiss.read_index(legacy_index_path)
        else:
            raise FileNotFoundError(f"FAISS index not found in {self.save_dir}")

        meta_path = os.path.join(self.save_dir, "metadata.json")
        if os.path.exists(meta_path):
            with open(meta_path, "r", encoding="utf-8") as f:
                raw_records = json.load(f)
            self.metadata_store = self._normalize_metadata_records(raw_records)
        else:
            image_ids_path = os.path.join(self.save_dir, "image_ids.json")
            with open(image_ids_path, "r", encoding="utf-8") as f:
                image_ids = json.load(f)
            raw_store = {}
            if os.path.exists(self.metadata_path):
                with open(self.metadata_path, "r", encoding="utf-8") as f:
                    raw_store = json.load(f)
            self.metadata_store = self._normalize_metadata_records(
                [{"id": img_id, "attributes": raw_store.get(img_id, {})} for img_id in image_ids]
            )

        self.is_flat_index = isinstance(self.faiss_index, faiss.IndexFlatIP)
        if self.is_flat_index:
            # Skip loading image_embeddings.npy: IndexFlatIP stores exact vectors and supports reconstruct().
            self.original_embeddings = None
            logger.info("Loaded IndexFlatIP (%d vectors); skipped redundant image_embeddings.npy load.", self.faiss_index.ntotal)
        else:
            embeddings_path = os.path.join(self.save_dir, "image_embeddings.npy")
            if os.path.exists(embeddings_path):
                self.original_embeddings = np.load(embeddings_path)
                logger.info("Loaded non-flat index (%d vectors) with embeddings matrix.", self.faiss_index.ntotal)
            else:
                self.original_embeddings = None
                logger.warning("Non-flat index loaded without image_embeddings.npy; using FAISS search scores.")

        logger.info("Metadata store loaded: %d normalized records.", len(self.metadata_store))

    def _matches_filters(
        self,
        record: Dict[str, Any],
        category: Optional[str] = "All",
        metal: Optional[str] = "All",
        stone: Optional[str] = "All",
        occasion: Optional[str] = "All",
    ) -> bool:
        attributes = record.get("attributes", {})
        posix_id = normalize_posix_path(record.get("id", ""))

        if _is_active_filter(category):
            target_cat = _singularize(_normalize_filter_token(category))
            primary_type = _singularize(_extract_primary(attributes, "jewellery_type"))
            folder_cat = _extract_folder_category(posix_id)
            if target_cat != primary_type and target_cat != folder_cat:
                return False

        if _is_active_filter(metal):
            target_metal = _normalize_filter_token(metal)
            primary_metal = _extract_primary(attributes, "metal_finish")
            if target_metal != primary_metal:
                return False

        if _is_active_filter(stone):
            target_stone = _normalize_filter_token(stone)
            primary_stone = _extract_primary(attributes, "stone_presence")
            if target_stone != primary_stone:
                return False

        if _is_active_filter(occasion):
            target_occ = _normalize_filter_token(occasion)
            primary_occ = _extract_primary(attributes, "occasion")
            if target_occ != primary_occ:
                return False

        return True

    def get_candidate_indices(
        self,
        category: Optional[str] = "All",
        metal: Optional[str] = "All",
        stone: Optional[str] = "All",
        occasion: Optional[str] = "All",
    ) -> List[int]:
        """Pre-filters catalog indices BEFORE scoring dot products."""
        has_filters = any(
            _is_active_filter(val) for val in (category, metal, stone, occasion)
        )
        if not has_filters:
            return list(range(len(self.metadata_store)))

        return [
            idx
            for idx, record in enumerate(self.metadata_store)
            if self._matches_filters(record, category=category, metal=metal, stone=stone, occasion=occasion)
        ]

    def _get_vector(self, idx: int):
        """Returns the dense embedding vector for a catalog item without duplicating memory."""
        if self.original_embeddings is not None:
            return self.original_embeddings[idx]
        if self.faiss_index is not None and hasattr(self.faiss_index, "reconstruct"):
            return self.faiss_index.reconstruct(int(idx))
        raise RuntimeError("No vector source available for exact similarity scoring.")

    def _get_vectors_batch(self, indices: List[int]):
        """Retrieves vectors for candidate indices as a 2D float32 array or list."""
        if self.original_embeddings is not None:
            if np is not None and isinstance(self.original_embeddings, np.ndarray):
                return self.original_embeddings[indices]
            return [self.original_embeddings[int(i)] for i in indices]
        if self.faiss_index is not None:
            if hasattr(self.faiss_index, "reconstruct_batch"):
                return self.faiss_index.reconstruct_batch(indices)
            return [self.faiss_index.reconstruct(int(i)) for i in indices]
        raise RuntimeError("No vector source available for exact similarity scoring.")

    def retrieve(
        self,
        query_emb,
        top_k: int = 10,
        category: Optional[str] = "All",
        metal: Optional[str] = "All",
        stone: Optional[str] = "All",
        occasion: Optional[str] = "All",
    ) -> Tuple[List[Dict[str, Any]], int]:
        """
        Pre-filters catalog items across category/metal/stone/occasion, then scores
        exact dot products against query_emb so rare categories always return up to top_k.

        Returns:
            (candidates, total_filtered_candidates)
            where each candidate dict has: index, record, embedding, similarity.
        """
        if not self.ready:
            return [], 0

        candidate_indices = self.get_candidate_indices(
            category=category,
            metal=metal,
            stone=stone,
            occasion=occasion,
        )
        total_candidates = len(candidate_indices)
        if total_candidates == 0:
            return [], 0

        has_filters = any(_is_active_filter(val) for val in (category, metal, stone, occasion))

        if not has_filters and self.faiss_index is not None:
            search_k = min(max(Config.RERANK_K, top_k * 2), total_candidates)
            if np is not None:
                q_arr = np.array([query_emb], dtype="float32")
            else:
                q_arr = [query_emb]
            scores, indices = self.faiss_index.search(q_arr, search_k)
            scored_pairs: List[Tuple[int, float, Any]] = []
            for score, idx in zip(scores[0], indices[0]):
                idx_int = int(idx)
                if 0 <= idx_int < len(self.metadata_store):
                    emb = self._get_vector(idx_int)
                    scored_pairs.append((idx_int, float(score), emb))
            scored_pairs.sort(key=lambda x: x[1], reverse=True)
            selected = scored_pairs[:top_k]
        else:
            candidate_embs = self._get_vectors_batch(candidate_indices)
            if np is not None:
                embs_arr = np.asarray(candidate_embs, dtype="float32")
                q_vec = np.asarray(query_emb, dtype="float32")
                dots = embs_arr @ q_vec
                order = np.argsort(dots)[::-1][:top_k]
                selected = [
                    (candidate_indices[int(pos)], float(dots[int(pos)]), embs_arr[int(pos)])
                    for pos in order
                ]
            else:
                scored_pairs = []
                for idx_val, emb in zip(candidate_indices, candidate_embs):
                    dot = sum(float(a) * float(b) for a, b in zip(emb, query_emb))
                    scored_pairs.append((idx_val, dot, emb))
                scored_pairs.sort(key=lambda x: x[1], reverse=True)
                selected = scored_pairs[:top_k]

        results = [
            {
                "index": idx_val,
                "record": self.metadata_store[idx_val],
                "embedding": emb,
                "similarity": sim,
            }
            for idx_val, sim, emb in selected
        ]
        return results, total_candidates

    def sample_records(
        self,
        limit: int = 50,
        category: Optional[str] = "All",
        metal: Optional[str] = "All",
        stone: Optional[str] = "All",
        occasion: Optional[str] = "All",
    ) -> Tuple[List[Dict[str, Any]], int]:
        """Returns a random sample of catalog records matching the requested filters."""
        valid_indices = self.get_candidate_indices(
            category=category,
            metal=metal,
            stone=stone,
            occasion=occasion,
        )
        total = len(valid_indices)
        if not valid_indices:
            return [], 0
        count = min(max(1, limit), total)
        selected_indices = random.sample(valid_indices, count)
        return [self.metadata_store[idx] for idx in selected_indices], total

    def get_filter_options(self) -> Dict[str, Any]:
        """Returns real available filter options and counts computed from the loaded catalog."""
        categories: Counter = Counter()
        metals: Counter = Counter()
        stones: Counter = Counter()
        occasions: Counter = Counter()

        for record in self.metadata_store:
            attributes = record.get("attributes", {})
            posix_id = normalize_posix_path(record.get("id", ""))

            folder_cat = _extract_folder_category(posix_id)
            primary_cat = _singularize(_extract_primary(attributes, "jewellery_type"))
            cat_val = folder_cat or primary_cat
            if cat_val:
                categories[cat_val] += 1

            metal_val = _extract_primary(attributes, "metal_finish")
            if metal_val:
                metals[metal_val] += 1

            stone_val = _extract_primary(attributes, "stone_presence")
            if stone_val:
                stones[stone_val] += 1

            occ_val = _extract_primary(attributes, "occasion")
            if occ_val:
                occasions[occ_val] += 1

        def _format_options(counter: Counter) -> List[Dict[str, Any]]:
            return [
                {"value": key, "label": _display_label(key), "count": count}
                for key, count in counter.most_common()
            ]

        return {
            "categories": _format_options(categories),
            "metals": _format_options(metals),
            "stones": _format_options(stones),
            "occasions": _format_options(occasions),
            "total_items": len(self.metadata_store),
        }
