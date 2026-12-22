# 💎 Aurum Jewellery Search & Multimodal Recommendation Engine

![Aurum Architecture](https://img.shields.io/badge/Architecture-Multimodal_CLIP_%2B_FAISS-gold)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI_Python_3.10+-blue)
![React](https://img.shields.io/badge/Frontend-React_18_TypeScript_Tailwind-cyan)
![LLM Intent Gateway](https://img.shields.io/badge/Gateway-Google_Gemini_2.5_Flash-green)

**Aurum** is an end-to-end multimodal jewellery search and recommendation engine powered by **CLIP (`openai/clip-vit-base-patch32`)**, **Google Gemini (`gemini-2.5-flash`)**, and **FAISS (`IndexFlatIP`)**. It supports text search, photo similarity search, hand-drawn sketch parsing, screenshot OCR text extraction, and dynamic multi-facet catalog filtering.

> **Current Dataset Scope**: 490 catalog images stored under `data/tanishq-jewellery-dataset/Jewellery_Data/` across two category folders: **`necklace` (301 images)** and **`ring` (189 images)**.

---

## 📚 Documentation Index

| Document | Audience | Description |
| :--- | :--- | :--- |
| 📖 **[DEVELOPER_SETUP_GUIDE.md](./DEVELOPER_SETUP_GUIDE.md)** | Local Quickstart | Environment setup, `.env` configuration, offline FAISS index build, running backend/frontend, and unit tests. |
| 🏗️ **[ARCHITECTURE_README.md](./ARCHITECTURE_README.md)** | Backend Reference | Modular architecture (`config`, `gateway`, `encoder`, `retriever`, `reranker`, `search_engine`, `routes`, `schemas`, `main`), API flows, and memory topology. |
| 🛡️ **[GATEWAY_AND_DEFENSIVE_LAYERS.md](./GATEWAY_AND_DEFENSIVE_LAYERS.md)** | Security & Scoring | Google Gemini intent gateway, `SHA-256` TTL/LRU cache, `image_kind` fusion policy, upload safety limits, pre-filtering, and honest scoring formula. |
| 🧠 **[ML_PIPELINE_CONCEPTS.md](./ML_PIPELINE_CONCEPTS.md)** | ML Concepts | Conceptual walkthrough of CLIP shared latent space, `image_kind`-aware vector fusion, pre-filtered exact retrieval, and uninflated re-ranking. |

---

## ⚡ End-to-End Search Pipeline

```
[ User Input: Text / Photo / Sketch / Screenshot ]
                 │
                 ▼
 1. Gateway (backend/gateway.py)
    Google Gemini 2.5 Flash validates jewellery intent, defends against prompt injection,
    classifies image_kind ("photo" | "sketch" | "text_only"), and caches via SHA-256 TTL/LRU.
                 │
                 ▼
 2. Encoder (backend/encoder.py)
    CLIP encodes normalized query text and (only if image_kind != "text_only") letterboxed
    image pixels, then fuses them into a unit-normalized 512-dim vector.
                 │
                 ▼
 3. Retriever (backend/retriever.py)
    Pre-filters catalog indices by category, metal, stone, and occasion BEFORE scoring
    exact dot products against the in-memory FAISS IndexFlatIP.
                 │
                 ▼
 4. Reranker (backend/reranker.py)
    Computes honest uninflated match scores (cosine similarity + strong metadata overlap)
    and assigns score labels ("Top Match" | "Strong Match" | "Similar Style").
                 │
                 ▼
 5. API Delivery (backend/routes.py + schemas.py)
    Returns hydrated JewelleryItem records with POSIX '/' image paths and filter telemetry.
```

---

## 🔑 Key Features

1. **Google Gemini 2.5 Flash Intent Gateway (`gateway.py`)**
   - Reuses a single verified `GenerativeModel` instance loaded at startup with a pre-loaded system prompt (`backend/prompts/gemini_gateway_prompt.txt`).
   - Enforces a strict per-request timeout (`GEMINI_TIMEOUT <= 12.0s`) with fail-open fallback to local CLIP if Gemini is unavailable or unconfigured.
   - Bounded TTL/LRU cache keyed by `sha256(image_bytes + normalized_text)`.
   - Classifies uploads explicitly as `image_kind: "photo" | "sketch" | "text_only"`.

2. **`image_kind`-Aware Modality Fusion (`search_engine.py`)**
   - `text_only` (or no image): `(w_text=1.00, w_img=0.00)` — **skips `encode_image()` completely** so screenshot/document background pixels never pollute search.
   - `sketch`: `(w_text=0.95, w_img=0.05)` — suppresses white-paper doodle noise and leans on Gemini's visual description.
   - `photo`: `(w_text=0.25, w_img=0.75)` for photo-only; `(w_text=0.55, w_img=0.45)` for photo + text.

3. **Pre-Filtered FAISS Retrieval (`retriever.py`)**
   - Normalizes all metadata IDs to POSIX `/` paths on load.
   - Skips redundant `image_embeddings.npy` RAM load when using `IndexFlatIP` (uses `reconstruct()` / `reconstruct_batch()`).
   - Pre-filters `category`, `metal`, `stone`, and `occasion` **before** dot-product scoring so narrow filters still return up to `top_k` matches.
   - Exposes real catalog counts via `GET /api/filters`.

4. **Honest, Uninflated Scoring (`reranker.py`)**
   - Removes legacy score inflation (`0.70 + raw * 0.45`) and the placebo norm quality term.
   - Uses normalized multi-word phrase matching (e.g., `"white gold"` matches `"white_gold"`), considering only `primary` labels and strong `raw_scores >= 0.20` (noisy `secondary` tags are ignored).
   - Labels results transparently: **`Top Match`** (`>= 0.55`), **`Strong Match`** (`>= 0.35`), **`Similar Style`** (`< 0.35`).

5. **Upload Safety & Strict CORS (`routes.py`, `main.py`)**
   - Synchronous FastAPI `def` handlers run blocking PyTorch/Gemini calls on the threadpool.
   - Validates image byte size (`MAX_IMAGE_BYTES`, default 5 MB) and dimensions (`MAX_IMAGE_DIMENSION`, default 4096×4096) and re-raises `HTTPException(400)` cleanly.
   - Strict CORS configured via `FRONTEND_ORIGINS` (never pairs wildcard `*` with `allow_credentials=True`).

---

## 📂 Repository Layout

```
jwellery-Recomennder-System/
├── README.md                          # Project overview & roadmap (this file)
├── ARCHITECTURE_README.md             # Modular backend architecture & flows
├── DEVELOPER_SETUP_GUIDE.md           # Local quickstart & testing guide
├── GATEWAY_AND_DEFENSIVE_LAYERS.md    # Gateway, safety limits & honest scoring
├── ML_PIPELINE_CONCEPTS.md            # Conceptual ML pipeline walkthrough
├── .env.example                       # Environment variable template
│
├── data/
│   ├── tanishq-jewellery-dataset/
│   │   └── Jewellery_Data/
│   │       ├── necklace/              # 301 images
│   │       └── ring/                  # 189 images
│   └── faiss_index/
│       ├── jewellery_faiss.index      # L2-normalized FAISS IndexFlatIP (512-dim)
│       ├── image_embeddings.npy       # Dense [N, 512] float32 matrix
│       ├── metadata.json              # Unified metadata aligned with FAISS rows
│       └── README.md                  # Artifact build instructions
│
├── backend/
│   ├── config.py                      # Paths, limits, CORS, CLIP & Gemini settings
│   ├── gateway.py                     # Google Gemini gateway & SHA-256 TTL/LRU cache
│   ├── encoder.py                     # CLIP text/image encoder with letterboxing
│   ├── retriever.py                   # Pre-filtered FAISS retriever & facet counts
│   ├── reranker.py                    # Honest scorer & deterministic item hydrator
│   ├── search_engine.py               # Thin orchestrator composing the pipeline
│   ├── schemas.py                     # Pydantic request/response contracts
│   ├── routes.py                      # /api/search, /api/search/upload, /api/collection, /api/filters
│   ├── main.py                        # FastAPI app, lifespan, CORS, static /images, /health
│   ├── requirements.txt               # Backend Python dependencies
│   ├── prompts/
│   │   └── gemini_gateway_prompt.txt  # Gateway taxonomy & image_kind rules
│   ├── pipeline_build/
│   │   ├── prompt_map.py              # CLIP zero-shot prompt templates
│   │   ├── build_faiss_index.py       # Single-pass embedding + metadata builder
│   │   ├── generate_clip_metadata.py  # Standalone metadata extraction script
│   │   └── run_all_builds.py          # Unified build entrypoint
│   └── tests/
│       └── test_backend_core.py       # Unit tests for gateway, retriever, reranker, routes
│
└── frontend/                          # React 18 + Vite + TypeScript client
    ├── src/
    │   ├── components/                # UI components, FilterBar, ErrorBoundary, ProductModal
    │   ├── pages/                     # HomePage, DiscoverPage, CollectionPage
    │   ├── services/api.ts            # Typed API client using VITE_API_BASE_URL
    │   └── App.tsx
    └── package.json
```

---

## 🚀 Quick Start

```bash
# 1. Configure environment
cp .env.example .env
# Edit .env and set GEMINI_API_KEY

# 2. Backend setup
cd backend
python -m venv venv
source venv/bin/activate   # Windows: .\venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 3. Build FAISS index & metadata (from project root or backend/)
python pipeline_build/build_faiss_index.py

# 4. Run backend server (http://localhost:8000)
python main.py
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev   # http://localhost:5173
```

---

## 📡 API Endpoints

| Method | Path | Content Type | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/search` | `application/json` | Multimodal search with `{ query, image_data, limit, category, metal, stone, occasion }`. |
| `POST` | `/api/search/upload` | `multipart/form-data` | Multimodal search accepting an uploaded image `file` plus form fields. |
| `GET` | `/api/collection` | Query params | Random catalog sample supporting `limit`, `category`, `metal`, `stone`, `occasion`. |
| `GET` | `/api/filters` | — | Real catalog filter options and counts (`categories`, `metals`, `stones`, `occasions`, `total_items`). |
| `GET` | `/health` | — | Readiness check (`status`, `ready`, `encoder_ready`, `index_ready`, `gemini_ready`, `total_items`). |

---

## 🗺️ Roadmap & Ideated Features

Future enhancements planned for upcoming iterations (not yet implemented):

- **SigLIP / FashionSigLIP Upgrade**: Replace `openai/clip-vit-base-patch32` with a stronger vision-language backbone (e.g., SigLIP or FashionSigLIP) for finer gemstone, setting, and metal texture discrimination.
- **Offline `eval.py` Recall@K Harness**: Add a labeled query benchmark script measuring `Recall@K`, `MRR`, and `NDCG@K` across text, photo, and sketch queries to prevent ranking regressions.
- **Edge-Map SBIR Sketch Index**: Maintain a dedicated edge-map / line-art embedding index for sketch-based image retrieval (SBIR) so hand-drawn doodles match catalog geometry directly instead of relying mostly on Gemini descriptions.
- **Multi-Category Dataset Expansion**: Expand beyond the current 490 images (`necklace`, `ring`) to include `earring`, `bracelet`, `bangle`, `pendant`, `choker`, `mangalsutra`, and `anklet`.
- **Real SKU / Pricing Catalog**: Replace deterministic MD5-seeded placeholder prices in `reranker.py` with real SKU IDs, metal purity weights, stone carat specs, inventory status, and live pricing.
- **Qdrant / pgvector Migration**: Move from in-memory `IndexFlatIP` + JSON metadata to Qdrant or PostgreSQL + `pgvector` for native payload pre-filtering, horizontal scaling, and transactional catalog updates.

---

## ⚖️ License & Attribution

Designed and developed for multimodal luxury jewellery retrieval combining Google Gemini intent understanding with CLIP + FAISS similarity search.
