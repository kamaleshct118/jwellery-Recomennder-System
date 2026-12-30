# Backend Architecture & End-to-End System Flow: Aurum v2

> **Document**: `ARCHITECTURE_README.md`  
> **Scope**: Modular FastAPI Backend (`backend/`)  
> **Version**: `2.0.0`  
> **Catalog**: 486 unique indexed images (`necklace`: 297, `ring`: 189) from 490 raw files under `data/tanishq-jewellery-dataset/Jewellery_Data/` (4 SHA-256 duplicates skipped)

---

## 0. High-Level End-to-End Pipeline Flow

```mermaid
flowchart LR
    subgraph Build["Offline Build (build_faiss_index.py)"]
        D["490 Raw Images"] --> S["SHA-256 Dedupe -> 486 Unique"]
        S --> E["FashionSigLIP 768-D + Prompt Ensemble"]
        E --> F["jewellery_faiss.index (IndexFlatIP)"]
        E --> M["metadata.json (0.73 MB)"]
    end

    subgraph Runtime["FastAPI Runtime (main.py -> routes.py -> search_engine.py)"]
        Req["Client Request (JSON / Multipart)"] --> MW["GZip · CORS · 10 MB Guard · Request-ID"]
        MW --> Fast{"Fast-Path?"}
        Fast -->|"Greeting"| Show["Curated Showcase"]
        Fast -->|"Category Pill"| Enc["encoder.py (768-D L2-Normalized)"]
        Fast -->|"Free Text / Image / Sketch"| GW["gateway.py (Gemini Flash-Lite + TTL Cache)"]
        GW --> Fuse["image_kind Fusion (text_only / sketch / photo)"]
        Fuse --> Enc
        Enc --> Ret["retriever.py (Pre-Filter + Dot Product)"]
        Ret -->|"0 hits"| Rel["Relax: occasion -> stone -> metal"]
        Rel --> Rank["reranker.py (Honest Score + Boosts + MMR 0.80)"]
        Ret --> Rank
        Rank --> Out["SearchResponse JSON + /images"]
        Show --> Out
    end

    F -.-> Ret
    M -.-> Ret
```

---

## 1. Modular Backend Architecture

The backend is organized into focused single-responsibility modules orchestrated by `search_engine.py`:

