# Gateway & Defensive Pipeline Architecture (Aurum v2)

This document explains the **Google Gemini intent & security gateway** (`gemini-flash-lite-latest`), request/upload safety boundaries, `image_kind`-aware modality fusion, pre-filtering with graceful relaxation, and honest MMR-diversified scoring implemented in `backend/`.

---

## 1. Intent & Security Gateway (`backend/gateway.py`)

`GeminiGateway` is the first stage of semantic search (bypassed only by exact greetings and bare category pill queries in `search_engine.py`).

### Lifecycle & Reliability
- **Single reused model**: Initializes and verifies one `google.generativeai.GenerativeModel` (`Config.GEMINI_MODEL`, default **`gemini-flash-lite-latest`**) during FastAPI startup instead of rebuilding per request.
- **Pre-loaded system prompt**: Reads `backend/prompts/gemini_gateway_prompt.txt` once at initialization.
- **Bounded timeout**: Enforces `GEMINI_TIMEOUT` capped at `<= 12.0s` per request.
- **Fail-open fallback**: On missing API key, timeout, or API error, returns a safe fallback (`gemini_failed: True`) so local FashionSigLIP search continues without HTTP 500 failures.
- **Collision-resistant cache**: Uses a thread-safe bounded TTL/LRU cache (`cachetools.TTLCache` with built-in fallback; default 256 entries, 600s TTL) keyed by `sha256(image_bytes + normalized_text)`.

### Security & Validation Rules
1. **Domain Circuit Breaker**: Rejects non-jewellery text/images (`is_valid_jewellery: false`), skipping embedding and FAISS search while returning a clear message plus curated catalog items.
2. **Prompt Injection Defense**: Wraps untrusted user text in `<user_query>` delimiters (neutralizing nested tags) and treats text inside uploaded image pixels strictly as visual/descriptive content.
3. **Strict Taxonomy Allow-Listing**: Filters extracted LLM attributes strictly through `ALLOWED_TAXONOMY` (`sanitize_attributes()`).
4. **Output Sanitization**: Strips control characters and angle brackets and caps string lengths (`rewritten_query <= 120`, `reasoning <= 400`).
5. **Explicit `image_kind` Classification**: Requires the gateway JSON output to classify uploads as:
   - `"photo"` — real retail/camera photograph of jewellery
   - `"sketch"` — hand-drawn sketch or line drawing
   - `"text_only"` — screenshot, document, or image containing only text

---

## 2. Upload Safety, Middleware & API Defenses (`backend/routes.py`, `backend/main.py`)

- **Request body cap**: Early `Content-Length` guard rejects payloads over `Config.MAX_REQUEST_BYTES` (**10 MB**) with HTTP `413` before parsing JSON/Base64 into RAM.
- **Query length cap**: Rejects queries longer than `MAX_QUERY_LENGTH` (**500 characters**) with HTTP `400`.
- **Image size & dimension caps**: Rejects uploads and Base64 payloads larger than `Config.MAX_IMAGE_BYTES` (**5 MB**) or exceeding `Config.MAX_IMAGE_DIMENSION` (**4096×4096**) with HTTP `400`.
- **Startup dimension guard**: `check_embedding_dimension_match()` returns HTTP `503` if the loaded encoder dimension (e.g., 768-D vs. 512-D) does not match the FAISS index on disk.
- **HTTPException preservation**: Re-raises `HTTPException` before catching unexpected `Exception` as HTTP `500`.
- **Threadpool isolation**: All route handlers are synchronous `def` functions so blocking PyTorch/Gemini calls do not freeze FastAPI's asyncio event loop.
- **Strict CORS & Security Headers**: Origins come exclusively from `Config.FRONTEND_ORIGINS` (`allow_credentials` disabled if `"*"` is ever configured). Responses include `X-Request-ID`, `X-Process-Time-Ms`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and `GZipMiddleware` compression.

---

## 3. `image_kind`-Aware Modality Fusion (`backend/search_engine.py`)

Before encoding image pixels, `compute_fusion_weights()` enforces:

