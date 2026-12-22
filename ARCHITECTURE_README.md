# Backend Architecture & End-to-End System Flow: Aurum Recommender Engine

> **Document**: `ARCHITECTURE_README.md`  
> **Scope**: Modular FastAPI Backend (`backend/`)  
> **Dataset**: 490 images (`necklace`: 301, `ring`: 189) under `data/tanishq-jewellery-dataset/Jewellery_Data/`

---

## 1. Modular Backend Architecture

The backend is organized into focused single-responsibility modules orchestrated by `search_engine.py`:

| Module | Responsibility |
| :--- | :--- |
| `backend/config.py` | Centralizes paths, `CLIP_MODEL`, `DEVICE`, upload limits (`MAX_IMAGE_BYTES`, `MAX_IMAGE_DIMENSION`), `GEMINI_MODEL`, `GEMINI_TIMEOUT`, cache settings, and `FRONTEND_ORIGINS`. |
| `backend/gateway.py` | Manages a single reused Google Gemini `GenerativeModel` (`gemini-2.5-flash`), pre-loads `prompts/gemini_gateway_prompt.txt`, maintains a bounded TTL/LRU cache keyed by `sha256(image_bytes + normalized_text)`, and enforces `<= 12.0s` timeouts. |
| `backend/encoder.py` | `QueryEncoder` loads CLIP (`openai/clip-vit-base-patch32`), honors `Config.DEVICE` with safe CPU fallback, pads images to square (`_pad_to_square`), and outputs L2-normalized 512-dim embeddings. |
| `backend/retriever.py` | `CatalogRetriever` loads `jewellery_faiss.index` and `metadata.json`, normalizes IDs to POSIX `/`, skips redundant `image_embeddings.npy` when `IndexFlatIP` is active, pre-filters before dot-product scoring, and computes real catalog counts for `/api/filters`. |
| `backend/reranker.py` | Computes honest uninflated scores (`calculate_honest_score`), matches normalized multi-word phrases, ignores noisy `secondary` tags, assigns `score_label`, and deterministically hydrates `JewelleryItem` objects (`hydrate_item`). |
| `backend/search_engine.py` | Thin singleton orchestrator (`SearchEngine`) handling greeting/category fast-paths, `image_kind`-aware fusion weights, pre-filtered retrieval, and reranking. |
| `backend/schemas.py` | Pydantic models: `SearchRequest`, `JewelleryItem`, `SearchResponse`, `HealthResponse`, `FilterOption`, `FilterOptionsResponse`. |
| `backend/routes.py` | Sync `def` FastAPI router exposing `POST /api/search`, `POST /api/search/upload`, `GET /api/collection`, and `GET /api/filters`. |
| `backend/main.py` | ASGI entrypoint configuring logging, lifespan startup, strict CORS (`FRONTEND_ORIGINS`), static `/images` mount, and `GET /health`. |

---

## 2. Server Memory Topology on Startup

During FastAPI lifespan startup (`backend/main.py`), `search_engine.initialize()` loads:

```
===================================================================================
                       SERVER MEMORY TOPOLOGY ON STARTUP
===================================================================================

  [ GPU VRAM / CPU RAM ]
  └── QueryEncoder (backend/encoder.py)
      └── openai/clip-vit-base-patch32 (Text + Vision encoders)

  [ SYSTEM RAM ]
  ├── CatalogRetriever (backend/retriever.py)
  │   ├── FAISS Index (data/faiss_index/jewellery_faiss.index — IndexFlatIP)
  │   │   └── Vectors accessed directly via reconstruct() / reconstruct_batch();
  │   │       image_embeddings.npy is skipped when index is IndexFlatIP.
  │   └── Metadata Store (data/faiss_index/metadata.json)
  │       └── 490 records with POSIX '/' IDs aligned 1:1 with FAISS row indices.
  │
  └── GeminiGateway (backend/gateway.py)
      ├── Single reused GenerativeModel (default: gemini-2.5-flash)
      ├── Pre-loaded system prompt (backend/prompts/gemini_gateway_prompt.txt)
      └── Bounded TTL/LRU cache (default: 256 entries, 600s TTL, SHA-256 keyed)
===================================================================================
```

