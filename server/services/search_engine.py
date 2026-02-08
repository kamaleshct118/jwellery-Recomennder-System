import os
import json
import faiss
import torch
import numpy as np
from PIL import Image
from transformers import CLIPProcessor, CLIPModel
import google.generativeai as genai
from google.generativeai.types import HarmCategory, HarmBlockThreshold
from core.config import Config
from typing import List, Dict, Optional, Tuple, Any

class QueryEncoder:
    """Encoder for both text and image queries."""
    def __init__(self, model, processor, device):
        self.model = model
        self.processor = processor
        self.device = device

    def encode_text(self, text: str) -> np.ndarray:
        """Encode text query to embedding vector."""
        inputs = self.processor(
            text=[text],
            return_tensors="pt",
            padding=True,
            truncation=True,
            max_length=77
        )

        input_ids = inputs['input_ids'].to(self.device)
        attention_mask = inputs['attention_mask'].to(self.device)

        with torch.no_grad():
            try:
                text_features = self.model.get_text_features(
                    input_ids=input_ids,
                    attention_mask=attention_mask
                )
                if hasattr(text_features, 'pooler_output'):
                    text_features = text_features.pooler_output
            except Exception as e:
                text_output = self.model.text_model(
                    input_ids=input_ids,
                    attention_mask=attention_mask
                )
                text_features = text_output.pooler_output
                if hasattr(self.model, 'text_projection'):
                    text_features = self.model.text_projection(text_features)

            if not isinstance(text_features, torch.Tensor):
                text_features = torch.tensor(text_features)

            text_features = text_features.float()
            emb = torch.nn.functional.normalize(text_features, p=2, dim=-1)

        return emb.cpu().numpy()[0]

    def encode_image(self, image: Image.Image) -> np.ndarray:
        """Encode image to embedding vector."""
        inputs = self.processor(
            images=image,
            return_tensors="pt",
            padding=True
        )

        pixel_values = inputs['pixel_values'].to(self.device)

        with torch.no_grad():
            try:
                image_features = self.model.get_image_features(pixel_values=pixel_values)
                if hasattr(image_features, 'pooler_output'):
                    image_features = image_features.pooler_output
            except Exception as e:
                vision_output = self.model.vision_model(pixel_values=pixel_values)
                image_features = vision_output.pooler_output
                if hasattr(self.model, 'visual_projection'):
                    image_features = self.model.visual_projection(image_features)

            if not isinstance(image_features, torch.Tensor):
                image_features = torch.tensor(image_features)

            image_features = image_features.float()
            emb = torch.nn.functional.normalize(image_features, p=2, dim=-1)

        return emb.cpu().numpy()[0]