| Modality / `image_kind` | `w_text` | `w_img` | Rationale |
| :--- | :---: | :---: | :--- |
| No image or `text_only` | `1.00` | `0.00` | **Skips `encode_image()` completely** — prevents white/document pixels from corrupting embeddings. |
| `sketch` | `0.95` | `0.05` | Suppresses white-paper doodle noise while relying primarily on Gemini's semantic description. |
| `photo` (image only, generic fallback) | `0.00` | `1.00` | **Skips `encode_text()`** — avoids diluting the photo vector with `"jewellery"`. |
| `photo` (image only, described) | `0.25` | `0.75` | Anchors visual similarity search with the canonical description. |
| `photo` (image + text) | `0.55` | `0.45` | Balances user refinement constraints (e.g., metal/occasion) with visual structure. |

Images passed to the vision encoder (`Marqo/marqo-fashionSigLIP`, 768-D; CLIP fallback) are letterboxed to a square white canvas (`QueryEncoder._pad_to_square`) to avoid cropping elongated pieces like necklaces or chokers.

---

## 4. Pre-Filtered FAISS Retrieval & Relaxation (`backend/retriever.py`, `backend/search_engine.py`)

Filtering happens **before** vector scoring, not after:
- Candidate indices are filtered across `category`, `metal`, `stone`, and `occasion` using normalized tokens.
- `category` matches singularized `jewellery_type` primary label **or** the ground-truth folder name (`necklace` / `ring`).
- `metal`, `stone`, and `occasion` match each attribute's `primary` label.
- Filtered queries retrieve matching vectors via `reconstruct_batch()` / `reconstruct()` (no duplicate `image_embeddings.npy` RAM load for `IndexFlatIP`) and compute exact dot products.
- **Graceful relaxation**: If active filters return 0 candidates, filters relax sequentially (**`occasion → stone → metal`**, keeping `category` locked) and the relaxed names are returned in `applied_filters.relaxed`.

---

## 5. Honest Multi-Factor Scoring, Soft Boosts & MMR (`backend/reranker.py`)

Aurum deliberately avoids artificial score inflation:
- **No legacy `0.70 + raw * 0.45` boost** and **no placebo unit-norm `quality_confidence` term**.
- **No noisy `secondary` tag matching**: Only `primary` labels, high-confidence `keywords`, and strong `raw_scores >= 0.20` contribute to metadata overlap.
- **Normalized phrase matching**: Handles multi-word domain phrases (`"white gold"`, `"rose gold"`, `"yellow gold"`, `"two tone"`, `"antique finish"`, `"plain metal"`, `"daily wear"`, `"custom motif"`).
- **Soft attribute boosts & synonyms**: Adds up to `MAX_SOFT_BOOST = 0.15` for LLM-extracted intent attributes (`+0.05` exact match, `+0.025` synonym match such as `white gold ↔ platinum ↔ silver`).
- **MMR diversity (`λ = 0.80`)**: Re-ranks the candidate pool to reduce near-duplicate shots in top results.

Formula:

```text
sim_score  = clamp(dot(query_emb, result_emb), 0.0, 1.0)
meta_score = min(matched_query_terms / len(query_terms), 1.0)

If metal-focused query:  w_sim = 0.65, w_meta = 0.35
Otherwise:               w_sim = 0.75, w_meta = 0.25

honest     = clamp(w_sim * sim_score + w_meta * meta_score, 0.0, 1.0)
base_score = clamp(honest + min(soft_boost, 0.15), 0.0, 1.0)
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
| Intent Gateway | `backend/gateway.py` | Single reused `gemini-flash-lite-latest` model, `<user_query>` delimiters, `ALLOWED_TAXONOMY`, `SHA-256` TTL/LRU cache, `<= 12s` timeout, fail-open fallback. |
| Request & Upload Guard | `backend/main.py`, `backend/routes.py` | `10 MB` body cap (`413`), `500`-char query cap, `5 MB` / `4096×4096` image caps (`400`), security headers, `GZipMiddleware`. |
| Vector Fusion | `backend/search_engine.py` | Startup dim guard (`503`), `image_kind` weights, skips inactive encoder paths. |
| Retrieval | `backend/retriever.py` | Pre-filters before scoring; graceful relaxation (`occasion → stone → metal`); POSIX `/` IDs; real counts in `/api/filters`. |
| Reranking | `backend/reranker.py` | Honest uninflated scoring, soft attribute boosts, synonym groups, MMR diversity (`λ = 0.80`), transparent `score_label`. |
