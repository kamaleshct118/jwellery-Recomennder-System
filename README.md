# Aurum v2 — Multimodal Jewellery Search & Recommendation Engine

> **Architecture Version:** `2.0.0` (Branch: `feat/arch-upgrade` → merged to `main`)  
> **Previous Documentation:** Archived at [`README_V1_ARCHIVE.md`](./README_V1_ARCHIVE.md) so GitHub displays this v2 document.

**Aurum v2** is a modular, production-hardened multimodal jewellery search and recommendation system combining **`Marqo/marqo-fashionSigLIP` (768-D shared Text + Image ViT-B/16 embeddings)**, **FAISS `IndexFlatIP`**, **Google Gemini (`gemini-flash-lite-latest`) intent & security gateway**, and a **React 18 + TypeScript + Tailwind CSS** atelier frontend.

---

## 1. What Changed: v1 → v2 Architecture Comparison

| Area | v1 (Legacy) | v2 (Current) |
| :--- | :--- | :--- |
| **Backend Structure** | Single 743-line monolith (`backend/search_engine.py`) | Split into focused modules: `config.py`, `gateway.py`, `encoder.py`, `retriever.py`, `reranker.py`, `search_engine.py`, `routes.py`, `schemas.py`, `main.py` |
| **Embedding Model** | `openai/clip-vit-base-patch32` (512-D, `7×7 = 49` patches) | **`Marqo/marqo-fashionSigLIP`** (768-D, `14×14 = 196` patches — **4× finer visual detail**) via `open_clip`, with `transformers` CLIP fallback |
| **Offline Ingestion** | Missing `build_faiss_index.py`; duplicate slow `generate_clip_metadata.py`; bloated 1.67 MB `metadata.json` with Windows `\` paths & `raw_scores` | Restored single-pass `build_faiss_index.py`: multi-prompt ensembling (`PROMPT_ENSEMBLE_MAP`), SigLIP `sigmoid(logit_scale * dot + logit_bias)`, ground-truth folder labels, SHA-256 deduplication (**486 unique items, 4 dupes skipped**), compact `metadata.json` (752 KB), POSIX `/` paths |
| **Vector Loading** | Loaded redundant `image_embeddings.npy` alongside `IndexFlatIP` | Skips redundant `.npy` load for `IndexFlatIP` and uses `reconstruct()` / `reconstruct_batch()`; adds startup dimension guard (`503` on mismatch) |
| **Gemini Gateway** | Re-created `GenerativeModel` & re-read prompt from disk per request; `image.size` cache collision bug; unbounded cache; 2–3 min retry loops; `BLOCK_NONE` safety override; robotic `"The user is..."` responses | Reuses single verified model (`gemini-flash-lite-latest`, 1.1s latency); pre-loads prompt once; bounded TTL/LRU cache keyed by `sha256(image_bytes + normalized_text)`; strict `<= 12s` timeout; fast fail-open fallback; default safety filters restored; warm concierge tone guard |
| **Guardrails & Security** | No query length cap; unvalidated LLM attributes; no delimiters; CORS `*` + `allow_credentials=True`; no request size guard | `query <= 500 chars`, `image <= 5 MB`, `<= 4096×4096 px`, `MAX_REQUEST_BYTES = 10 MB` (`413`), `<user_query>` delimiters, `ALLOWED_TAXONOMY` allow-list, output text sanitization & length caps, strict `FRONTEND_ORIGINS` CORS, `X-Request-ID` / latency / security headers middleware, `GZipMiddleware` |
| **Modality Fusion (`image_kind`)** | Overrode `text_only` screenshots back to `image_text`; sketches polluted with `0.3` white-paper noise; generic fallback diluted photo vectors | Explicit `image_kind`: `text_only` skips `encode_image()` (`1.0 / 0.0`), `sketch` uses `(0.95 / 0.05)`, photo-only with generic fallback uses `(0.0 / 1.0)`, photo-only uses `(0.25 / 0.75)`, hybrid uses `(0.55 / 0.45)` |
| **Filtering & Ranking** | Post-filtering on `category` only; placebo `quality_confidence = 1.0`; fake score inflation (`0.70 + raw * 0.45` → always `80–99% Match`) | **Pre-filtering** across `category`, `metal`, `stone`, `occasion` before dot product; graceful filter relaxation (`occasion → stone → metal`); soft LLM attribute boosts + synonym groups (`white gold ↔ platinum ↔ silver`); **MMR diversity** (`λ = 0.80`); honest `score_label` (`Top Match` / `Strong Match` / `Similar Style`) |
| **API & Concurrency** | `async def` routes blocked event loop; `limit=None` crashed; `HTTPException(400)` turned into `500` | Sync `def` routes (threadpool); `limit` bounded `1..30`; `HTTPException` preserved; added `POST /api/search/upload` (multipart), `GET /api/filters`, `GET /health` |
| **Frontend UX & Design** | Hardcoded `localhost:8000`; `CollectionPage` used mock data; no `FilterBar` or `ErrorBoundary`; 51 unused files & 3 lockfiles; gloomy dark theme | `VITE_API_BASE_URL`; real `GET /api/collection` & `GET /api/filters`; custom **`LuxuryDropdown`** `FilterBar`; `ErrorBoundary` + `BackendStatusPill` + inline retry; drag-and-drop & `Ctrl+V` image paste; expandable/collapsible AI concierge sidebar; `ProductModal` (`Escape`/`←`/`→` nav); removed 51 dead files (standardized on `pnpm`); unified **Emerald Satin / Malachite / Oatmeal Sage** design |
| **Tests** | 0 automated backend tests | **22/22 passing unit tests** in `backend/tests/test_backend_core.py` |

---

## 2. End-to-End Architecture Flow Diagram

```mermaid
flowchart TD
    subgraph Offline["Phase 1: Offline Catalog Build (One-Time)"]
        Raw["490 Raw Images (necklace + ring)"] --> Dedupe["SHA-256 Dedupe (4 dupes skipped)"]
        Dedupe --> Clean["486 Unique Photos (297 necklace · 189 ring)"]
        Prompts["PROMPT_ENSEMBLE_MAP (3-4 prompts per label)"] --> SigBuild["Marqo-FashionSigLIP 768-D (build_faiss_index.py)"]
        Clean --> SigBuild
        SigBuild --> Idx["jewellery_faiss.index (IndexFlatIP, 1.42 MB)"]
        SigBuild --> Meta["metadata.json (0.73 MB, POSIX paths)"]
    end

    subgraph Online["Phase 2: Live Multimodal Search Pipeline"]
        User["Shopper (Text / Photo / Sketch / Screenshot)"] -->|"HTTPS"| Vercel["Frontend: Vercel (React 18 + Vite)"]
        Vercel -->|"POST /api/search or /api/search/upload"| MW["Middleware: GZip · CORS · 10 MB Guard · Request-ID"]
        GHA["GitHub Actions Cron (every 12h)"] -->|"GET /health"| MW
        MW --> Route["routes.py (Sync Threadpool + Upload Limits)"]
        Route --> Orch["search_engine.py (Readiness & Dim Guard)"]
        Orch --> Fast{"Fast-Path?"}
        Fast -->|"Greeting"| Showcase["Curated Showcase"]
        Fast -->|"Single Category"| Enc["encoder.py: FashionSigLIP 768-D (white-canvas pad)"]
        Fast -->|"Free Text / Image / Sketch"| GW["gateway.py: Gemini Flash-Lite + SHA-256 TTL Cache"]
        GW -->|"Allow-list & Sanitize"| Kind{"image_kind"}
        Kind -->|"text_only"| TextOnly["encode_text only (1.0 / 0.0)"]
        Kind -->|"sketch"| Sketch["0.95 text + 0.05 image"]
        Kind -->|"photo"| Photo["0.25/0.75 photo-only · 0.55/0.45 hybrid"]
        TextOnly --> Enc
        Sketch --> Enc
        Photo --> Enc
        Enc --> Ret["retriever.py: Pre-Filter + FAISS IndexFlatIP"]
        Ret -->|"0 matches?"| Relax["Graceful Relaxation (occasion -> stone -> metal)"]
        Relax --> Rerank["reranker.py: Honest Score + Soft Boosts + MMR 0.80"]
        Ret --> Rerank
        Rerank --> Resp["JSON + Static /images"]
        Showcase --> Resp
        Resp --> Vercel
    end

    Idx -.->|"Loaded at startup"| Ret
    Meta -.->|"Loaded at startup"| Ret

    subgraph Audit["Phase 3: Offline Evaluation & Audit Loop"]
        Clean -.-> Eval["CLIP vs SigLIP (6 Degradations + Paired 95% CI)"]
        Idx -.-> Eval
        Meta -.-> Eval
        Eval --> Docs["assets/benchmarks/ + MODEL_EVALUATION.md + Vercel /benchmarks"]
    end
