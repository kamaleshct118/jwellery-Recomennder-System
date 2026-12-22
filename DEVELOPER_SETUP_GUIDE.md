# Aurum Multimodal Jewellery Search & Recommendation Engine

> **Developer Quickstart & Local Setup Guide**  
> **Document**: `DEVELOPER_SETUP_GUIDE.md`

---

## 📋 System Requirements & Stack

- **OS**: Linux / macOS / Windows
- **Runtimes**: Python 3.10+ and Node.js 18+
- **Backend**: FastAPI, Uvicorn, PyTorch, HuggingFace Transformers (`openai/clip-vit-base-patch32`), `google-generativeai`, FAISS (`IndexFlatIP`), `cachetools`
- **Frontend**: React 18, TypeScript, Tailwind CSS, Vite

---

## 📂 Directory Layout

```
jwellery-Recomennder-System/
├── data/
│   ├── tanishq-jewellery-dataset/
│   │   └── Jewellery_Data/
│   │       ├── necklace/              # 301 images
│   │       └── ring/                  # 189 images (490 total)
│   └── faiss_index/
│       ├── jewellery_faiss.index      # L2-normalized FAISS IndexFlatIP
│       ├── image_embeddings.npy       # Dense [N, 512] float32 array
│       ├── metadata.json              # Unified metadata aligned with FAISS rows
│       └── README.md
│
├── backend/
│   ├── config.py                      # Paths, limits, CORS, CLIP & Gemini config
│   ├── gateway.py                     # Google Gemini intent gateway & TTL/LRU cache
│   ├── encoder.py                     # CLIP text/image encoder with letterboxing
│   ├── retriever.py                   # Pre-filtered FAISS retriever & facet counts
│   ├── reranker.py                    # Honest scorer & deterministic item hydrator
│   ├── search_engine.py               # Orchestrator composing the pipeline
│   ├── schemas.py                     # Pydantic API schemas
│   ├── routes.py                      # /api/search, /api/search/upload, /api/collection, /api/filters
│   ├── main.py                        # FastAPI entrypoint, CORS, /images, /health
│   ├── requirements.txt
│   ├── prompts/
│   │   └── gemini_gateway_prompt.txt
│   ├── pipeline_build/
│   │   ├── prompt_map.py              # CLIP zero-shot prompt templates
│   │   ├── build_faiss_index.py       # Single-pass CLIP embedding + metadata builder
│   │   ├── generate_clip_metadata.py  # Standalone metadata generator
│   │   └── run_all_builds.py          # Unified build entrypoint
│   └── tests/
│       └── test_backend_core.py       # Core unit tests
│
├── frontend/
│   ├── src/
│   │   ├── services/api.ts            # Typed client configured via VITE_API_BASE_URL
│   │   └── App.tsx
│   └── package.json
│
├── .env.example                       # Copy to .env and fill in credentials
└── DEVELOPER_SETUP_GUIDE.md
```

---

## 🛠️ Step-by-Step Local Setup

### Step 1: Configure Environment Variables

Copy `.env.example` to `.env` in the repository root and set your values:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key_here"
GEMINI_MODEL="gemini-2.5-flash"
FRONTEND_ORIGINS="http://localhost:5173,http://localhost:8080,http://127.0.0.1:5173,http://127.0.0.1:8080"
VITE_API_BASE_URL="http://localhost:8000"
```

> **Note**: `backend/config.py` accepts either `GOOGLE_API_KEY` or `GEMINI_API_KEY`. If neither is set, the backend still starts in local CLIP-only mode (`gemini_ready: false`).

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

This scans the **490 images** under `data/tanishq-jewellery-dataset/Jewellery_Data/` (`necklace`: 301, `ring`: 189), pads each image to a square white canvas, extracts L2-normalized 512-dim CLIP embeddings, computes zero-shot taxonomy attributes using ground-truth folder labels for `jewellery_type`, and writes `jewellery_faiss.index`, `image_embeddings.npy`, and pruned POSIX-path `metadata.json` into `data/faiss_index/`.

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

### Step 5: Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` (or the Vite URL printed in your terminal).

---

## ✅ Running Checks & Tests

```bash
# Backend syntax & unit tests (from project root)
python3 -m py_compile $(find backend -name '*.py' | sort)
python3 -m unittest discover -s backend/tests -v

# Frontend type-check & production build
cd frontend
npx tsc --noEmit
npm run build
```

---

## 📡 API Quick Reference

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

### `POST /api/search/upload` (`multipart/form-data`)
Form fields: `query` (optional), `file` (optional image, max 5 MB / 4096×4096), `limit` (default `10`, range `1..50`), `category`, `metal`, `stone`, `occasion`.

### `GET /api/collection`
Query params: `limit` (default `50`, range `1..200`), `category`, `metal`, `stone`, `occasion`.

### `GET /api/filters`
Returns real catalog counts for `categories`, `metals`, `stones`, `occasions`, and `total_items`.

### `GET /health`
Returns `{ status, ready, encoder_ready, index_ready, gemini_ready, total_items }`.
