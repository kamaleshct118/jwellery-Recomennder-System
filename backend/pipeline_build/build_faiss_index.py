"""
===================================================================================
OFFLINE PIPELINE BUILDER: SINGLE-PASS MULTIMODAL VECTOR & METADATA GENERATOR
===================================================================================
Description:
  Uses the unified QueryEncoder (default: Marqo/marqo-fashionSigLIP 768-D via
  open_clip; fallback: CLIP 512-D via transformers) to build the FAISS IndexFlatIP
  and clean, pruned metadata.json in a single vision forward pass per image.

  Key guarantees:
    - Multi-prompt ensembling: averages 3-4 product/studio prompts per label.
    - SigLIP-aware scoring: uses (logit_scale * dot + logit_bias) sigmoid when
      available, or CLIP softmax otherwise.
    - Ground-truth folder name overrides zero-shot jewellery_type.
    - Exact duplicate image skipping (SHA-256) with summary report.
    - Stores only compact primary + top-2 secondary + high-confidence keywords.
    - Normalizes all relative IDs to POSIX '/' separators across OSes.
    - Skips writing redundant image_embeddings.npy (IndexFlatIP stores exact vectors).

Outputs:
  - data/faiss_index/jewellery_faiss.index (FAISS IndexFlatIP)
  - data/faiss_index/metadata.json         (Pruned unified metadata array)

Usage:
  python backend/pipeline_build/build_faiss_index.py
===================================================================================
"""

import hashlib
import json
import logging
import os
import sys
from typing import Dict, List, Optional, Tuple

import faiss
import numpy as np
from PIL import Image
from tqdm import tqdm

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_ROOT = os.path.dirname(CURRENT_DIR)
if CURRENT_DIR not in sys.path:
    sys.path.append(CURRENT_DIR)
if BACKEND_ROOT not in sys.path:
    sys.path.append(BACKEND_ROOT)

from config import Config
from encoder import QueryEncoder
from prompt_map import PROMPT_ENSEMBLE_MAP

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

SECONDARY_KEEP_COUNT = 2
KEYWORD_MIN_CONFIDENCE = 0.25


def to_posix_rel_path(img_path: str, root_dir: str) -> str:
    return os.path.relpath(img_path, root_dir).replace("\\", "/")


def extract_ground_truth_type(posix_rel_path: str) -> str:
    parts = [p.strip().lower() for p in posix_rel_path.split("/") if p.strip()]
    if len(parts) >= 2:
        folder = parts[-2]
        if folder.endswith("s") and len(folder) > 1:
            folder = folder[:-1]
        return folder
    return ""


def _file_sha256(path: str) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _precompute_prompt_prototypes(
    encoder: QueryEncoder,
) -> Dict[str, Tuple[List[str], np.ndarray]]:
    """
    Encodes every prompt list in PROMPT_ENSEMBLE_MAP and averages + L2-normalizes
    them into one prototype vector per label (multi-prompt ensembling).
    """
    text_bank: Dict[str, Tuple[List[str], np.ndarray]] = {}
    for cat_name, label_prompts in PROMPT_ENSEMBLE_MAP.items():
        keys: List[str] = []
        prototypes: List[np.ndarray] = []
        for label, prompts in label_prompts.items():
            embs = encoder.encode_text_batch(prompts)  # [P, D], L2-normalized
            mean_vec = embs.mean(axis=0).astype("float32")
            norm = float(np.linalg.norm(mean_vec))
            if norm > 0:
                mean_vec = mean_vec / norm
            keys.append(label)
            prototypes.append(mean_vec)
        text_bank[cat_name] = (keys, np.vstack(prototypes).astype("float32"))
    return text_bank


def _score_probabilities(
    sims: np.ndarray,
    logit_scale: float,
    logit_bias: Optional[float],
) -> np.ndarray:
    """
    Computes label probabilities:
      - SigLIP (logit_bias present): sigmoid(sims * logit_scale + logit_bias)
      - CLIP (no logit_bias): softmax(sims * logit_scale)
    """
    logits = sims * logit_scale
    if logit_bias is not None:
        logits = np.clip(logits + logit_bias, -50.0, 50.0)
        return 1.0 / (1.0 + np.exp(-logits))
    shifted = logits - float(np.max(logits))
    exps = np.exp(shifted)
    return exps / float(np.sum(exps))


