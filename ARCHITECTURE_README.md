# Backend Architecture & End-to-End System Flow: Aurum Recommender Engine

> **Document Identifier**: `ARCHITECTURE_README.md`  
> **Focus**: Developer System Reference (Backend Operations Only)  
> **Note**: Complex math formulas have been removed in favor of intuitive, step-by-step visual flows.

---

## 1. System Memory & Startup State

Before any search happens, the server initializes state in RAM and VRAM during startup (`backend/main.py`).

```
===================================================================================
                       SERVER MEMORY TOPOLOGY ON STARTUP
===================================================================================

  [ GPU VRAM / CPU RAM ]
  └── CLIP Neural Network Model (openai/clip-vit-base-patch32)
      ├── Text Encoder Weights  (~300 MB)
      └── Vision Encoder Weights (~300 MB)

  [ SYSTEM RAM ]
  ├── 1. FAISS Index (jewellery_faiss.index)
  │      └── Pre-computed vector graph for fast nearest-neighbor search.
  │
  ├── 2. Dense Vector Array (image_embeddings.npy)
  │      └── Full raw numerical matrix used for exact re-ranking.
  │
  └── 3. Unified Metadata Array (data/faiss_index/metadata.json)
         └── Product details catalog & taxonomy tags (indexed O(1) by vector row position).
===================================================================================
```

---

## 2. Ingestion Boundary & Payload Decoding

When a request arrives at `POST /api/search` (`backend/api/endpoints.py`), the raw payload is ingested and sanitized.

```
                  [ STEP 1: INCOMING REQUEST PAYLOAD ]
                                   │
                                   ▼
        +----------------------------------------------------+
        |  Raw JSON Payload:                                 |
        |  - query: "gold ring with ruby" (text or empty)    |
        |  - image_base64: "data:image/..." (base64 or null) |
        |  - category: "Rings" (optional filter)             |
        |  - top_k: 20 (number of results requested)         |
        +----------------------------------------------------+
                                   │
                                   ▼
                  [ STEP 2: IMAGE DECODING PROCESS ]
                                   │
            ┌──────────────────────┴──────────────────────┐
            │ Is image_base64 string present?              │
            └──────────────────────┬──────────────────────┘
                   │                                │
                  YES                               NO
                   │                                │
                   ▼                                ▼
       1. Strip "data:image/..." header    Keep image object = None
       2. Decode Base64 into raw bytes     Proceed with text query
       3. Convert bytes to PIL Image (RGB)
```

---

## 3. Step 3.7 Flash Intent Normalization & Validation Gate

The raw input passes into `SearchEngine.analyze_input_with_gemini()` (`backend/search_engine.py`) to clean the text and classify the user's intent using **Step 3.7 Flash (NVIDIA API)**.

```
                           [ INPUT DATA ]
               (Decoded PIL Image + Raw Text String)
                                 │
                                 ▼
                 [ STEP 3.7 FLASH (NVIDIA API) LLM ]
                      (Acts as Cognitive Router)
                                 │
                 ┌───────────────┴───────────────┐
                 │                               │
                 ▼                               ▼
       [ INVALID JEWELLERY ]           [ VALID JEWELLERY ]
       - Non-jewellery image           - Confirmed jewellery item
       - Quota error / API fail        - Subjective words removed
                 │                               │
                 ▼                               ▼
       [ FALLBACK ENGINE ]             [ CLEAN INTENT OUTPUT ]
       Returns random catalog          - is_valid: True
       items to prevent crashes        - input_type: Classification
                                       - rewritten_query: Clean string
```

### What Step 3.7 Flash cleans and outputs:
- **Removes subjective adjectives**: Converts *"I want an elegant, super shiny ring"* $\rightarrow$ *"Gold ring"*.
- **Classifies Modality Type**:
  - `text_only` (User typed text, uploaded no image).
  - `image_only` (User uploaded an image, typed no text).
  - `image_text` (User provided both an image AND text).

---

## 4. The 3 Modality Execution Paths

Depending on Gemini's classification, the system routes execution down one of three visual flow paths:

```
===================================================================================
                       PATH A: TEXT ONLY SEARCH
===================================================================================
  [User Text] ──► [CLIP Text Encoder] ──► [100% Weight on Text Vector] ──► [Search]
===================================================================================

===================================================================================
                       PATH B: IMAGE ONLY SEARCH
===================================================================================
  [User Image] ──► [CLIP Vision Encoder] ──► [70% Weight on Image Vector] ──┐
                                             [30% Weight on Gemini Text]   ──┴─► [Search]
===================================================================================

===================================================================================
                       PATH C: HYBRID SEARCH (IMAGE + TEXT)
===================================================================================
  [User Text]  ──► [CLIP Text Encoder]   ──► [60% Weight on Text Vector]  ──┐
  [User Image] ──► [CLIP Vision Encoder] ──► [40% Weight on Image Vector] ──┴─► [Search]
===================================================================================
```

