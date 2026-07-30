"""
===================================================================================
OFFLINE PIPELINE MASTER ORCHESTRATOR
===================================================================================
Description:
  Executes the unified offline pipeline build in a single pass:
    - Extracts 512-dim visual vectors with CLIP
    - Computes zero-shot taxonomy attributes
    - Builds FAISS index & saves unified metadata.json into data/faiss_index/

Usage:
  python backend/pipeline_build/run_all_builds.py
===================================================================================
"""

import sys
import os

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_ROOT = os.path.dirname(CURRENT_DIR)

if CURRENT_DIR not in sys.path:
    sys.path.append(CURRENT_DIR)
if BACKEND_ROOT not in sys.path:
    sys.path.append(BACKEND_ROOT)

import build_faiss_index as unified_builder

def main():
    print("===================================================================")
    print("   AURUM BACKEND: UNIFIED FAISS VECTOR & METADATA PIPELINE BUILD   ")
    print("===================================================================")
    
    unified_builder.build_faiss_index_and_metadata()
    
    print("\n===================================================================")
    print("      UNIFIED BUILD COMPLETE: SYSTEM READY FOR FASTAPI STARTUP    ")
    print("===================================================================")

if __name__ == "__main__":
    main()