---

## 3. Request Ingestion & Validation (`backend/routes.py`)

All endpoints are synchronous `def` functions so FastAPI executes blocking PyTorch, FAISS, and Gemini calls in its threadpool without blocking the asyncio event loop.

Two search endpoints feed a shared `_execute_search()` helper:

1. **`POST /api/search`** (`application/json`)
   - Accepts `SearchRequest`: `{ query, image_data, limit (1..50), category, metal, stone, occasion }`.
   - If `image_data` (Base64) is provided, checks encoded length before decoding and validates raw bytes.
2. **`POST /api/search/upload`** (`multipart/form-data`)
   - Accepts `query`, `file` (`UploadFile`), `limit`, `category`, `metal`, `stone`, `occasion`.
   - Reads at most `MAX_IMAGE_BYTES + 1` bytes to enforce the size limit safely.

Validation (`_decode_and_validate_image_bytes`):
- Rejects payloads exceeding `Config.MAX_IMAGE_BYTES` (default **5 MB**) with HTTP `400`.
- Rejects images exceeding `Config.MAX_IMAGE_DIMENSION` (default **4096×4096**) with HTTP `400`.
- Re-raises `HTTPException` before catching unexpected `Exception` as HTTP `500`.

---

## 4. Google Gemini 2.5 Flash Intent Gateway (`backend/gateway.py`)

Before encoding vectors, `search_engine.py` applies two fast-paths:
- **Greeting fast-path**: Exact greetings (`"hi"`, `"hello"`, etc.) return a welcome message and random catalog items immediately.
- **Category-pill fast-path**: Bare category names (`"ring"`, `"necklace"`, etc.) skip Gemini latency completely.

Otherwise, input flows to `GeminiGateway.analyze()`:

- **Cache Lookup**: Computes `sha256(image_bytes + normalized_text)` and checks the bounded TTL/LRU cache.
- **Single Verified Model Call**: Sends text and/or image with `response_mime_type: "application/json"`, `temperature: 0.2`, and `timeout <= 12.0s`.
- **Fail-Open Fallback**: If Gemini is unconfigured, times out, or errors, returns a fallback dict with `gemini_failed: True` so local CLIP search continues smoothly.
- **Domain Gate**: If `is_valid_jewellery` is `False`, returns a rejection message and curated catalog items instead of running vector search.

The gateway classifies `image_kind` as one of: `"photo"`, `"sketch"`, or `"text_only"`.

---

## 5. `image_kind`-Aware Modality Fusion (`backend/search_engine.py`)

`compute_fusion_weights(has_image, has_text, image_kind)` selects `(w_text, w_img)`:

| Condition | `image_kind` | `w_text` | `w_img` | Behavior |
| :--- | :--- | :---: | :---: | :--- |
| No image or screenshot/document text | `text_only` | `1.00` | `0.00` | **`encode_image()` is skipped completely**; searches purely on OCR/query text. |
| Hand-drawn sketch / line art | `sketch` | `0.95` | `0.05` | Suppresses white-paper doodle noise while keeping a faint geometric cue. |
| Real photo (no text query) | `photo` | `0.25` | `0.75` | Visual similarity dominates, anchored by Gemini's canonical description. |
| Real photo + user text | `photo` | `0.55` | `0.45` | Text constraints slightly outweigh visual similarity for refinement queries. |

When `w_img > 0`, the weighted sum of `text_emb` and `img_emb` is L2-normalized to unit length before retrieval.

---

## 6. Pre-Filtered Retrieval (`backend/retriever.py`)

Instead of fetching a fixed top-40 slice and post-filtering (which can drop rare categories to zero results), `CatalogRetriever.retrieve()` **pre-filters** candidate indices across:
- `category` (matches singularized `jewellery_type` primary tag **or** ground-truth folder category)
- `metal` (matches primary `metal_finish`)
- `stone` (matches primary `stone_presence`)
- `occasion` (matches primary `occasion`)