```

---

## 3. Repository Structure

```text
jwellery-Recomennder-System/
├── README.md                          # v2 Architecture & Upgrade Guide (this file)
├── README_V1_ARCHIVE.md               # Archived v1 README
├── ARCHITECTURE_README.md             # Backend architecture reference
├── DEVELOPER_SETUP_GUIDE.md           # Local setup guide
├── GATEWAY_AND_DEFENSIVE_LAYERS.md    # Gateway & defensive pipeline notes
├── ML_PIPELINE_CONCEPTS.md            # ML pipeline concepts
├── MODEL_EVALUATION.md                # Offline v1 vs v2 benchmark write-up & self-audit
├── assets/benchmarks/                 # Benchmark SVG charts
├── .env.example                       # Environment template
├── .gitignore                         # Ignores secrets, venv, node_modules, generated indexes
├── backend/
│   ├── config.py                      # Env-overridable paths, model, limits, CORS
│   ├── encoder.py                     # Dual-backend encoder (open_clip SigLIP / CLIP fallback)
│   ├── gateway.py                     # Singleton Gemini gateway, SHA-256 TTL cache & guardrails
│   ├── main.py                        # FastAPI app, middlewares, /health, static /images mount
│   ├── reranker.py                    # Honest scoring, soft boosts, synonyms, MMR diversity
│   ├── retriever.py                   # FAISS IndexFlatIP loader, pre-filtering, filter counts
│   ├── routes.py                      # /api/search, /api/search/upload, /api/collection, /api/filters
│   ├── schemas.py                     # Pydantic request/response contracts
│   ├── search_engine.py               # Thin orchestrator & concierge tone guard
│   ├── requirements.txt               # Python dependencies (incl. open_clip_torch, cachetools)
│   ├── prompts/
│   │   └── gemini_gateway_prompt.txt  # Hardened concierge & taxonomy prompt
│   ├── pipeline_build/
│   │   ├── build_faiss_index.py       # Single-pass 768-D builder + dedupe + clean metadata.json
│   │   ├── prompt_map.py              # Multi-prompt ensemble templates
│   │   ├── generate_clip_metadata.py  # Deprecated wrapper delegating to build_faiss_index.py
│   │   └── run_all_builds.py          # Build runner
│   └── tests/
│       └── test_backend_core.py       # 22 unit tests
└── frontend/
    ├── pnpm-lock.yaml                 # Single lockfile (pnpm)
    └── src/
        ├── pages/                     # Index, DiscoverPage, CollectionPage, BenchmarksPage, AboutPage, ContactPage
        ├── components/                # Navbar, HeroSearch, JewelleryMarquee, FilterBar, ProductModal, ResultsGallery, ErrorBoundary, BackendStatusPill
        │   └── discover/              # DiscoverHeader, ChatMessage, ChatInput, TypingIndicator, RecommendationCards
        └── services/api.ts            # Typed API client with timeouts & upload validation
