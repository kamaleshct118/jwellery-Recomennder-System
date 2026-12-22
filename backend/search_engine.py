"""
===================================================================================
CORE MULTIMODAL SEARCH ENGINE & INTENT PIPELINE (backend/search_engine.py)
===================================================================================
Description:
  Orchestrates the complete search workflow:
    1. Gemini Intent Normalization: Cleans query text, validates jewellery content, assigns input modality.
    2. CLIP Feature Encoding: Converts text & image into 512-dim L2-normalized PyTorch vector tensors.
    3. Multimodal Vector Fusion: Algebraically blends text and image vectors with dynamic scalar weights.
    4. FAISS Stage 1 Retrieval: Searches candidate vectors in RAM memory index.
    5. Single O(1) Unified Metadata Lookup: Reads image path and taxonomy attributes in 1 step.
    6. Stage 2 Refinement: Hard category filtering and exact matrix re-ranking.
    7. Confidence Scoring: Blends vector similarity (50%), tag match (30%), quality (20%), and Gemini confidence.
===================================================================================
"""

import os
import sys
import json
import random
import hashlib

# Configure UTF-8 encoding for Windows terminal stdout
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
import faiss
import torch
import numpy as np
from PIL import Image
from typing import List, Dict, Optional, Tuple, Any
from transformers import CLIPProcessor, CLIPModel
import io
import base64
import google.generativeai as genai
from google.generativeai.types import HarmCategory, HarmBlockThreshold
from openai import OpenAI

from config import Config