Execution paths:
- **Unfiltered search**: Queries FAISS `IndexFlatIP` with `search_k = min(max(Config.RERANK_K, top_k * 2), total_candidates)`.
- **Filtered search**: Fetches only the matching candidate vectors via `reconstruct_batch()` / `reconstruct()` and scores exact dot products (`embs_arr @ q_vec`), returning the top `top_k` plus `total_candidates`.

---

## 7. Honest Multi-Factor Reranking & Hydration (`backend/reranker.py`)

For each retrieved candidate, `calculate_honest_score()` computes a value in `[0.0, 1.0]`:

- **Vector similarity (`sim_score`)**: Dot product clamped to `[0.0, 1.0]`.
- **Metadata overlap (`meta_score`)**: Ratio of normalized query terms (including canonical multi-word phrases like `"white gold"`, `"rose gold"`, `"yellow gold"`, `"two tone"`, `"antique finish"`) matching the item's `primary` tags or strong `raw_scores >= 0.20`. Noisy `secondary` labels are ignored.
- **Weights**:
  - Default queries: `0.75 * sim_score + 0.25 * meta_score`
  - Metal-focused queries: `0.65 * sim_score + 0.35 * meta_score`
- **No inflation & no placebo term**: Legacy `0.70 + raw * 0.45` inflation and unit-norm quality scoring have been removed.
- **Gateway blend**: `overall = 0.90 * metrics["overall"] + 0.10 * min(metrics["overall"], clamped_gateway_conf)` so gateway confidence never boosts weak matches.
- **Score labels**:
  - `>= 0.55` → `"Top Match"`
  - `>= 0.35` → `"Strong Match"`
  - `< 0.35` → `"Similar Style"`

`hydrate_item()` formats each result with normalized POSIX `/` paths for `id` and `image`, category/material/gemstone/occasion fields, and a deterministic MD5-seeded placeholder price (see Roadmap in [README.md](./README.md) for replacing with real SKU pricing).

---

## 8. Actual API Response Shape

### `POST /api/search` and `POST /api/search/upload` (`SearchResponse`)

```json
{
  "text": "Showing top matches for gold floral rings.",
  "items": [
    {
      "id": "Jewellery_Data/ring/ring_001.jpg",
      "name": "Floral Yellow Gold Ring",
      "category": "Rings",
      "price": "$2,400",
      "image": "Jewellery_Data/ring/ring_001.jpg",
      "description": "A floral style ring made of yellow gold, featuring diamond. Perfect for wedding.",
      "material": "Yellow Gold",
      "gemstone": "Diamond",
      "occasion": "Wedding",
      "confidence": 0.462,
      "score_label": "Strong Match",
      "metadata": { "...": "..." }
    }
  ],
  "intent_info": {
    "is_valid_jewellery": true,
    "input_type": "image_text",
    "image_kind": "photo",
    "rewritten_query": "floral yellow gold ring",
    "confidence": 0.9,
    "reasoning": "Showing top matches for gold floral rings.",
    "attributes": {}
  },
  "applied_filters": {
    "category": "All",
    "metal": "All",
    "stone": "All",
    "occasion": "All",
    "effective_category": "ring"
  },
  "total_candidates": 189
}
```

### `GET /api/filters` (`FilterOptionsResponse`)

Returns real counts computed from `metadata.json`:

```json
{
  "categories": [{ "value": "necklace", "label": "Necklace", "count": 301 }, { "value": "ring", "label": "Ring", "count": 189 }],
  "metals": [...],
  "stones": [...],
  "occasions": [...],
  "total_items": 490
}
```

### `GET /health` (`HealthResponse`)

```json
{
  "status": "ok",
  "ready": true,
  "encoder_ready": true,
  "index_ready": true,
  "gemini_ready": true,
  "total_items": 490
}
```
