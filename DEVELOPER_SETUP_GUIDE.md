# Aurum v2 — Developer Setup & Local Quickstart Guide

> **Document**: `DEVELOPER_SETUP_GUIDE.md`  
> **Version**: `2.0.0`

---

## System Requirements & Stack

- **OS**: Linux / macOS / Windows
- **Runtimes**: Python 3.10+, Node.js 18+, and **`pnpm`** (single frontend lockfile)
- **Backend**: FastAPI, Uvicorn, PyTorch, `open_clip_torch` (**`Marqo/marqo-fashionSigLIP`**, 768-D, with `transformers` CLIP fallback), `google-generativeai` (**`gemini-flash-lite-latest`**), FAISS (`IndexFlatIP`), `cachetools`
- **Frontend**: React 18, TypeScript, Tailwind CSS, Vite

---

## Directory Layout

```text
jwellery-Recomennder-System/
├── data/
│   ├── tanishq-jewellery-dataset/
│   │   └── Jewellery_Data/
│   │       ├── necklace/              # 297 unique indexed (301 raw)
│   │       └── ring/                  # 189 unique indexed (486 unique total)
│   └── faiss_index/
│       ├── jewellery_faiss.index      # L2-normalized FAISS IndexFlatIP (768-D)
│       ├── image_embeddings.npy       # Dense [N, 768] float32 array (optional at runtime for IndexFlatIP)
│       └── metadata.json              # Compact POSIX-path metadata aligned 1:1 with FAISS rows
│
├── backend/
│   ├── config.py                      # Env-overridable paths, limits, CORS, model & Gemini config
│   ├── gateway.py                     # Singleton Gemini gateway, TTL/LRU cache & guardrails
│   ├── encoder.py                     # Dual-backend encoder (open_clip SigLIP / CLIP fallback)
│   ├── retriever.py                   # Pre-filtered FAISS retriever & real facet counts
│   ├── reranker.py                    # Honest scorer, soft boosts, synonyms & MMR diversity
│   ├── search_engine.py               # Orchestrator composing the pipeline
│   ├── schemas.py                     # Pydantic API schemas
│   ├── routes.py                      # /api/search, /api/search/upload, /api/collection, /api/filters
│   ├── main.py                        # FastAPI app, GZip, Content-Length guard, CORS, /images, /health
│   ├── requirements.txt
│   ├── prompts/
│   │   └── gemini_gateway_prompt.txt
│   ├── pipeline_build/
│   │   ├── prompt_map.py              # Multi-prompt ensemble templates
│   │   ├── build_faiss_index.py       # Single-pass 768-D embedding + dedupe + metadata builder
│   │   ├── generate_clip_metadata.py  # Deprecated wrapper delegating to build_faiss_index.py
│   │   └── run_all_builds.py          # Unified build entrypoint
│   └── tests/
│       └── test_backend_core.py       # 22 unit tests
│
├── frontend/
│   ├── pnpm-lock.yaml                 # Single lockfile (use pnpm)
│   ├── src/
│   │   ├── services/api.ts            # Typed client configured via VITE_API_BASE_URL
│   │   └── App.tsx
│   └── package.json
│
├── .env.example                       # Copy to .env and fill in credentials
└── DEVELOPER_SETUP_GUIDE.md
```

---

## Step-by-Step Local Setup

### Step 1: Configure Environment Variables

Copy `.env.example` to `.env` in the repository root and set your values:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key_here"
GEMINI_MODEL="gemini-flash-lite-latest"
EMBEDDING_MODEL="Marqo/marqo-fashionSigLIP"
EMBEDDING_BACKEND="auto"
FRONTEND_ORIGINS="http://localhost:5173,http://localhost:8080,http://127.0.0.1:5173,http://127.0.0.1:8080"
VITE_API_BASE_URL="http://localhost:8000"
```

> **Note**: `backend/config.py` accepts either `GOOGLE_API_KEY` or `GEMINI_API_KEY`. If neither is set, the backend still starts in local FashionSigLIP-only mode (`gemini_ready: false`).

---

### Step 2: Backend Virtual Environment & Dependencies

```bash
cd backend
python -m venv venv

# Linux / macOS:
source venv/bin/activate
# Windows PowerShell:
.\venv\Scripts\Activate.ps1

# Install PyTorch (CPU-only example):
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
# Or for CUDA GPU:
# pip install torch torchvision

# Install remaining backend dependencies:
pip install -r requirements.txt
```

---

### Step 3: Build FAISS Index & Metadata (Single-Pass)

Run the offline builder from either the project root or `backend/`:

```bash
# From project root:
python backend/pipeline_build/build_faiss_index.py

# Or via orchestrator:
python backend/pipeline_build/run_all_builds.py
```

This scans the **490 raw images** under `data/tanishq-jewellery-dataset/Jewellery_Data/`, skips **4 SHA-256 duplicates** (**486 unique items**: `necklace`: 297, `ring`: 189), pads each image to a square white canvas, extracts L2-normalized **768-D `Marqo/marqo-fashionSigLIP`** embeddings, computes multi-prompt ensemble taxonomy attributes using SigLIP `sigmoid(logit_scale * dot + logit_bias)` and ground-truth folder labels for `jewellery_type`, and writes `jewellery_faiss.index` and compact POSIX-path `metadata.json` into `data/faiss_index/`.

---

### Step 4: Start the FastAPI Backend

```bash
cd backend
python main.py
```

Or with Uvicorn directly:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- **API Base URL**: `http://localhost:8000`
- **Swagger UI**: `http://localhost:8000/docs`
- **Health Check**: `http://localhost:8000/health`
- **Static Images**: `http://localhost:8000/images/`

---

### Step 5: Start the Frontend (`pnpm`)

```bash
cd frontend
pnpm install
pnpm run dev
```

Open `http://localhost:5173` (or the Vite URL printed in your terminal).

---

## Running Checks & Tests

```bash
# Backend syntax & unit tests (from project root — 22/22)
python3 -m py_compile $(find backend -name '*.py' | sort)
python3 -m unittest discover -s backend/tests -v

# Frontend type-check & production build
cd frontend
node node_modules/typescript/bin/tsc --noEmit
pnpm run build
```

---

## API Quick Reference

### `POST /api/search` (JSON)
```json
{
  "query": "floral gold ring for wedding",
  "image_data": "data:image/jpeg;base64,...",
  "limit": 10,
  "category": "All",
  "metal": "All",
  "stone": "All",
  "occasion": "All"
}
```
Limits: `query <= 500` chars, `image <= 5 MB` / `4096×4096`, request body `<= 10 MB` (`413`), `limit` in `1..30`.

### `POST /api/search/upload` (`multipart/form-data`)
Form fields: `query` (optional, max 500 chars), `file` (optional image, max 5 MB / 4096×4096), `limit` (default `10`, range `1..30`), `category`, `metal`, `stone`, `occasion`.

### `GET /api/collection`
Query params: `limit` (default `50`, range `1..200`), `category`, `metal`, `stone`, `occasion`.

### `GET /api/filters`
Returns real catalog counts for `categories`, `metals`, `stones`, `occasions`, and `total_items` (`486`).

### `GET /health`
Returns `{ status, ready, encoder_ready, index_ready, gemini_ready, total_items }`.