```

---

## 4. API Endpoints

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/search` | JSON search (`query`, optional base64 `image_data`, `limit` `1..30`, `category`, `metal`, `stone`, `occasion`) |
| `POST` | `/api/search/upload` | `multipart/form-data` search with uploaded image `file` |
| `GET` | `/api/collection` | Random filtered catalog sample (`limit`, `category`, `metal`, `stone`, `occasion`) |
| `GET` | `/api/filters` | Real filter options and item counts from `metadata.json` |
| `GET` | `/health` | Readiness status (`ready`, `encoder_ready`, `index_ready`, `gemini_ready`, `total_items`) |

---

## 5. Quick Start

### Backend
```bash
cp .env.example .env
# Set GEMINI_API_KEY and GEMINI_MODEL=gemini-flash-lite-latest in .env

pip install -r backend/requirements.txt

# Build 768-D Marqo/marqo-fashionSigLIP index + clean metadata.json (one-time)
python backend/pipeline_build/build_faiss_index.py

# Start API server (http://localhost:8000)
cd backend && python main.py
```

### Frontend (`pnpm`)
```bash
cd frontend
pnpm install
pnpm run dev
# Open http://localhost:5173
```

### Verification
```bash
# Backend syntax & unit tests (22/22)
python3 -m py_compile $(find backend -name '*.py' | sort)
python3 -m unittest discover -s backend/tests -v

# Frontend TypeScript check
cd frontend && node node_modules/typescript/bin/tsc --noEmit
```

