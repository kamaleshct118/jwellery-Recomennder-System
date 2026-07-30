"""
===================================================================================
OFFLINE PIPELINE STEP 1: ZERO-SHOT CLIP METADATA GENERATOR (STANDALONE UTILITY)
===================================================================================
Description:
  Generates structured luxury taxonomy metadata using prompt-engineered natural 
  language sentences aligned with CLIP's OpenAI WebText pre-training corpus.

Outputs:
  - data/tanishq_metadata.json (Dictionary of image_path -> attributes)

Usage:
  python backend/pipeline_build/generate_clip_metadata.py
===================================================================================
"""

import os
import sys
import json
import torch
from PIL import Image
from tqdm import tqdm
from transformers import CLIPProcessor, CLIPModel

# Add backend directory to Python path to import Config
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_ROOT = os.path.dirname(CURRENT_DIR)
if BACKEND_ROOT not in sys.path:
    sys.path.append(BACKEND_ROOT)

from config import Config

# Prompt-Engineered Natural Language Templates aligned with CLIP's WebText Pre-training
CLIP_PROMPT_MAP = {
    "jewellery_type": {
        "ring": "a photo of a jewellery ring worn on a finger",
        "necklace": "a photo of a gold necklace or chain worn around the neck",
        "earring": "a photo of a pair of dangling or stud earrings",
        "bracelet": "a photo of a wrist bracelet or wristband jewellery",
        "pendant": "a photo of a pendant charm hanging from a chain",
        "bangle": "a photo of traditional gold bangles or kangan worn on the wrist",
        "choker": "a photo of a tight choker necklace worn high on the neck",
        "mangalsutra": "a photo of an Indian mangalsutra black beads necklace",
        "anklet": "a photo of an anklet or payal worn around the ankle",
        "brooch": "a photo of a brooch pin ornament attached to clothing",
        "cufflinks": "a photo of luxury metal cufflinks for shirt cuffs"
    },
    "metal_finish": {
        "yellow_gold": "a photo of shiny yellow gold metal jewellery",
        "rose_gold": "a photo of pink rose gold metal jewellery",
        "white_gold": "a photo of silver white gold metal jewellery",
        "platinum": "a photo of pure platinum metal jewellery",
        "two_tone": "a photo of dual tone yellow and white gold combined jewellery",
        "antique_finish": "a photo of dark antique vintage gold jewellery",
        "silver": "a photo of sterling silver metal jewellery"
    },
    "stone_presence": {
        "diamond": "a photo of jewellery studded with clear sparkling diamonds",
        "gemstone": "a photo of jewellery crafted with colorful gemstones",
        "ruby": "a photo of jewellery set with red ruby gemstones",
        "emerald": "a photo of jewellery set with green emerald gemstones",
        "sapphire": "a photo of jewellery set with blue sapphire gemstones",
        "pearl": "a photo of jewellery adorned with natural pearls",
        "plain_metal": "a photo of solid smooth gold metal without any stones"
    },
    "design_motif": {
        "floral": "a photo of jewellery featuring flower and leaf floral design patterns",
        "geometric": "a photo of modern clean geometric shape line jewellery",
        "traditional": "a photo of intricate ornate traditional royal heritage jewellery",
        "minimalist": "a photo of thin subtle minimalist simple contemporary jewellery",
        "abstract": "a photo of abstract modern artistic jewellery design",
        "peacock": "a photo of Indian peacock motif jewellery design",
        "bridal": "a photo of grand wedding bridal jewellery set"
    },
    "occasion": {
        "bridal": "a photo of heavy grand wedding bridal jewellery set",
        "festive": "a photo of glamorous festive celebration party jewellery",
        "daily_wear": "a photo of simple casual lightweight daily wear jewellery",
        "office": "a photo of professional subtle office wear jewellery"
    }
}

def generate_metadata():
    print("🚀 Starting Standalone Prompt-Engineered CLIP Metadata Generation...")
    
    # Verify Dataset Directory
    dataset_dir = Config.DATASET_DIR
    if not os.path.exists(dataset_dir):
        print(f"❌ Error: Dataset directory not found at {dataset_dir}")
        return

    # Select Computing Device (GPU if available, else CPU)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"🔧 Computation Device: {device}")

    # Load HuggingFace CLIP Model & Processor
    print(f"📥 Loading CLIP model: {Config.CLIP_MODEL}...")
    model = CLIPModel.from_pretrained(Config.CLIP_MODEL).to(device)
    processor = CLIPProcessor.from_pretrained(Config.CLIP_MODEL)
    model.eval()

    # Collect Image File Paths
    valid_extensions = {".jpg", ".jpeg", ".png", ".webp"}
    image_paths = []
    
    print("🔍 Scanning dataset for images...")
    for root, _, files in os.walk(dataset_dir):
        for file in files:
            if os.path.splitext(file)[1].lower() in valid_extensions:
                image_paths.append(os.path.join(root, file))

    print(f"✅ Found {len(image_paths)} images to annotate.")
    if not image_paths:
        print("❌ No images found. Aborting metadata generation.")
        return

    # Execute Zero-Shot Classification Loop
    metadata_output = {}

    for img_path in tqdm(image_paths, desc="Annotating Images"):
        try:
            image = Image.open(img_path).convert("RGB")
            relative_key = os.path.relpath(img_path, Config.ROOT_DIR)

            image_metadata = {}

            # Process each taxonomy category using CLIP_PROMPT_MAP
            for cat_name, label_prompt_dict in CLIP_PROMPT_MAP.items():
                candidate_keys = list(label_prompt_dict.keys())
                text_prompts = list(label_prompt_dict.values())

                inputs = processor(
                    text=text_prompts,
                    images=image,
                    return_tensors="pt",
                    padding=True
                ).to(device)

                with torch.no_grad():
                    outputs = model(**inputs)
                    logits_per_image = outputs.logits_per_image  # [1, num_candidates]
                    probs = logits_per_image.softmax(dim=-1).cpu().numpy()[0]

                raw_scores = {key: float(round(prob, 4)) for key, prob in zip(candidate_keys, probs)}
                sorted_candidates = sorted(raw_scores.items(), key=lambda x: x[1], reverse=True)

                image_metadata[cat_name] = {
                    "primary": sorted_candidates[0][0],
                    "semantic_strength": float(round(sorted_candidates[0][1], 3)),
                    "confidence": float(round(sorted_candidates[0][1], 3)),
                    "secondary": [item[0] for item in sorted_candidates[1:]],
                    "raw_scores": raw_scores
                }

            metadata_output[relative_key] = image_metadata

        except Exception as e:
            print(f"⚠️ Failed to process image {img_path}: {e}")

    output_path = Config.METADATA_PATH
    print(f"💾 Saving generated metadata to {output_path}...")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(metadata_output, f, indent=2)

    print(f"✅ Standalone Generation Complete! Metadata saved for {len(metadata_output)} images.")

if __name__ == "__main__":
    generate_metadata()