def _classify_from_embedding(
    image_feature: np.ndarray,
    text_bank: Dict[str, Tuple[List[str], np.ndarray]],
    logit_scale: float,
    logit_bias: Optional[float],
    ground_truth_type: str,
) -> Tuple[Dict[str, Dict], List[str]]:
    attributes: Dict[str, Dict] = {}
    keywords: List[str] = []

    for cat_name, (keys, proto_matrix) in text_bank.items():
        sims = proto_matrix @ image_feature  # [num_labels]
        probs = _score_probabilities(sims, logit_scale=logit_scale, logit_bias=logit_bias)
        ranked = sorted(zip(keys, probs.tolist()), key=lambda x: x[1], reverse=True)

        primary_label, primary_prob = ranked[0]
        if cat_name == "jewellery_type" and ground_truth_type:
            primary_label = ground_truth_type
            prob_lookup = dict(ranked)
            primary_prob = prob_lookup.get(ground_truth_type, 1.0)
            secondary = [k for k, _ in ranked if k != ground_truth_type][:SECONDARY_KEEP_COUNT]
            source = "folder_ground_truth"
        else:
            secondary = [k for k, _ in ranked[1 : 1 + SECONDARY_KEEP_COUNT]]
            source = "siglip_zero_shot" if logit_bias is not None else "clip_zero_shot"

        attributes[cat_name] = {
            "primary": primary_label,
            "confidence": float(round(primary_prob, 3)),
            "secondary": secondary,
            "source": source,
        }

        # Collect strong descriptive keywords for exact matching in reranker.py
        if cat_name != "jewellery_type":
            for label, prob in ranked:
                if prob >= KEYWORD_MIN_CONFIDENCE and label not in keywords:
                    keywords.append(label)
        elif primary_label not in keywords:
            keywords.append(primary_label)

    return attributes, keywords


def build_faiss_index_and_metadata() -> None:
    model_name = getattr(Config, "EMBEDDING_MODEL", Config.CLIP_MODEL)
    logger.info("Starting single-pass ingestion build with model '%s'...", model_name)

    if not os.path.exists(Config.DATASET_DIR):
        logger.error("Dataset directory not found at %s", Config.DATASET_DIR)
        return

    os.makedirs(Config.SAVE_DIR, exist_ok=True)
    encoder = QueryEncoder()
    encoder.load(model_name=model_name)

    logit_scale = encoder.logit_scale
    logit_bias = encoder.logit_bias
    logger.info(
        "Encoder ready (backend=%s, is_siglip=%s, logit_scale=%.2f, logit_bias=%s)",
        encoder.backend,
        encoder.is_siglip,
        logit_scale,
        logit_bias,
    )

    text_bank = _precompute_prompt_prototypes(encoder)

    valid_extensions = {".jpg", ".jpeg", ".png", ".webp"}
    image_paths: List[str] = []
    for root, _, files in os.walk(Config.DATASET_DIR):
        for file in sorted(files):
            if os.path.splitext(file)[1].lower() in valid_extensions:
                image_paths.append(os.path.join(root, file))

    logger.info("Found %d image files to scan.", len(image_paths))
    if not image_paths:
        logger.error("No images found. Aborting build.")
        return

    embeddings: List[np.ndarray] = []
    unified_metadata: List[Dict] = []
    seen_hashes = set()
    duplicate_count = 0
    error_count = 0

    for img_path in tqdm(image_paths, desc="Indexing Jewellery"):
        try:
            file_hash = _file_sha256(img_path)
            if file_hash in seen_hashes:
                duplicate_count += 1
                continue
            seen_hashes.add(file_hash)

            with Image.open(img_path) as raw_img:
                image = raw_img.convert("RGB")

            image_feature = encoder.encode_image(image).astype("float32")
            rel_path = to_posix_rel_path(img_path, Config.ROOT_DIR)
            gt_type = extract_ground_truth_type(rel_path)

            attributes, keywords = _classify_from_embedding(
                image_feature=image_feature,
                text_bank=text_bank,
                logit_scale=logit_scale,
                logit_bias=logit_bias,
                ground_truth_type=gt_type,
            )

            embeddings.append(image_feature)
            unified_metadata.append({
                "id": rel_path,
                "attributes": attributes,
                "keywords": keywords,
                "embedding_model": model_name,
            })
        except Exception as exc:
            error_count += 1
            logger.warning("Failed to process image %s: %s", img_path, exc)

    if not embeddings:
        logger.error("No embeddings generated. Aborting build.")
        return

    embeddings_np = np.array(embeddings, dtype="float32")
    emb_dim = int(embeddings_np.shape[1])
    faiss_index = faiss.IndexFlatIP(emb_dim)
    faiss_index.add(embeddings_np)

    index_file_path = os.path.join(Config.SAVE_DIR, "jewellery_faiss.index")
    metadata_file_path = os.path.join(Config.SAVE_DIR, "metadata.json")

    faiss.write_index(faiss_index, index_file_path)
    with open(metadata_file_path, "w", encoding="utf-8") as f:
        json.dump(unified_metadata, f, indent=2)

    logger.info(
        "Build complete: %d vectors (%d-D) indexed | duplicates skipped: %d | errors: %d | saved to %s",
        faiss_index.ntotal,
        emb_dim,
        duplicate_count,
        error_count,
        Config.SAVE_DIR,
    )


if __name__ == "__main__":
    build_faiss_index_and_metadata()