---

## 6. Model & Pipeline Benchmarks (`v1 → v2`, 100% Offline)

I ran a reproducible, zero-API benchmark across all **486 unique catalog photos** (`490` raw, `4` SHA-256 duplicates removed) comparing **`CLIP ViT-B/32`** vs. **`Marqo/marqo-fashionSigLIP`** separately from the surrounding pipeline changes:

- **Interactive charts (hover tooltips, `R@1 / R@5 / MRR` toggles, hover-for-photo `t-SNE`, clickable bug audit):** **[`jwellery-recomennder-system.vercel.app/benchmarks`](https://jwellery-recomennder-system.vercel.app/benchmarks)**
- **Full write-up, raw tables & honest limitations:** **[`MODEL_EVALUATION.md`](./MODEL_EVALUATION.md)**

| Metric | v1 (`CLIP ViT-B/32`) | v2 (`Marqo-FashionSigLIP`) | Delta |
| :--- | :---: | :---: | :---: |
| **Messy-Photo `Recall@1`** *(macro, 6 tests)* | 53.9% | **74.0%** | **+20.2 pts** *(6/6 sig.)* |
| **Ring vs. Necklace Accuracy** | 100.0% | 100.0% | Tie *(0 err / 486)* |
| **Single-Photo CPU Latency (`p50`)** | **60.5 ms** | 210.5 ms | 3.48× slower *(FAISS: 0.05 ms)* |
| **Top-10 Visual Variety (`MMR λ=0.80`)** | 22.5% | **31.4%** | **+8.9 pts** *(18/18 queries)* |
| **Narrow-Filter Fill Rate** | 70.6% *(post-10)* | **100.0%** *(pre)* | **+29.4 pts** |

![Messy-photo robustness chart comparing CLIP vs FashionSigLIP](./assets/benchmarks/01_robustness_augmentations.svg)

> **Self-audit bugs caught for v2.1:** `metadata.json` currently over-tags (`99.2%` carry `plain_metal` + a gemstone due to `KEYWORD_MIN_CONFIDENCE = 0.25`), and `reranker.py`'s `≥ 35%` `"Strong Match"` badge sits above SigLIP's raw text-only ceiling (`32.6%`). Full breakdown in [`MODEL_EVALUATION.md`](./MODEL_EVALUATION.md).

---

## 7. Roadmap / Future Ideas
- **Direct Vector-ID Similarity (`GET /api/similar/{item_id}`)** — `< 2 ms` visual neighbor lookup without Gemini or re-encoding.
- **Smart Local Pre-Router** — Skip Gemini automatically for confident jewellery photos & clean taxonomy queries.
- **Automated v2.1 Metadata & Threshold Calibration** — Tune `KEYWORD_MIN_CONFIDENCE` and recalibrate SigLIP score badge thresholds flagged in [`MODEL_EVALUATION.md`](./MODEL_EVALUATION.md).
- **Real SKU / Pricing Catalog** — Replace deterministic hash prices with real inventory metadata and budget filtering.
- **Dual-Index Sketch Search (SBIR)** — Canny/XDoG edge-map index for exact hand-drawn geometry matching.
- **Vector DB Migration (`Qdrant` / `pgvector`)** — For incremental upserts beyond ~50K catalog items.