class QueryEncoder:
    """Encodes text queries and PIL images into 512-dim L2-normalized vector embeddings."""
    def __init__(self, model, processor, device):
        self.model = model
        self.processor = processor
        self.device = device

    def encode_text(self, text: str) -> np.ndarray:
        """Tokenizes text string and runs neural forward pass through CLIP Text Encoder."""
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
            except Exception:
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

    def _pad_to_square(self, image: Image.Image, bg_color=(255, 255, 255)) -> Image.Image:
        """Pads RGB PIL image with neutral white canvas background to maintain aspect ratio without cropping edges."""
        w, h = image.size
        if w == h:
            return image
        max_side = max(w, h)
        padded_img = Image.new("RGB", (max_side, max_side), bg_color)
        offset = ((max_side - w) // 2, (max_side - h) // 2)
        padded_img.paste(image, offset)
        return padded_img

    def encode_image(self, image: Image.Image) -> np.ndarray:
        """Preprocesses RGB PIL image with letterbox padding and runs neural forward pass through CLIP Vision Encoder."""
        padded_image = self._pad_to_square(image)
        inputs = self.processor(
            images=padded_image,
            return_tensors="pt",
            padding=True
        )

        pixel_values = inputs['pixel_values'].to(self.device)

        with torch.no_grad():
            try:
                image_features = self.model.get_image_features(pixel_values=pixel_values)
                if hasattr(image_features, 'pooler_output'):
                    image_features = image_features.pooler_output
            except Exception:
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
    """Singleton Search Engine managing system state in RAM, Gemini normalization, and FAISS retrieval."""
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(SearchEngine, cls).__new__(cls)
            cls._instance.initialized = False
        return cls._instance

    def initialize(self):
        """Loads FAISS index, unified metadata array, and CLIP neural weights into memory on server startup."""
        if self.initialized:
            return
        
        print("🚀 Initializing Search Engine Pipeline...")
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        print(f"🔧 Computation Device: {self.device}")

        self._load_system_state()
        self._load_models()
        self._configure_gemini()
        self._gemini_cache = {}
        
        self.initialized = True
        print("✅ Search Engine Pipeline Fully Initialized.")

    def _load_system_state(self):
        """Loads data artifacts from faiss_index/ and unified metadata array."""
        print(f"📂 Loading data artifacts from {Config.SAVE_DIR}...")
        
        if not os.path.exists(Config.SAVE_DIR):
            if os.path.exists("data/faiss_index"):
                 Config.SAVE_DIR = "data/faiss_index"

        try:
            self.image_embeddings = np.load(os.path.join(Config.SAVE_DIR, "image_embeddings.npy"))
            
            try:
                self.faiss_index = faiss.read_index(os.path.join(Config.SAVE_DIR, "jewellery_faiss.index"))
            except Exception:
                self.faiss_index = faiss.read_index(os.path.join(Config.SAVE_DIR, "faiss_index.bin"))
                
            # Load Unified Metadata Array (Direct O(1) Index Lookup)
            meta_path = os.path.join(Config.SAVE_DIR, "metadata.json")
            if os.path.exists(meta_path):
                with open(meta_path, "r", encoding="utf-8") as f:
                    self.metadata_store = json.load(f)
            else:
                # Fallback legacy multi-file loader
                image_ids_path = os.path.join(Config.SAVE_DIR, "image_ids.json")
                with open(image_ids_path, "r", encoding="utf-8") as f:
                    image_ids = json.load(f)
                
                raw_meta_path = Config.METADATA_PATH
                raw_store = {}
                if os.path.exists(raw_meta_path):
                    with open(raw_meta_path, "r", encoding="utf-8") as f:
                        raw_store = json.load(f)
                        
                self.metadata_store = []
                for img_id in image_ids:
                    self.metadata_store.append({
                        "id": img_id,
                        "attributes": raw_store.get(img_id, {})
                    })

            print(f"✅ Loaded {len(self.image_embeddings)} embeddings into RAM")
            print(f"✅ FAISS index contains {self.faiss_index.ntotal} items")
            print(f"✅ Unified metadata store loaded ({len(self.metadata_store)} records)")
            
            self.is_flat_index = isinstance(self.faiss_index, faiss.IndexFlatIP)
            if not self.is_flat_index:
                self.original_embeddings = self.image_embeddings.copy()
            else:
                self.original_embeddings = None
                
        except Exception as e:
            print(f"❌ Error loading system state: {e}")
            raise e

    def _load_models(self):
        """Loads OpenAI CLIP neural model parameters."""
        print(f"📥 Loading CLIP model: {Config.CLIP_MODEL}...")
        self.clip_model = CLIPModel.from_pretrained(Config.CLIP_MODEL).to(self.device)
        self.clip_processor = CLIPProcessor.from_pretrained(Config.CLIP_MODEL)
        self.clip_model.eval()
        self.encoder = QueryEncoder(self.clip_model, self.clip_processor, self.device)
        print("✅ CLIP model loaded successfully")

    def _configure_gemini(self):
        """Configures Google Gemini Generative AI SDK with auto-fallback candidate models."""
        api_key = getattr(Config, "GOOGLE_API_KEY", None) or os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")
        if not api_key:
            print("⚠️ Gemini intent normalizer disabled: API Key missing")
            self.gemini_model = None
            return

        try:
            genai.configure(api_key=api_key)
            # Candidate models in order of priority starting with gemini-3.6-flash
            candidate_models = [
                getattr(Config, "GEMINI_MODEL", "gemini-3.6-flash"),
                "gemini-3.6-flash",
                "gemini-2.5-flash",
                "gemini-2.0-flash",
                "gemini-flash-latest",
                "gemini-1.5-flash"
            ]
            self.gemini_model = None
            
            for m_name in candidate_models:
                try:
                    model_candidate = genai.GenerativeModel(
                        model_name=m_name,
                        safety_settings={
                            HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT: HarmBlockThreshold.BLOCK_NONE
                        }
                    )
                    # Test generation to verify model works
                    res = model_candidate.generate_content("Ping")
                    if res and hasattr(res, "text"):
                        self.gemini_model = model_candidate
                        self.gemini_model_name = m_name
                        print(f"✅ Google Gemini Model configured & verified successfully: {m_name}")
                        break
                except Exception:
                    continue
                    
        except Exception as e:
            print(f"❌ Failed to initialize Gemini API: {e}")
            self.gemini_model = None

    def analyze_input_with_gemini(self, image: Optional[Image.Image], text: Optional[str]) -> Dict:
        """Normalizes query text, validates jewellery content, and assigns input modality using Gemini 3.6 Flash."""
        fallback_modality = "image_text" if (image and text) else ("image_only" if image else "text_only")

        if getattr(self, "gemini_model", None) is None:
            return {
                "is_valid_jewellery": True,
                "input_type": fallback_modality,
                "rewritten_query": text if text else "jewellery",
                "confidence": 0.5,
                "reasoning": "Gemini normalizer bypassed.",
                "attributes": {}
            }

        # Check in-memory intent cache for identical query/image
        img_info = f"{image.size}_{image.mode}" if image else "no_image"
        cache_key = hashlib.md5((str(text) + img_info).encode()).hexdigest()
        if hasattr(self, "_gemini_cache") and cache_key in self._gemini_cache:
            print("  ⚡ [GEMINI INTENT CACHE HIT] Reusing verified intent analysis.")
            return self._gemini_cache[cache_key]

        prompt_path = os.path.join(Config.BACKEND_DIR, "prompts", "gemini_gateway_prompt.txt")
        if os.path.exists(prompt_path):
            with open(prompt_path, "r", encoding="utf-8") as f:
                system_instruction = f.read()
        else:
            system_instruction = """
    You are an AI Security & Intent Gateway for a Luxury Jewellery Search Engine.
    1. STRICT SECURITY & CIRCUIT BREAKER RULE: Set "is_valid_jewellery": false for non-jewellery input.
    2. ALLOWED TAXONOMY VALUES: Match jewellery_type, metal_finish, stone_presence, design_motif, occasion strictly.
    3. SKETCH VS PHOTO VS TEXT-IMAGE HANDOFF: Extract OCR for handwritten text inside images, design intent for sketches, and materials for real photos.
    4. TEXT & IMAGE REFINEMENT & FUSION RULES: Strip noise and fuse hybrid inputs into a 6-10 word rewritten_query.
    """

        system_instruction += "\n\nCRITICAL: Output ONLY valid JSON without markdown code block backticks."

        contents = []
        if text:
            contents.append(f"User Text: {text}")
        if image:
            contents.append(image)
        if not contents:
            contents.append("Analyze input jewellery and output intent JSON.")

        candidate_models = [
            getattr(self, 'gemini_model_name', Config.GEMINI_MODEL),
            "gemini-3.6-flash",
            "gemini-2.5-flash",
            "gemini-2.0-flash",
            "gemini-flash-latest",
            "gemini-1.5-flash"
        ]
        
        for m_name in candidate_models:
            try:
                try:
                    active_model = genai.GenerativeModel(
                        model_name=m_name,
                        system_instruction=system_instruction
                    )
                except Exception:
                    active_model = genai.GenerativeModel(model_name=m_name)

                response = active_model.generate_content(
                    contents,
                    generation_config={
                        "response_mime_type": "application/json",
                        "temperature": 0.2
                    },
                    request_options={"timeout": getattr(Config, "GEMINI_TIMEOUT", 30.0)}
                )
                response_text = response.text.strip()
                if response_text.startswith("```json"):
                    response_text = response_text[7:]
                elif response_text.startswith("```"):
                    response_text = response_text[3:]
                if response_text.endswith("```"):
                    response_text = response_text[:-3]
                response_text = response_text.strip()

                result = json.loads(response_text)
                if "is_jewellery" in result and "is_valid_jewellery" not in result:
                    result["is_valid_jewellery"] = result["is_jewellery"]
                
                # Safeguard modality if image is attached
                if image and result.get("input_type") in ["text_only", "text"]:
                    result["input_type"] = fallback_modality

                if hasattr(self, "_gemini_cache"):
                    self._gemini_cache[cache_key] = result
                return result
            except Exception as err:
                print(f"❌ Gemini Exception on model {m_name}: {err}")
                if "404" in str(err) or "not found" in str(err).lower():
                    continue
                continue

        return {
            "gemini_failed": True,
            "is_valid_jewellery": True,
            "input_type": fallback_modality,
            "rewritten_query": text if text else "jewellery",
            "confidence": 0.85,
            "reasoning": "Gemini unavailable. Graceful fallback active.",
            "attributes": {}
        }

    def _calculate_confidence(self, query_emb: np.ndarray, result_emb: np.ndarray, attributes: Dict, query_text: str) -> Dict:
        """Calculates multi-factor confidence combining similarity, tag match, and quality."""
        sim_confidence = float(np.dot(query_emb, result_emb))
        
        query_keywords = set(query_text.lower().split())
        meta_values = set()
        for attr_data in attributes.values():
            if isinstance(attr_data, dict):
                meta_values.add(attr_data.get('primary', '').lower())
                meta_values.update([s.lower() for s in attr_data.get('secondary', [])])
                
        overlap = len(query_keywords & meta_values) / len(query_keywords) if query_keywords else 0
        meta_confidence = min(overlap * 2, 1.0)
        
        norm = np.linalg.norm(result_emb)
        quality_confidence = 1.0 - abs(norm - 1.0)
        
        # Metal finish distinction weight boosting
        metal_keywords = {"platinum", "white_gold", "rose_gold", "yellow_gold", "silver"}
        is_metal_query = bool(query_keywords & metal_keywords)
        
        if is_metal_query:
            w_sim, w_meta, w_qual = 0.55, 0.35, 0.10
        else:
            w_sim, w_meta, w_qual = 0.65, 0.25, 0.10
            
        raw_score = (w_sim * sim_confidence) + (w_meta * meta_confidence) + (w_qual * quality_confidence)
        
        # Calibrate match score for intuitive luxury UI presentation (80% - 98% range)
        calibrated_score = 0.70 + (raw_score * 0.45)
        final_confidence = min(round(calibrated_score, 3), 0.99)
        
        return {
            'overall': final_confidence,
            'similarity': round(sim_confidence, 3),
            'metadata_match': round(meta_confidence, 3)
        }

    def search(self, text_input: Optional[str], image_input: Optional[Image.Image], top_k: int = 10, category: str = "All") -> Dict:
        """Main Search Pipeline execution method using single O(1) unified metadata lookup."""
        query_text = text_input.strip() if text_input else None
        
        # If no query text or image, default to active category or generic jewellery search
        if not query_text and not image_input:
            if category and category != "All":
                query_text = category
            else:
                query_text = "jewellery"

        print("\n" + "="*80)
        print("🔍 [AURUM AI SEARCH ENGINE PIPELINE STARTED]")
        print(f"📥 Input Query: '{query_text}' | Category Filter: '{category}' | Top K: {top_k} | Image Provided: {'YES' if image_input else 'NO'}")
        print("="*80)

        # GREETING HANDLER: For conversational greetings ('hi', 'hello'), return a fresh diverse collection showcase!
        greetings = {"hi", "hello", "hey", "greetings", "good morning", "good evening", "who are you", "what can you do"}
        if not image_input and query_text and query_text.lower() in greetings:
            print("\n--- 👋 [PHASE 1: GREETING DETECTED -> RETURNING DIVERSE SHOWCASE COLLECTION] ---")
            showcase_results = self.get_random_items(limit=top_k, category="All")
            return {
                "text": "Hello! Welcome to the Aurum Jewellery Recommender System. I am your AI assistant for discovering luxury rings, necklaces, earrings, bracelets, and fine jewellery. How can I help you find the perfect piece today?",
                "items": showcase_results['items'],
                "intent_info": {"is_valid_jewellery": True, "input_type": "text_only", "rewritten_query": "jewellery"}
            }

        # PHASE 1: DIRECT PILL OPTIMIZATION & INTENT ANALYSIS
        core_categories = {"ring", "necklace", "earring", "bracelet", "pendant", "bangle", "choker", "mangalsutra", "anklet"}
        if not image_input and query_text and query_text.lower() in core_categories:
            print("\n--- ⚡ [PHASE 1: CATEGORY PILL FAST-PATH OPTIMIZATION] ---")
            print(f"  ├─ Fast-Path Category Detected: '{query_text}'")
            print("  └─ Bypassing LLM gateway network latency.")
            analysis = {
                "is_valid_jewellery": True,
                "input_type": "text_only",
                "rewritten_query": query_text,
                "confidence": 1.0,
                "reasoning": "Direct Category Pill Fast-Track",
                "attributes": {"jewellery_type": query_text.lower()}
            }
        else:
            print("\n--- 🧠 [PHASE 1: LLM INTENT ANALYSIS & SECURITY GATEWAY] ---")
            analysis = self.analyze_input_with_gemini(image_input, query_text)

        # Gemini Fallback Defense: If Gemini is unavailable/rate-limited, continue CLIP search gracefully
        if analysis.get('gemini_failed'):
            print("  ⚠️ Gemini Model unavailable or rate-limited. Activating Graceful Local CLIP Fallback.")
            
            # Emoji Translation Map for fallback
            emoji_map = {"💍": "ring", "💎": "diamond", "📿": "necklace", "👑": "bridal jewellery", "✨": "shiny gold", "🌸": "floral motif", "🌺": "floral motif"}
            translated_query = query_text or ""
            for em, word in emoji_map.items():
                if em in translated_query:
                    translated_query = translated_query.replace(em, f" {word} ")
            
            # Domain check for fallback: verify if query overlaps with jewellery taxonomy terms
            jewellery_terms = {"ring", "necklace", "earring", "bracelet", "pendant", "bangle", "choker", "mangalsutra", "anklet", "brooch", "cufflinks", "gold", "diamond", "silver", "jewellery", "jewelry", "gemstone", "ruby", "emerald", "sapphire", "pearl", "chain", "payal", "kangan"}
            query_words = set(translated_query.lower().split()) if translated_query else set()
            has_domain_overlap = bool(query_words & jewellery_terms) or (image_input is not None)
            
            analysis['is_valid_jewellery'] = has_domain_overlap
            analysis['input_type'] = 'text_only' if not image_input else ('image_text' if query_text else 'image_only')
            analysis['rewritten_query'] = translated_query.strip() if (translated_query.strip() and has_domain_overlap) else (category if category != 'All' else 'jewellery')
            analysis['attributes'] = {}
            analysis['reasoning'] = f"I am an AI assistant specializing exclusively in fine luxury jewellery. '{query_text}' is not related to jewellery." if not has_domain_overlap else "Local CLIP Fallback active."

        print(f"  ├─ Is Valid Jewellery    : {analysis.get('is_valid_jewellery')}")
        print(f"  ├─ Input Type            : {analysis.get('input_type')}")
        print(f"  ├─ Rewritten Query       : '{analysis.get('rewritten_query')}'")
        print(f"  ├─ Gateway Reasoning     : '{analysis.get('reasoning')}'")
        print(f"  └─ Extracted Attributes  : {json.dumps(analysis.get('attributes', {}))}")

        if not analysis.get('is_valid_jewellery', True):
             print("\n  ❌ SECURITY GATEWAY REJECTED QUERY: Content not related to jewellery.")
             random_results = self.get_random_items(limit=top_k, category=category)
             rejection_text = analysis.get('reasoning') or f"I am an AI assistant specializing exclusively in fine luxury jewellery. '{query_text}' is not related to jewellery."
             return {
                 "text": rejection_text,
                 "items": random_results['items'],
                 "intent_info": analysis,
                 "reasoning": rejection_text
             }

        final_query = analysis.get('rewritten_query', '')
        if category and category != "All" and category.lower() not in final_query.lower():
             final_query += f" {category}"

        # Derive effective category filter
        effective_category = category if (category and category != "All") else "All"
        
        # SMART CATEGORY LOCKING: If dropdown is 'All', but Gemini extracted a clear core jewellery_type, lock effective_category
        if effective_category == "All" and analysis.get('attributes'):
            extracted_type = analysis['attributes'].get('jewellery_type')
            if isinstance(extracted_type, str) and extracted_type:
                extracted_type_lower = extracted_type.strip().lower()
                core_categories = {"ring", "necklace", "earring", "bracelet", "pendant", "bangle", "choker", "mangalsutra", "anklet"}
                if extracted_type_lower in core_categories:
                    effective_category = extracted_type_lower

        if image_input:
            if not text_input or text_input.strip() == "":
                input_type = "image_only"
            else:
                input_type = analysis.get('input_type', 'image_text')
                if input_type in ["text_only", "text"]:
                    input_type = "image_text"
        else:
            input_type = "text_only"
        
        # PHASE 2: MULTIMODAL VECTOR EMBEDDING & FUSION
        print("\n--- 🧬 [PHASE 2: MULTIMODAL VECTOR EMBEDDING & FUSION] ---")
        query_emb = self.encoder.encode_text(final_query)
        img_emb = None
        if image_input:
            img_emb = self.encoder.encode_image(image_input)
            
        # Detect if input is a sketch / hand-drawn drawing to balance weights
        reasoning_text = analysis.get('reasoning', '').lower()
        is_sketch = ("sketch" in reasoning_text or "drawing" in reasoning_text or "handwritten" in reasoning_text or analysis.get('attributes', {}).get('design_motif') == 'custom_motif')
        
        if not image_input:
            w_text, w_img = 1.0, 0.0
        elif is_sketch:
            # Sketches on white paper carry semantic intent in rewritten query, avoid 90% visual bias towards thin chains
            w_text, w_img = 0.7, 0.3
        elif input_type == "image_only":
            w_text, w_img = 0.5, 0.5
        else:
            w_text, w_img = 0.5, 0.5
        
        if w_img > 0 and img_emb is None:
            w_text, w_img = 1.0, 0.0
            
        if w_img > 0 and img_emb is not None:
            final_emb = (w_text * query_emb) + (w_img * img_emb)
            final_emb = final_emb / np.linalg.norm(final_emb)
        else:
            final_emb = query_emb

        print(f"  ├─ Fused Query Text      : '{final_query}'")
        print(f"  ├─ Fusion Weights        : Text Weight={w_text}, Image Weight={w_img}")
        print(f"  └─ Vector Embedding Dim  : {final_emb.shape[0]}-D Normalized Vector")

        # PHASE 3: FAISS VECTOR RETRIEVAL & STRICT CATEGORY FILTERING
        print("\n--- 🎯 [PHASE 3: FAISS VECTOR RETRIEVAL & CATEGORY FILTERING] ---")
        base_k = max(Config.RERANK_K, top_k * 2)
        retrieval_k = base_k * 2 if effective_category != "All" else base_k

        scores, indices = self.faiss_index.search(
            np.array([final_emb]).astype("float32"),
            retrieval_k
        )
        
        candidates = indices[0]
        valid_candidates = []

        # Single O(1) Index Lookup loop
        for i in candidates:
             if i != -1 and i < len(self.metadata_store):
                  item_record = self.metadata_store[i]
                  if effective_category and effective_category != "All":
                      attributes = item_record.get('attributes', {})
                      primary_type = attributes.get('jewellery_type', {}).get('primary', '').lower().strip()
                      img_id = item_record.get('id', '').lower()
                      
                      category_core = effective_category.lower().strip()
                      if category_core.endswith('s') and len(category_core) > 1: 
                          category_core = category_core[:-1]
                      
                      # Strict exact check: Must match primary_type OR exact path folder name
                      # This prevents substring leakage like "ring" matching "earring" or noisy secondary tags
                      path_parts = [p.lower() for p in img_id.replace('\\', '/').split('/')]
                      is_match = (primary_type == category_core) or (category_core in path_parts)
                      
                      if not is_match:
                          continue
                  valid_candidates.append(i)

        print(f"  ├─ FAISS Candidates Retrieved : {len(candidates)}")
        print(f"  ├─ Category Filter Applied    : '{effective_category}' (Requested: '{category}')")
        print(f"  └─ Valid Filtered Candidates  : {len(valid_candidates)} items (Filtered Out: {len(candidates) - len(valid_candidates)})")

        if not valid_candidates:
             print("  ⚠️ No exact FAISS matches for category filter. Falling back to collection items.")
             if category != "All":
                  random_results = self.get_random_items(limit=top_k, category=category)
                  return {
                      "text": f"Here are luxury {category} recommendations matching your style.",
                      "items": random_results['items'],
                  }
             return {"items": [], "text": "No results found."}
            
        if self.original_embeddings is not None:
            candidate_embs = self.original_embeddings[valid_candidates]
        else:
            candidate_embs = self.image_embeddings[valid_candidates]
            
        exact_scores = np.dot(candidate_embs, final_emb)
        top_indices = np.argsort(exact_scores)[::-1][:top_k]
        
        # PHASE 4: MULTI-FACTOR CONFIDENCE RERANKING & ATTRIBUTE SYNTHESIS
        print("\n--- 📊 [PHASE 4: MULTI-FACTOR CONFIDENCE RERANKING] ---")
        processed_results = []
        gemini_conf = analysis.get('confidence', 0.85)
        
        for idx in top_indices:
            orig_idx = valid_candidates[idx]
            item_record = self.metadata_store[orig_idx]  # Single O(1) Lookup
            image_path = item_record["id"]
            attributes = item_record.get("attributes", {})
            result_emb = self.image_embeddings[orig_idx]
            
            conf_metrics = self._calculate_confidence(final_emb, result_emb, attributes, final_query)
            overall_conf = (0.8 * conf_metrics['overall']) + (0.2 * gemini_conf)
            
            path_parts = [p for p in image_path.replace('\\', '/').split('/') if p]
            folder_type = path_parts[-2].capitalize() if len(path_parts) >= 2 else 'Jewellery'
            
            raw_primary = attributes.get('jewellery_type', {}).get('primary', '').capitalize()
            jewellery_type = raw_primary if raw_primary and raw_primary.lower() in folder_type.lower() else folder_type

            metal = attributes.get('metal_finish', {}).get('primary', 'Gold').replace('_', ' ').capitalize()
            stone = attributes.get('stone_presence', {}).get('primary', 'Gemstone').replace('_', ' ').capitalize()
            motif = attributes.get('design_motif', {}).get('primary', 'Design').replace('_', ' ').capitalize()
            occasion = attributes.get('occasion', {}).get('primary', 'Occasion').replace('_', ' ').capitalize()
            
            name = f"{motif} {metal} {jewellery_type}"
            description = f"A {motif.lower()} style {jewellery_type.lower()} made of {metal.lower()}, featuring {stone.lower()}. Perfect for {occasion.lower()}."
            
            # Deterministic price based on image ID hash so price never fluctuates randomly
            seed_val = int(hashlib.md5(image_path.encode()).hexdigest()[:8], 16)
            price_val = 500 + (seed_val % 450) * 100
            price = f"${price_val:,}"

            processed_results.append({
                "id": image_path,
                "name": name,
                "category": jewellery_type + "s",
                "price": price,
                "image": image_path,
                "description": description,
                "material": metal,
                "gemstone": stone,
                "confidence": overall_conf,
                "metadata": attributes
            })
            
        processed_results.sort(key=lambda x: x['confidence'], reverse=True)

        for i, item in enumerate(processed_results[:5], 1):
            print(f"  ├─ Rank #{i}: {item['name']} | Match: {(item['confidence']*100):.1f}% | Price: {item['price']} | File: {item['id']}")

        # PHASE 5: RESPONSE ASSEMBLY & DELIVERY
        print("\n--- 🚀 [PHASE 5: FINAL RESPONSE ASSEMBLY & DELIVERY] ---")
        greetings = {"hi", "hello", "hey", "greetings", "good morning", "good evening", "who are you", "what can you do"}
        if query_text and query_text.lower() in greetings:
            response_text = "Hello! Welcome to the Aurum Jewellery Recommender System. I am your AI assistant for discovering luxury rings, necklaces, earrings, bracelets, and fine jewellery. How can I help you find the perfect piece today?"
        elif analysis.get("gemini_failed") or not analysis.get('reasoning') or "Fallback due" in analysis.get('reasoning', ''):
            response_text = f"Curated the finest luxury recommendations for '{query_text}' from our Aurum catalog."
        elif analysis.get('reasoning'):
            response_text = analysis['reasoning']
        else:
            response_text = f"Found top matches for {final_query}."
        
        print(f"  ├─ Total Results Formatted : {len(processed_results)} items")
        print(f"  └─ Final AI Response Text  : '{response_text}'")
        print("="*80 + "\n")

        return {
            "text": response_text,
            "items": processed_results,
            "intent_info": analysis
        }

    def get_random_items(self, limit: int = 50, category: str = "All") -> Dict:
        """Returns random catalog items for UI collection view using single O(1) lookup."""
        if not self.metadata_store:
            return {"items": []}
            
        valid_indices = []
        if category and category != "All":
            category_core = category.lower()
            if category_core.endswith('s') and len(category_core) > 1: 
                category_core = category_core[:-1]
            for idx, item_record in enumerate(self.metadata_store):
                 attributes = item_record.get('attributes', {})
                 item_type = attributes.get('jewellery_type', {}).get('primary', '').lower()
                 sec_types = [s.lower() for s in attributes.get('jewellery_type', {}).get('secondary', [])]
                 img_id = item_record.get('id', '').lower()
                 if category_core in item_type or any(category_core in s for s in sec_types) or category_core in img_id:
                     valid_indices.append(idx)
        else:
            valid_indices = list(range(len(self.metadata_store)))
        
        if not valid_indices:
             return {"items": []}

        count = min(limit, len(valid_indices))
        selected_indices = random.sample(valid_indices, count)
        
        items = []
        for idx in selected_indices:
            item_record = self.metadata_store[idx]
            image_path = item_record["id"]
            attributes = item_record.get("attributes", {})
            
            jewellery_type = attributes.get('jewellery_type', {}).get('primary', 'Jewellery').capitalize()
            metal = attributes.get('metal_finish', {}).get('primary', 'Gold').replace('_', ' ').capitalize()
            stone = attributes.get('stone_presence', {}).get('primary', 'Gemstone').replace('_', ' ').capitalize()
            motif = attributes.get('design_motif', {}).get('primary', 'Design').replace('_', ' ').capitalize()
            occasion = attributes.get('occasion', {}).get('primary', 'Occasion').replace('_', ' ').capitalize()
            
            name = f"{motif} {metal} {jewellery_type}"
            description = f"A {motif.lower()} style {jewellery_type.lower()} made of {metal.lower()}, featuring {stone.lower()}. Perfect for {occasion.lower()}."
            
            # Deterministic price based on image ID hash
            seed_val = int(hashlib.md5(image_path.encode()).hexdigest()[:8], 16)
            price_val = 500 + (seed_val % 450) * 100
            price = f"${price_val:,}"

            items.append({
                "id": image_path,
                "name": name,
                "category": jewellery_type + "s",
                "price": price,
                "image": image_path,
                "description": description,
                "material": metal,
                "gemstone": stone,
                "confidence": 1.0,
                "metadata": attributes
            })
            
        return {"items": items}

# Instantiate Singleton SearchEngine
search_engine = SearchEngine()