class SearchEngine:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(SearchEngine, cls).__new__(cls)
            cls._instance.initialized = False
        return cls._instance

    def initialize(self):
        if self.initialized:
            return
        
        print("🚀 Initializing Search Engine...")
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"🔧 Device: {self.device}")

        # Load System State (Index, Metadata)
        self._load_system_state()
        
        # Load CLIP Model
        self._load_models()
        
        # Configure Gemini
        self._configure_gemini()
        
        self.initialized = True
        print("✅ Search Engine Initialized")

    def _load_system_state(self):
        print(f"📂 Loading system state from {Config.SAVE_DIR}...")
        
        if not os.path.exists(Config.SAVE_DIR):
            # Fallback for dev environment if paths are relative
            if os.path.exists("server/faiss_index"):
                 Config.SAVE_DIR = "server/faiss_index"
            elif os.path.exists("faiss_index"):
                 Config.SAVE_DIR = "faiss_index"
            else:
                 print(f"⚠️ Warning: Save directory {Config.SAVE_DIR} not found.")

        try:
            self.image_embeddings = np.load(os.path.join(Config.SAVE_DIR, "image_embeddings.npy"))
            try:
                self.faiss_index = faiss.read_index(os.path.join(Config.SAVE_DIR, "jewellery_faiss.index"))
            except:
                self.faiss_index = faiss.read_index(os.path.join(Config.SAVE_DIR, "faiss_index.bin"))
                
            with open(os.path.join(Config.SAVE_DIR, "image_ids.json"), "r") as f:
                self.image_ids = json.load(f)
                
            # Load metadata
            meta_path = os.path.join(Config.SAVE_DIR, "metadata.json")
            if not os.path.exists(meta_path):
                meta_path = Config.METADATA_PATH
                if not os.path.exists(meta_path) and os.path.exists("server/tanishq_metadata.json"):
                    meta_path = "server/tanishq_metadata.json"
            
            with open(meta_path, "r") as f:
                self.metadata_store = json.load(f)

            print(f"✅ Loaded {len(self.image_embeddings)} embeddings")
            print(f"✅ FAISS index contains {self.faiss_index.ntotal} items")
            
            self.is_flat_index = isinstance(self.faiss_index, faiss.IndexFlatIP)
            if not self.is_flat_index:
                self.original_embeddings = self.image_embeddings.copy()
            else:
                self.original_embeddings = None
                
        except Exception as e:
            print(f"❌ Error loading system state: {e}")
            # Raise or handle gracefully? For now we might crash if this fails.
            raise e

    def _load_models(self):
        print("📥 Loading CLIP model...")
        self.clip_model = CLIPModel.from_pretrained(Config.CLIP_MODEL).to(self.device)
        self.clip_processor = CLIPProcessor.from_pretrained(Config.CLIP_MODEL)
        self.clip_model.eval()
        self.encoder = QueryEncoder(self.clip_model, self.clip_processor, self.device)
        print("✅ CLIP model loaded")

    def _configure_gemini(self):
        api_key = Config.GOOGLE_API_KEY
        if not api_key:
            print("❌ Gemini disabled: GOOGLE_API_KEY not set")
            self.gemini_model = None
            return

        try:
            genai.configure(api_key=api_key)
            self.gemini_model = genai.GenerativeModel(
                model_name=Config.GEMINI_MODEL,
                safety_settings={
                    HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT: HarmBlockThreshold.BLOCK_NONE
                }
            )
            print(f"✅ Initialized Google GenAI Model: {Config.GEMINI_MODEL}")
        except Exception as e:
            print(f"❌ Failed to initialize Gemini: {e}")
            self.gemini_model = None

    def analyze_input_with_gemini(self, image: Optional[Image.Image], text: Optional[str]) -> Dict:
        if self.gemini_model is None:
            return {
                "is_valid_jewellery": True,
                "input_type": "text_only",
                "rewritten_query": text if text else "jewellery",
                "confidence": 0.5,
                "reasoning": "Gemini disabled or failed to load.",
                "attributes": {}
            }

        system_instruction = """
    You are an AI Intent Normalization Layer for a Production Jewellery Search System.

    Your role is NOT to describe the image.
    Your role is to NORMALIZE user intent into a SHORT, CANONICAL search query.

    INPUTS:
    1. Image (Optional): Photo, sketch, symbol, or design reference.
    2. Text (Optional): User constraints or description.

    CORE OBJECTIVE:
    Produce ONE concise jewellery query optimized for CLIP + vector retrieval.
    Do NOT generate long descriptions.

    ────────────────────────
    TASKS
    ────────────────────────

    1. ANALYZE & VALIDATE
    - Accept only jewellery-related content.
    - Reject faces, animals (unless stylized as jewellery motifs), vehicles, scenery, tools, or unrelated text.
    - If rejected, still return valid JSON with is_valid_jewellery=false.

    2. FUSE INTENT (CRITICAL)
    - If BOTH image and text exist:
      • Image defines SHAPE / MOTIF / STYLE
      • Text defines CONSTRAINTS (type, material, gemstone)
    - If text contradicts image:
      • ALWAYS prioritize TEXT for jewellery_type and material
      • Preserve visual style or motif from image
    - If image is a LOGO / SYMBOL:
      • Describe ONLY its geometry or motif
      • NEVER mention brand names or logos

    3. QUERY REWRITING (STRICT RULES)
    - Output MUST be:
      • SHORT
      • ATTRIBUTE-FOCUSED
      • CLIP-FRIENDLY

    - MAXIMUM 6–10 TOKENS total
    - MAXIMUM 4 ATTRIBUTES in rewritten_query

    ALLOWED ATTRIBUTES:
    - jewellery_type (ring, necklace, pendant, earring, bracelet, bangle)
    - material (gold, silver, white gold, rose gold)
    - gemstone (diamond, ruby, emerald, sapphire)
    - motif / shape (bird, floral, abstract, geometric, heart)

    FORBIDDEN:
    - Emotional words (elegant, beautiful, luxury)
    - Craft words (handcrafted, artisan, premium)
    - Marketing language
    - Full sentences
    - Commas beyond separating attributes

    GOOD:
    "gold ring with bird motif"
    "silver pendant with abstract geometric symbol"
    "gold ring with circular emblem"

    BAD:
    "elegant handcrafted traditional gold ring with artistic bird design"

    4. INPUT TYPE CLASSIFICATION
    - text_only: No image or image irrelevant
    - image_only: Image present, text empty or generic
    - image_text: Image + meaningful text constraint

    ────────────────────────
    OUTPUT FORMAT (STRICT JSON ONLY)
    ────────────────────────
    {
      "is_valid_jewellery": boolean,
      "input_type": "text_only" | "image_only" | "image_text",
      "rewritten_query": string,
      "confidence": float (0.0–1.0),
      "reasoning": string,
      "attributes": {
        "jewellery_type": string or null,
        "material": string or null,
        "style": string or null,
        "gemstone": string or null,
        "motif": string or null
      }
    }
        """
        
        contents = [system_instruction]
        if text:
            contents.append(f"User Text: {text}\n")
        if image:
            contents.append("User Image:")
            contents.append(image)

        try:
            response = self.gemini_model.generate_content(
                contents,
                generation_config={
                    "response_mime_type": "application/json",
                    "temperature": 0.3
                }
            )
            response_text = response.text.strip()
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            
            result = json.loads(response_text)
            
            # Normalization/Safety
            if "is_jewellery" in result and "is_valid_jewellery" not in result:
                result["is_valid_jewellery"] = result["is_jewellery"]
            
            return result
        except Exception as e:
            print(f"❌ Gemini Error: {e}")
            return {
                "gemini_failed": True,
                "is_valid_jewellery": True, # Assume valid so we can fallback to basic search or random
                "input_type": "text_only",
                "rewritten_query": text if text else "jewellery",
                "confidence": 0.5,
                "reasoning": f"Fallback: {str(e)}",
                "attributes": {}
            }

    def _calculate_confidence(self, query_emb: np.ndarray, result_emb: np.ndarray, metadata: Dict, query_text: str) -> Dict:
        sim_confidence = float(np.dot(query_emb, result_emb))
        
        query_keywords = set(query_text.lower().split())
        meta_values = set()
        for attr_data in metadata.values():
            if isinstance(attr_data, dict):
                meta_values.add(attr_data.get('primary', '').lower())
                meta_values.update([s.lower() for s in attr_data.get('secondary', [])])
                
        overlap = len(query_keywords & meta_values) / len(query_keywords) if query_keywords else 0
        meta_confidence = min(overlap * 2, 1.0)
        
        norm = np.linalg.norm(result_emb)
        quality_confidence = 1.0 - abs(norm - 1.0)
        
        final_confidence = 0.5 * sim_confidence + 0.3 * meta_confidence + 0.2 * quality_confidence
        final_confidence = min(final_confidence, 1.0)
        
        return {
            'overall': round(final_confidence, 3),
            'similarity': round(sim_confidence, 3),
            'metadata_match': round(meta_confidence, 3)
        }

    def search(self, text_input: Optional[str], image_input: Optional[Image.Image], top_k: int = 10, category: str = "All") -> Dict:
        """
        Modified unified_search to return data instead of PIL images/Markdown.
        """
        
        query_text = text_input.strip() if text_input else None
        
        if not query_text and not image_input:
            return {"error": "No input provided", "items": []}

        # Gemini Analysis
        analysis = self.analyze_input_with_gemini(image_input, query_text)
        
        # 1. Fallback for Gemini Failure (Quota/Error)
        # 1. Fallback for Gemini Failure (Quota/Error)
        if analysis.get('gemini_failed'):
             random_results = self.get_random_items(limit=top_k, category=category)
             return {
                 "text": f"I'm currently unable to access my AI brain (Gemini quota/error), but here are some beautiful pieces from our collection.",
                 "items": random_results['items'],
                 "intent_info": None,
                 "reasoning": analysis.get('reasoning')
             }

        # 2. Irrelevant Content Filter
        if not analysis.get('is_valid_jewellery', True):
             random_results = self.get_random_items(limit=top_k, category=category)
             reasoning = analysis.get('reasoning', 'Query seems unrelated to jewellery.')
             return {
                 "text": f"That doesn't seem to be about jewellery... but since you're here, check out our best collections!",
                 "items": random_results['items'],
                 "intent_info": analysis,
                 "reasoning": reasoning
             }

        final_query = analysis.get('rewritten_query', '')
        # Append category to query if specific, to bias search towards it vertically
        if category and category != "All":
             final_query += f" {category}"

        input_type = analysis.get('input_type', 'text_only')
        
        # Embedding
        query_emb = self.encoder.encode_text(final_query)
        img_emb = None
        if image_input:
            img_emb = self.encoder.encode_image(image_input)
            
        weights = {
            "text_only": (1.0, 0.0),
            "image_only": (0.7, 0.3),
            "image_text": (0.6, 0.4)
        }
        w_text, w_img = weights.get(input_type, (1.0, 0.0))
        
        if w_img > 0 and img_emb is None:
            w_text, w_img = 1.0, 0.0
            
        if w_img > 0 and img_emb is not None:
            final_emb = (w_text * query_emb) + (w_img * img_emb)
            final_emb = final_emb / np.linalg.norm(final_emb)
        else:
            final_emb = query_emb
            
        # Retrieval (Two Stage)
        # We need to retrieve more candidates if we are filtering post-retrieval
        retrieval_k = Config.RERANK_K * 2 if category != "All" else Config.RERANK_K

        scores, indices = self.faiss_index.search(
            np.array([final_emb]).astype("float32"),
            retrieval_k
        )
        
        candidates = indices[0]
        # Valid candidates check
        valid_candidates = []
        for i in candidates:
             if i != -1 and i < len(self.image_ids):
                 # Filter by category if needed
                 if category and category != "All":
                      image_path = self.image_ids[i]
                      metadata = self.metadata_store.get(image_path, {})
                      item_type = metadata.get('jewellery_type', {}).get('primary', '').lower()
                      # Simple containment check: 'ring' in 'Gold Ring'
                      if category.lower() not in item_type:
                           continue
                 valid_candidates.append(i)
        
        if not valid_candidates:
            # If strict filter returned nothing, maybe fallback to random of that category?
             if category != "All":
                  random_results = self.get_random_items(limit=top_k, category=category)
                  return {
                      "text": f"I couldn't find exact matches for your specific query in {category}s, but here are some others you might like.",
                      "items": random_results['items'],
                  }
             return {"items": [], "text": "No results found."}
            
        if self.original_embeddings is not None:
            candidate_embs = self.original_embeddings[valid_candidates]
        else:
            candidate_embs = self.image_embeddings[valid_candidates]
            
        exact_scores = np.dot(candidate_embs, final_emb)
        top_indices = np.argsort(exact_scores)[::-1][:top_k]
        
        processed_results = []
        gemini_conf = analysis.get('confidence', 0.5)
        
        for idx in top_indices:
            orig_idx = valid_candidates[idx]
            image_path = self.image_ids[orig_idx]
            metadata = self.metadata_store.get(image_path, {})
            result_emb = self.image_embeddings[orig_idx]
            
            conf_metrics = self._calculate_confidence(final_emb, result_emb, metadata, final_query)
            # Weighted with Gemini confidence
            overall_conf = (0.8 * conf_metrics['overall']) + (0.2 * gemini_conf)
            
            # Construct Item
            # Extract attributes safely
            jewellery_type = metadata.get('jewellery_type', {}).get('primary', 'Jewellery').capitalize()
            metal = metadata.get('metal_finish', {}).get('primary', 'Gold').replace('_', ' ').capitalize()
            stone = metadata.get('stone_presence', {}).get('primary', 'Gemstone').replace('_', ' ').capitalize()
            motif = metadata.get('design_motif', {}).get('primary', 'Design').replace('_', ' ').capitalize()
            occasion = metadata.get('occasion', {}).get('primary', 'Occasion').replace('_', ' ').capitalize()
            
            name = f"{motif} {metal} {jewellery_type}"
            description = f"A {motif.lower()} style {jewellery_type.lower()} made of {metal.lower()}, featuring {stone.lower()}. Perfect for {occasion.lower()}."
            
            # Mock price since it's not in metadata
            import random
            price = f"${random.randint(500, 50000):,}"

            processed_results.append({
                "id": image_path,
                "name": name,
                "category": jewellery_type + "s", # Pluralize roughly
                "price": price,
                "image": image_path, # Path relative to dataset root usually
                "description": description,
                "material": metal,
                "gemstone": stone,
                "confidence": overall_conf,
                "metadata": metadata
            })
            
        # Re-sort by final confidence
        processed_results.sort(key=lambda x: x['confidence'], reverse=True)
        
        response_text = f"I found these {final_query} options for you."
        
        return {
            "text": response_text,
            "items": processed_results,
            "intent_info": analysis
        }
    def get_random_items(self, limit: int = 50, category: str = "All") -> Dict:
        """
        Get random items for the collection page, optionally filtered by category.
        """
        if not self.image_ids:
            return {"items": []}
            
        import random
        
        # Filter indices by category first
        valid_indices = []
        if category and category != "All":
            category_lower = category.lower()
            for idx, img_id in enumerate(self.image_ids):
                 metadata = self.metadata_store.get(img_id, {})
                 item_type = metadata.get('jewellery_type', {}).get('primary', '').lower()
                 if category_lower in item_type:
                     valid_indices.append(idx)
        else:
            valid_indices = list(range(len(self.image_ids)))
        
        if not valid_indices:
             return {"items": []}

        # Ensure we don't sample more than available
        count = min(limit, len(valid_indices))
        selected_indices = random.sample(valid_indices, count)
        
        items = []
        for idx in selected_indices:
            image_path = self.image_ids[idx]
            metadata = self.metadata_store.get(image_path, {})
            
            # Construct Item (reusing logic from search, ideally refactor to helper)
            jewellery_type = metadata.get('jewellery_type', {}).get('primary', 'Jewellery').capitalize()
            metal = metadata.get('metal_finish', {}).get('primary', 'Gold').replace('_', ' ').capitalize()
            stone = metadata.get('stone_presence', {}).get('primary', 'Gemstone').replace('_', ' ').capitalize()
            motif = metadata.get('design_motif', {}).get('primary', 'Design').replace('_', ' ').capitalize()
            occasion = metadata.get('occasion', {}).get('primary', 'Occasion').replace('_', ' ').capitalize()
            
            name = f"{motif} {metal} {jewellery_type}"
            description = f"A {motif.lower()} style {jewellery_type.lower()} made of {metal.lower()}, featuring {stone.lower()}. Perfect for {occasion.lower()}."
            
            price = f"${random.randint(500, 50000):,}"

            items.append({
                "id": image_path,
                "name": name,
                "category": jewellery_type + "s",
                "price": price,
                "image": image_path,
                "description": description,
                "material": metal,
                "gemstone": stone,
                "confidence": 1.0, # Dummy confidence
                "metadata": metadata
            })
            
        return {"items": items}

search_engine = SearchEngine()
