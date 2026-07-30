"""
===================================================================================
OFFLINE PIPELINE BUILDER: CLIP PROMPT-ENGINEERED VECTOR & METADATA GENERATOR
===================================================================================
Description:
  Uses CLIP-native natural language prompt templates matching OpenAI's WebText corpus
  to generate highly accurate Zero-Shot taxonomy classifications and 512-dim visual 
  embeddings in a single unified execution pass over catalog images.

Outputs:
  - data/faiss_index/jewellery_faiss.index (FAISS Search Index)
  - data/faiss_index/image_embeddings.npy  (Dense NumPy matrix array [N, 512])
  - data/faiss_index/metadata.json          (Unified metadata array [idx -> item & rich attributes])

Usage:
  python backend/pipeline_build/build_faiss_index.py
===================================================================================
"""

import os
import sys
import json
import faiss
import torch
import numpy as np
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

def pad_to_square(image: Image.Image, bg_color=(255, 255, 255)) -> Image.Image:
    """Pads non-square image with white background to preserve aspect ratio."""
    w, h = image.size
    if w == h:
        return image
    max_dim = max(w, h)
    new_img = Image.new('RGB', (max_dim, max_dim), bg_color)
    new_img.paste(image, ((max_dim - w) // 2, (max_dim - h) // 2))
    return new_img

def build_faiss_index_and_metadata():
    print("🚀 Starting CLIP Prompt-Engineered Vector & Metadata Build...")

    # 1. Verify Dataset Directory
    if not os.path.exists(Config.DATASET_DIR):
        print(f"❌ Error: Dataset directory not found at {Config.DATASET_DIR}")
        return

    # 2. Ensure Output Directory Exists
    os.makedirs(Config.SAVE_DIR, exist_ok=True)

    # 3. Select Computing Device (GPU if available, else CPU)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"🔧 Computation Device: {device}")

    # 4. Load HuggingFace CLIP Model & Processor
    print(f"📥 Loading CLIP model: {Config.CLIP_MODEL}...")
    model = CLIPModel.from_pretrained(Config.CLIP_MODEL).to(device)
    processor = CLIPProcessor.from_pretrained(Config.CLIP_MODEL)
    model.eval()

    # 5. Collect Image File Paths
    valid_extensions = {".jpg", ".jpeg", ".png", ".webp"}
    image_paths = []

    print("🔍 Scanning dataset for images...")
    for root, _, files in os.walk(Config.DATASET_DIR):
        for file in files:
            if os.path.splitext(file)[1].lower() in valid_extensions:
                image_paths.append(os.path.join(root, file))

    print(f"✅ Found {len(image_paths)} images to process.")
    if not image_paths:
        print("❌ No images found. Aborting build.")
        return

    # 6. Single-Pass Execution Loop (Extracts Embeddings & Prompt-Engineered Metadata)
    embeddings = []
    unified_metadata = []

    print("⚡ Extracting CLIP embeddings & executing prompt-engineered classification...")
    for img_path in tqdm(image_paths, desc="Processing Images"):
        try:
            image = Image.open(img_path).convert("RGB")
            padded_image = pad_to_square(image)
            
            # --- A. VISUAL VECTOR EMBEDDING EXTRACTION ---
            vision_inputs = processor(images=padded_image, return_tensors="pt", padding=True)
            pixel_values = vision_inputs['pixel_values'].to(device)

            with torch.no_grad():
                outputs = model.get_image_features(pixel_values=pixel_values)

                if isinstance(outputs, torch.Tensor):
                    image_features = outputs
                elif hasattr(outputs, 'image_embeds'):
                    image_features = outputs.image_embeds
                elif hasattr(outputs, 'pooler_output'):
                    image_features = outputs.pooler_output
                else:
                    image_features = outputs[0]

                image_features = image_features.float()
                image_features = image_features / image_features.norm(p=2, dim=-1, keepdim=True)

                embeddings.append(image_features.cpu().numpy()[0])

            # --- B. PROMPT-ENGINEERED ZERO-SHOT CLASSIFICATION ---
            image_attributes = {}
            for cat_name, label_prompt_dict in CLIP_PROMPT_MAP.items():
                candidate_keys = list(label_prompt_dict.keys())
                text_prompts = list(label_prompt_dict.values())

                text_inputs = processor(
                    text=text_prompts,
                    images=image,
                    return_tensors="pt",
                    padding=True
                ).to(device)

                with torch.no_grad():
                    class_outputs = model(**text_inputs)
                    logits_per_image = class_outputs.logits_per_image  # [1, num_candidates]
                    probs = logits_per_image.softmax(dim=-1).cpu().numpy()[0]

                raw_scores = {key: float(round(prob, 4)) for key, prob in zip(candidate_keys, probs)}
                sorted_candidates = sorted(raw_scores.items(), key=lambda x: x[1], reverse=True)

                image_attributes[cat_name] = {
                    "primary": sorted_candidates[0][0],
                    "semantic_strength": float(round(sorted_candidates[0][1], 3)),
                    "confidence": float(round(sorted_candidates[0][1], 3)),
                    "secondary": [item[0] for item in sorted_candidates[1:]],
                    "raw_scores": raw_scores
                }

            # Relative image path ID
            rel_path = os.path.relpath(img_path, Config.ROOT_DIR)

            # Store in unified metadata array matching vector row position
            unified_metadata.append({
                "id": rel_path,
                "attributes": image_attributes
            })

        except Exception as e:
            print(f"⚠️ Failed to process image {img_path}: {e}")

    if not embeddings:
        print("❌ No embeddings generated. Aborting build.")
        return

    # 7. Construct FAISS Index
    print("🛠️ Constructing FAISS IndexFlatIP...")
    embeddings_np = np.array(embeddings).astype('float32')
    vector_dimension = embeddings_np.shape[1]

    faiss_index = faiss.IndexFlatIP(vector_dimension)
    faiss_index.add(embeddings_np)
    print(f"✅ Loaded {faiss_index.ntotal} vectors into FAISS index.")

    # 8. Save Vector & Unified Metadata Artifacts into data/faiss_index/
    index_file_path = os.path.join(Config.SAVE_DIR, "jewellery_faiss.index")
    numpy_file_path = os.path.join(Config.SAVE_DIR, "image_embeddings.npy")
    metadata_file_path = os.path.join(Config.SAVE_DIR, "metadata.json")

    print(f"💾 Writing FAISS index to {index_file_path}...")
    faiss.write_index(faiss_index, index_file_path)

    print(f"💾 Writing dense NumPy matrix array to {numpy_file_path}...")
    np.save(numpy_file_path, embeddings_np)

    print(f"💾 Writing PROMPT-ENGINEERED unified metadata array to {metadata_file_path}...")
    with open(metadata_file_path, "w", encoding="utf-8") as f:
        json.dump(unified_metadata, f, indent=2)

    print("✅ Build Complete! Prompt-engineered vector index and metadata generated successfully.")

if __name__ == "__main__":
    build_faiss_index_and_metadata()