| Module | Responsibility |
| :--- | :--- |
| `backend/config.py` | Centralizes env-overridable paths, `EMBEDDING_MODEL` (`Marqo/marqo-fashionSigLIP`, 768-D), `EMBEDDING_BACKEND` (`auto` / `open_clip` / `transformers_clip`), `DEVICE`, limits (`MAX_TOP_K = 30`, `MAX_IMAGE_BYTES = 5 MB`, `MAX_REQUEST_BYTES = 10 MB`, `MAX_IMAGE_DIMENSION = 4096`), `GEMINI_MODEL` (`gemini-flash-lite-latest`), `GEMINI_TIMEOUT`, TTL cache settings, and `FRONTEND_ORIGINS`. |
| `backend/gateway.py` | Manages a single reused Google Gemini `GenerativeModel` (`gemini-flash-lite-latest`), pre-loads `prompts/gemini_gateway_prompt.txt`, maintains a bounded TTL/LRU cache keyed by `sha256(image_bytes + normalized_text)`, wraps user text in `<user_query>` delimiters, allow-lists attributes against `ALLOWED_TAXONOMY`, sanitizes output text, and enforces `<= 12.0s` timeouts. |
| `backend/encoder.py` | Unified `QueryEncoder` defaulting to `Marqo/marqo-fashionSigLIP` (768-D, ViT-B/16, `14×14 = 196` patches) via `open_clip`, with `transformers` CLIP (`openai/clip-vit-base-patch32`, 512-D) fallback. Honors `Config.DEVICE` with safe CPU fallback, pads images to square (`_pad_to_square`), and outputs L2-normalized embeddings. |
| `backend/retriever.py` | `CatalogRetriever` loads `jewellery_faiss.index` and `metadata.json`, normalizes IDs to POSIX `/`, skips redundant `image_embeddings.npy` when `IndexFlatIP` is active, pre-filters before dot-product scoring, and computes real catalog counts for `/api/filters`. |
| `backend/reranker.py` | Computes honest uninflated scores (`calculate_honest_score`), matches normalized multi-word phrases, ignores noisy `secondary` tags, applies soft LLM attribute boosts (`compute_soft_attribute_boost`) with synonym groups, diversifies results via **MMR (`λ = 0.80`)**, assigns `score_label`, and deterministically hydrates `JewelleryItem` objects (`hydrate_item`). |
| `backend/search_engine.py` | Thin singleton orchestrator (`SearchEngine`) handling startup embedding-dimension guard (`503` on mismatch), greeting/category fast-paths, `image_kind`-aware fusion weights, pre-filtered retrieval with graceful filter relaxation (`occasion → stone → metal`), concierge tone guard, and reranking. |
| `backend/schemas.py` | Pydantic models: `SearchRequest`, `JewelleryItem`, `SearchResponse`, `HealthResponse`, `FilterOption`, `FilterOptionsResponse`. |
| `backend/routes.py` | Sync `def` FastAPI router exposing `POST /api/search`, `POST /api/search/upload`, `GET /api/collection`, and `GET /api/filters`. |
| `backend/main.py` | ASGI entrypoint configuring logging, lifespan startup, `GZipMiddleware`, early `Content-Length` guard (`413` over `10 MB`), `X-Request-ID` / latency / security headers middleware, strict CORS (`FRONTEND_ORIGINS`), static `/images` mount, and `GET /health`. |

---

## 2. Server Memory Topology on Startup

During FastAPI lifespan startup (`backend/main.py`), `search_engine.initialize()` loads:

```text
===================================================================================
                       SERVER MEMORY TOPOLOGY ON STARTUP
===================================================================================

  [ GPU VRAM / CPU RAM ]
  └── QueryEncoder (backend/encoder.py)
      └── Marqo/marqo-fashionSigLIP (768-D ViT-B/16 via open_clip; CLIP fallback)

  [ SYSTEM RAM ]
  ├── CatalogRetriever (backend/retriever.py)
  │   ├── FAISS Index (data/faiss_index/jewellery_faiss.index — IndexFlatIP, 768-D)
  │   │   └── Vectors accessed directly via reconstruct() / reconstruct_batch();
  │   │       image_embeddings.npy is skipped when index is IndexFlatIP.
  │   └── Metadata Store (data/faiss_index/metadata.json)
  │       └── 486 unique records with POSIX '/' IDs aligned 1:1 with FAISS rows.
  │
  └── GeminiGateway (backend/gateway.py)
      ├── Single reused GenerativeModel (default: gemini-flash-lite-latest)
      ├── Pre-loaded system prompt (backend/prompts/gemini_gateway_prompt.txt)
      └── Bounded TTL/LRU cache (default: 256 entries, 600s TTL, SHA-256 keyed)

  [ STARTUP DIMENSION GUARD ]
  └── check_embedding_dimension_match(encoder, retriever)
      └── Returns HTTP 503 if encoder dim != FAISS index dim.
===================================================================================
```

---

## 3. Request Ingestion & Validation (`backend/routes.py`, `backend/main.py`)

All route handlers are synchronous `def` functions so FastAPI executes blocking PyTorch, FAISS, and Gemini calls in its threadpool without blocking the asyncio event loop.

Two search endpoints feed a shared `_execute_search()` helper:

1. **`POST /api/search`** (`application/json`)
   - Accepts `SearchRequest`: `{ query, image_data, limit (1..30), category, metal, stone, occasion }`.
   - If `image_data` (Base64) is provided, checks encoded length before decoding and validates raw bytes.
