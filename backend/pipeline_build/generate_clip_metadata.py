"""
===================================================================================
DEPRECATED STANDALONE METADATA GENERATOR (backend/pipeline_build/generate_clip_metadata.py)
===================================================================================
Description:
  Delegates directly to the unified single-pass builder (build_faiss_index.py),
  which uses multi-prompt ensembling, letterboxing, ground-truth folder labels,
  duplicate skipping, and SigLIP-compatible scoring in one pass.

Usage:
  python backend/pipeline_build/build_faiss_index.py
===================================================================================
"""

import logging
import os
import sys

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.append(CURRENT_DIR)

from build_faiss_index import build_faiss_index_and_metadata

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")


def generate_metadata() -> None:
    logger.warning(
        "generate_clip_metadata.py is deprecated; delegating to unified single-pass build_faiss_index.py."
    )
    build_faiss_index_and_metadata()


if __name__ == "__main__":
    generate_metadata()
