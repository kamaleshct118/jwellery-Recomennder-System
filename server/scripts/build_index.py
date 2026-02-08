import os
import sys
import json
import faiss
import torch
import numpy as np
from PIL import Image
from transformers import CLIPProcessor, CLIPModel
from tqdm import tqdm

# Add parent directory to path to import config
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from core.config import Config

def build_index():
    print("Starting Index Build Process...")
    
    # Ensure dataset exists
    if not os.path.exists(Config.DATASET_DIR):
        print(f"Dataset not found at {Config.DATASET_DIR}")
        return

    # Ensure save directory exists
    os.makedirs(Config.SAVE_DIR, exist_ok=True)

    # Initialize Model
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Device: {device}")
    
    print("Loading CLIP model...")
    model = CLIPModel.from_pretrained(Config.CLIP_MODEL).to(device)
    processor = CLIPProcessor.from_pretrained(Config.CLIP_MODEL)
    model.eval()

    # Find Images
    image_paths = []
    valid_extensions = {".jpg", ".jpeg", ".png", ".webp"}
    
    print("Scanning for images...")
    for root, _, files in os.walk(Config.DATASET_DIR):
        for file in files:
            if os.path.splitext(file)[1].lower() in valid_extensions:
                image_paths.append(os.path.join(root, file))
    
    print(f"Found {len(image_paths)} images")
    
    if not image_paths:
        return

    # Generate Embeddings
    embeddings = []
    valid_image_ids = []
    
    print("Generating embeddings...")
    for img_path in tqdm(image_paths):
        try:
            image = Image.open(img_path).convert("RGB")
            inputs = processor(images=image, return_tensors="pt", padding=True)
            
            with torch.no_grad():
                pixel_values = inputs['pixel_values'].to(device)
                outputs = model.get_image_features(pixel_values=pixel_values)
                
                # Robustly extract features from different possible return types
                if isinstance(outputs, torch.Tensor):
                    image_features = outputs
                elif hasattr(outputs, 'image_embeds'):
                    image_features = outputs.image_embeds
                elif hasattr(outputs, 'pooler_output'):
                    image_features = outputs.pooler_output
                else:
                    image_features = outputs[0] if isinstance(outputs, (list, tuple)) else outputs
                    
                image_features = image_features.float()
                image_features = image_features / image_features.norm(p=2, dim=-1, keepdim=True)
                
                embeddings.append(image_features.cpu().numpy()[0])
            
            # Store relative path or absolute? 
            # In search_engine we load `image_ids.json`. 
            # Ideally store path relative to server root or dataset root to be portable.
            # But the original notebook likely stored whatever string it had.
            # Let's verify what `search_engine` expects.
            # It expects `image_ids[orig_idx]`.
            # Let's store relative path to the server root for consistency with static mounting.
            
            # If Config.DATASET_DIR is absolute, we can make it relative to server dir.
            # Or just keep absolute path for now if that's what the notebook did, 
            # but relative is better for "production grade".
            
            # Let's stick to what works: essentially the path on disk.
            # But wait, the frontend needs a URL. The API converts the ID to a URL.
            # api.ts: `image: \`${API_BASE_URL}/images/${item.id.replace...}\``
            # It assumes `item.id` structure.
            
            # Let's store the relative path from the dataset directory parent.
            # e.g. "tanishq-jewellery-dataset/Jewellery_Data/..."
            rel_path = os.path.relpath(img_path, Config.BASE_DIR)
            valid_image_ids.append(rel_path)
            
        except Exception as e:
            print(f"Failed to process {img_path}: {e}")

    if not embeddings:
        print("No embeddings generated")
        return

    # Create FAISS Index
    print("Building FAISS index...")
    embeddings_np = np.array(embeddings).astype('float32')
    d = embeddings_np.shape[1]
    
    # Inner Product index for cosine similarity (since normalized)
    index = faiss.IndexFlatIP(d)
    index.add(embeddings_np)
    
    # Save Artifacts
    print("Saving artifacts...")
    faiss.write_index(index, os.path.join(Config.SAVE_DIR, "jewellery_faiss.index"))
    np.save(os.path.join(Config.SAVE_DIR, "image_embeddings.npy"), embeddings_np)
    
    with open(os.path.join(Config.SAVE_DIR, "image_ids.json"), "w") as f:
        json.dump(valid_image_ids, f)
        
    print(f"Index built and saved to {Config.SAVE_DIR}")

if __name__ == "__main__":
    build_index()