2. **`POST /api/search/upload`** (`multipart/form-data`)
   - Accepts `query`, `file` (`UploadFile`), `limit (1..30)`, `category`, `metal`, `stone`, `occasion`.
   - Reads at most `MAX_IMAGE_BYTES + 1` bytes to enforce the size limit safely.

Validation & middleware guards:
- Early `Content-Length` check rejects requests larger than `Config.MAX_REQUEST_BYTES` (**10 MB**) with HTTP `413`.
- Rejects queries longer than `MAX_QUERY_LENGTH` (**500 characters**) with HTTP `400`.
- Rejects images exceeding `Config.MAX_IMAGE_BYTES` (**5 MB**) or `Config.MAX_IMAGE_DIMENSION` (**4096×4096**) with HTTP `400`.
- Re-raises `HTTPException` before catching unexpected `Exception` as HTTP `500`.
- Adds `X-Request-ID`, `X-Process-Time-Ms`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer` headers; compresses responses `>= 1 KB` with `GZipMiddleware`.

---

## 4. Intent & Security Gateway (`backend/gateway.py`)

Before calling the LLM, `search_engine.py` applies two fast-paths:
- **Greeting fast-path**: Exact greetings (`"hi"`, `"hello"`, etc.) return a welcome message and random catalog items immediately.
- **Category-pill fast-path**: Bare category names (`"ring"`, `"necklace"`, etc.) skip Gemini latency completely.

Otherwise, input flows to `GeminiGateway.analyze()`:
- **Cache Lookup**: Computes `sha256(image_bytes + normalized_text)` and checks the bounded TTL/LRU cache.
- **Prompt Injection Defense**: Wraps user text in `<user_query>` delimiters (neutralizing nested tags) and treats text inside uploaded image pixels strictly as visual content.
- **Single Verified Model Call**: Sends text and/or image using `gemini-flash-lite-latest` with `response_mime_type: "application/json"`, `temperature: 0.2`, and `timeout <= 12.0s`.
- **Output Sanitization & Allow-Listing**: Validates extracted attributes strictly against `ALLOWED_TAXONOMY`, strips control chars / angle brackets, and caps output lengths (`rewritten_query <= 120`, `reasoning <= 400`).
- **Fail-Open Fallback**: If Gemini is unconfigured, times out, or errors, returns a fallback dict with `gemini_failed: True` so local vector search continues smoothly.
- **Domain Gate**: If `is_valid_jewellery` is `False`, returns a rejection message and curated catalog items instead of running vector search.

The gateway classifies `image_kind` as `"photo"`, `"sketch"`, or `"text_only"`.

---

## 5. `image_kind`-Aware Modality Fusion (`backend/search_engine.py`)

`compute_fusion_weights(has_image, has_text, image_kind, is_generic_fallback_text)` selects `(w_text, w_img)`:

| Condition | `image_kind` | `w_text` | `w_img` | Behavior |
| :--- | :--- | :---: | :---: | :--- |
| No image or screenshot/document text | `text_only` | `1.00` | `0.00` | **`encode_image()` is skipped completely**; searches purely on OCR/query text. |
| Hand-drawn sketch / line art | `sketch` | `0.95` | `0.05` | Suppresses white-paper doodle noise while keeping a faint geometric cue. |
| Real photo (no text, generic fallback) | `photo` | `0.00` | `1.00` | **Skips text encoding** so `"jewellery"` never dilutes the photo vector. |
| Real photo (no text query) | `photo` | `0.25` | `0.75` | Visual similarity dominates, anchored by the canonical description. |
| Real photo + user text | `photo` | `0.55` | `0.45` | Text constraints slightly outweigh visual similarity for refinement queries. |

When both weights are non-zero, the weighted sum of `text_emb` and `img_emb` is L2-normalized to unit length before retrieval.

---

## 6. Pre-Filtered Retrieval & Graceful Relaxation (`backend/retriever.py`, `backend/search_engine.py`)

`CatalogRetriever.retrieve()` **pre-filters** candidate indices before dot-product scoring across:
- `category` (singularized `jewellery_type` primary tag **or** ground-truth folder category)
- `metal` (primary `metal_finish`)
- `stone` (primary `stone_presence`)
- `occasion` (primary `occasion`)

Execution paths:
- **Unfiltered search**: Queries FAISS `IndexFlatIP` directly.
- **Filtered search**: Fetches only matching candidate vectors via `reconstruct_batch()` / `reconstruct()` and scores exact dot products (`embs_arr @ q_vec`).
- **Retrieval pool for MMR**: Fetches up to `min(max(top_k * 2, top_k), MAX_TOP_K * 2)` candidates so MMR diversity has a wider pool to choose from.
- **Graceful relaxation**: If active filters yield 0 candidates, relaxes filters one at a time in order **`occasion → stone → metal`** (keeping `category` locked) and notes the relaxed fields in `applied_filters.relaxed`.

---

## 7. Honest Multi-Factor Reranking, Soft Boosts & MMR (`backend/reranker.py`)

For each retrieved candidate, `calculate_honest_score()` computes a value in `[0.0, 1.0]`:
- **Vector similarity (`sim_score`)**: Dot product clamped to `[0.0, 1.0]`.
- **Metadata overlap (`meta_score`)**: Ratio of normalized query terms (including multi-word phrases like `"white gold"`, `"rose gold"`, `"yellow gold"`, `"two tone"`, `"antique finish"`) matching the item's `primary` tags, high-confidence `keywords`, or strong `raw_scores >= 0.20`. Noisy `secondary` labels are ignored.
- **Weights**: `0.75 * sim_score + 0.25 * meta_score` (default) or `0.65 * sim_score + 0.35 * meta_score` (metal-focused queries).
- **Soft attribute boosts**: Adds up to `MAX_SOFT_BOOST = 0.15` for LLM-extracted intent attributes (`+0.05` exact match, `+0.025` synonym group match such as `white gold ↔ platinum ↔ silver` or `bridal ↔ festive ↔ traditional`).
- **Gateway blend**: `overall = 0.90 * base_score + 0.10 * min(base_score, clamped_gateway_conf)` so gateway confidence never inflates weak matches.
- **MMR diversity (`apply_mmr_diversity`, `λ = 0.80`)**: Re-ranks the top pool with 80% relevance / 20% visual diversity to reduce near-duplicate shots.
- **Score labels**: `>= 0.55` → `"Top Match"`, `>= 0.35` → `"Strong Match"`, `< 0.35` → `"Similar Style"`.

> **Known v2.1 audit note:** See [`MODEL_EVALUATION.md`](./MODEL_EVALUATION.md) for benchmark findings on `KEYWORD_MIN_CONFIDENCE = 0.25` over-tagging and the `>= 0.35` `"Strong Match"` threshold relative to SigLIP's raw text-only cosine ceiling.

---

## 8. Actual API Response Shape

### `POST /api/search` and `POST /api/search/upload` (`SearchResponse`)

```json
{
  "text": "Showing top matches for gold floral rings.",
  "items": [
    {
      "id": "data/tanishq-jewellery-dataset/Jewellery_Data/ring/ring_1.jpg",
      "name": "Floral Yellow Gold Ring",
      "category": "Rings",
      "price": "$2,400",
      "image": "data/tanishq-jewellery-dataset/Jewellery_Data/ring/ring_1.jpg",
      "description": "A floral style ring made of yellow gold, featuring diamond. Perfect for bridal.",
      "material": "Yellow Gold",
      "gemstone": "Diamond",
      "occasion": "Bridal",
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
  "categories": [
    { "value": "necklace", "label": "Necklace", "count": 297 },
    { "value": "ring", "label": "Ring", "count": 189 }
  ],
  "metals": [...],
  "stones": [...],
  "occasions": [...],
  "total_items": 486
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
  "total_items": 486
}
```
