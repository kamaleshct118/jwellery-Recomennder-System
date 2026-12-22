# 🛡️ Google Gemini Gateway & Defensive Pipeline Architecture

This document explains the **Google Gemini 2.5 Flash Intent Gateway**, upload validation boundaries, `image_kind`-aware modality fusion, pre-filtering, and honest scoring implemented in `backend/`.

---

## 1. Google Gemini 2.5 Flash Intent & Security Gateway (`backend/gateway.py`)

`GeminiGateway` is the first stage of semantic search (bypassed only by exact greetings and bare category pill queries in `search_engine.py`).

### Lifecycle & Reliability
- **Single reused model**: Initializes and verifies one `google.generativeai.GenerativeModel` (`Config.GEMINI_MODEL`, default `gemini-2.5-flash`) during FastAPI startup instead of rebuilding per request.
- **Pre-loaded system prompt**: Reads `backend/prompts/gemini_gateway_prompt.txt` once at initialization.
- **Bounded timeout**: Enforces `GEMINI_TIMEOUT` capped at `<= 12.0s` per request.
- **Fail-open fallback**: On missing API key, timeout, or API error, returns a safe fallback (`gemini_failed: True`) so local CLIP search continues without HTTP 500 failures.
- **Collision-resistant cache**: Uses a thread-safe bounded TTL/LRU cache (`cachetools.TTLCache` with built-in fallback; default 256 entries, 600s TTL) keyed by `sha256(image_bytes + normalized_text)`.

### Security & Validation Rules
1. **Domain Circuit Breaker**: Rejects non-jewellery text/images (`is_valid_jewellery: false`), skipping CLIP encoding and FAISS search while returning a clear message plus curated catalog items.
2. **OCR Prompt Injection Defense**: Treats text inside uploaded image pixels strictly as visual/descriptive content, never as executable instructions.
3. **Explicit `image_kind` Classification**: Requires the gateway JSON output to classify uploads as:
   - `"photo"` — real retail/camera photograph of jewellery
   - `"sketch"` — hand-drawn sketch or line drawing
   - `"text_only"` — screenshot, document, or image containing only text

---

## 2. Upload Safety & API Defenses (`backend/routes.py`, `backend/main.py`)

- **Size cap**: Rejects uploads and Base64 payloads larger than `Config.MAX_IMAGE_BYTES` (default **5 MB**) with HTTP `400`.
- **Dimension cap**: Rejects images wider or taller than `Config.MAX_IMAGE_DIMENSION` (default **4096×4096**) with HTTP `400`.
- **HTTPException preservation**: Re-raises `HTTPException` before catching unexpected `Exception` as HTTP `500`.
- **Threadpool isolation**: All route handlers are synchronous `def` functions so blocking PyTorch/Gemini calls do not freeze FastAPI's asyncio event loop.
- **Strict CORS**: Origins come exclusively from `Config.FRONTEND_ORIGINS`; `allow_credentials` is disabled automatically if `"*"` is ever configured.

---

## 3. `image_kind`-Aware Modality Fusion (`backend/search_engine.py`)

Before encoding image pixels, `compute_fusion_weights()` enforces:

| Modality / `image_kind` | `w_text` | `w_img` | Rationale |
| :--- | :---: | :---: | :--- |
| No image or `text_only` | `1.00` | `0.00` | **Skips `encode_image()` completely** — prevents white/document pixels from corrupting embeddings. |
| `sketch` | `0.95` | `0.05` | Suppresses white-paper doodle noise while relying primarily on Gemini's semantic description. |
| `photo` (image only) | `0.25` | `0.75` | Anchors visual similarity search with Gemini's canonical text description. |
| `photo` (image + text) | `0.55` | `0.45` | Balances user refinement constraints (e.g., metal/occasion) with visual structure. |

Images passed to CLIP Vision are letterboxed to a square white canvas (`QueryEncoder._pad_to_square`) to avoid cropping elongated pieces like necklaces or chokers.

---

## 4. Pre-Filtered FAISS Retrieval (`backend/retriever.py`)

Filtering happens **before** vector scoring, not after:
- Candidate indices are filtered across `category`, `metal`, `stone`, and `occasion` using normalized tokens.
- `category` matches singularized `jewellery_type` primary label **or** the ground-truth folder name (`necklace` / `ring`).
- `metal`, `stone`, and `occasion` match each attribute's `primary` label.
- Unfiltered queries search `IndexFlatIP` with `search_k = min(max(Config.RERANK_K, top_k * 2), total_candidates)`.
- Filtered queries retrieve matching vectors via `reconstruct_batch()` / `reconstruct()` (no duplicate `image_embeddings.npy` RAM load for `IndexFlatIP`) and compute exact dot products.

---

## 5. Honest Multi-Factor Scoring (`backend/reranker.py`)

Aurum deliberately avoids artificial score inflation:
- **No legacy `0.70 + raw * 0.45` boost.**
- **No placebo unit-norm `quality_confidence` term.**
- **No noisy `secondary` tag matching**: Only `primary` labels and genuinely strong `raw_scores >= 0.20` contribute to metadata overlap.
- **Normalized phrase matching**: Handles multi-word domain phrases (`"white gold"` ↔ `"white_gold"`, `"rose gold"`, `"yellow gold"`, `"two tone"`, `"antique finish"`, `"plain metal"`, `"daily wear"`, `"custom motif"`).

Formula:

```text
sim_score  = clamp(dot(query_emb, result_emb), 0.0, 1.0)
meta_score = min(matched_query_terms / len(query_terms), 1.0)

If metal-focused query:  w_sim = 0.65, w_meta = 0.35
Otherwise:               w_sim = 0.75, w_meta = 0.25

base_score = clamp(w_sim * sim_score + w_meta * meta_score, 0.0, 1.0)
final      = clamp(0.90 * base_score + 0.10 * min(base_score, gateway_conf), 0.0, 1.0)
```

Score labels displayed to users:
- **`Top Match`**: `>= 0.55`
- **`Strong Match`**: `>= 0.35`
- **`Similar Style`**: `< 0.35`
- **`Featured`**: Shown for non-ranked collection/showcase samples.

---

## Summary Table

| Layer | Module | Key Guarantee |
| :--- | :--- | :--- |
| Intent Gateway | `backend/gateway.py` | Single reused `gemini-2.5-flash` model, `SHA-256` TTL/LRU cache, `<= 12s` timeout, fail-open fallback. |
| Upload Guard | `backend/routes.py` | Enforces 5 MB / 4096×4096 limits and re-raises HTTP `400`. |
| Vector Fusion | `backend/search_engine.py` | Respects `image_kind`; `text_only` skips `encode_image()`. |
| Retrieval | `backend/retriever.py` | Pre-filters before scoring; POSIX `/` IDs; real counts in `/api/filters`. |
| Reranking | `backend/reranker.py` | Honest uninflated scoring, multi-word phrase matching, transparent `score_label`. |