---

## 5. Converting Data into Vectors & Blending Them

The `QueryEncoder` inside `backend/services/search_engine.py` converts text and images into numerical vectors (list of 512 numbers) and blends them together.

```
   [ Clean Text String ]                        [ PIL Image Object ]
             │                                           │
             ▼                                           ▼
  [ CLIP Text Tokenizer ]                     [ CLIP Vision Processor ]
  (Converts words to numbers)                 (Resizes & crops image)
             │                                           │
             ▼                                           ▼
  [ CLIP Text Neural Model ]                  [ CLIP Vision Neural Model ]
             │                                           │
             ▼                                           ▼
    [ Text Vector: 512 numbers ]               [ Image Vector: 512 numbers ]
             │                                           │
             └─────────────────────┬─────────────────────┘
                                   │
                                   ▼
                      [ VECTOR FUSION & BALANCING ]
                                   │
  1. Multiply Text Vector by its weight (e.g., 0.6)
  2. Multiply Image Vector by its weight (e.g., 0.4)
  3. Add the two vectors together number-by-number.
  4. Normalize length: Scale vector so its total length equals 1.0
                                   │
                                   ▼
                  [ FINAL SEARCH VECTOR (512 numbers) ]
```

---

## 6. Vector Database Retrieval (FAISS)

The single blended vector is sent to the FAISS index sitting in system RAM.

```
               [ FINAL SEARCH VECTOR (512 numbers) ]
                                 │
                                 ▼
                     [ FAISS SEARCH ENGINE ]
         (Compares query vector against all catalog items in RAM)
                                 │
                                 ▼
                 [ TOP CANDIDATE RETRIEVAL ]
         Retrieves the top 40 closest matching product IDs
```

---

## 7. Post-Processing & Filtering (The 2-Layer Pass)

After FAISS returns the top 40 items, the backend runs a two-layer refinement process to clean up the results.

```
                   [ 40 FAISS CANDIDATE PRODUCTS ]
                                  │
                                  ▼
 =======================================================================
  LAYER 1: CATEGORY HARD FILTERING
 =======================================================================
  Did the user request a specific category (e.g., "Rings")?
  
  ├─► NO: Keep all 40 candidates.
  │
  └─► YES: Check each product's metadata category.
           - Fix trailing 's' (e.g., "Rings" -> matches "Ring").
           - Keep product if category matches.
           - Throw away product if it doesn't match (e.g., discard Necklaces).
                                  │
                                  ▼
 =======================================================================
  LAYER 2: EXACT RE-RANKING & CONFIDENCE SCORING
 =======================================================================
  For each remaining product, calculate a final Confidence Score:

  1. Visual Match Score (50% weight):
     Exact similarity between query vector and candidate product vector.

  2. Word Match Score (30% weight):
     Percentage of words in user's query that appear in product's metadata tags.

  3. Image Quality Score (20% weight):
     Ensures vector clarity.

  Combine scores into a single final match percentage (e.g., 94% match).
```

---

## 8. Product Hydration & JSON Output

The final ordered list of winning products is packaged with full catalog metadata and sent back to the client.

```
                 [ TOP RANKED PRODUCT INDEXES ]
                               │
                               ▼
                [ METADATA LOOKUP (JSON MAP) ]
     (Pulls product name, price, description, and image URL)
                               │
                               ▼
             [ FINAL JSON RESPONSE TO API CLIENT ]

  {
    "status": "success",
    "query_type": "image_text",
    "rewritten_query": "gold ring with ruby",
    "total_results": 20,
    "results": [
      {
        "id": "item_10024",
        "name": "Gold Ruby Ring",
        "price": 45000,
        "image_url": "/api/images/item_10024.jpg",
        "confidence": 0.94,
        "category": "Ring"
      },
      ...
    ]
  }
```

---

## 9. Key Edge Cases Solved in Backend Code

1. **Category Pluralization Fix**:  
   If user selects `"Rings"`, but metadata stores `"Ring"`, the code strips trailing `'s'` (`"Rings".rstrip('s')`), preventing zero-result bugs.

2. **HuggingFace Version Fallback**:  
   If the installed `CLIPModel` version lacks `.get_text_features()`, the code automatically falls back to manual projection layers to prevent server crashes.

3. **Step 3.7 Flash API Error Protection**:  
   If Step 3.7 Flash API limits are hit or network drops, the backend catches the error and serves random valid catalog products instead of returning a 500 server error.

4. **Vector Length Scaling**:  
   Blending text and image vectors changes vector length. The backend automatically re-normalizes the length back to `1.0` so similarity scores remain accurate.
