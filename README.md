# 💎 Aurum Jewellery Search & Multimodal Recommendation Engine

![Aurum Architecture](https://img.shields.io/badge/Architecture-Multimodal_CLIP_%2B_FAISS-gold)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI_Python_3.10-blue)
![React](https://img.shields.io/badge/Frontend-React_18_TypeScript_Tailwind-cyan)
![LLM Intent Gateway](https://img.shields.io/badge/Gateway-Gemini_3.6_Flash-green)

**Aurum** is an end-to-end, production-grade multimodal jewellery recommender system powered by **OpenAI CLIP**, **Google Gemini 3.6 Flash**, and **FAISS (Facebook AI Similarity Search)**. It enables instant visual similarity search, text query intent normalization, hand-drawn sketch parsing, and dynamic category constraint filtering across retail luxury product catalogs.

---

## 📚 Complete Project Documentation Index

| Document File | Topic / Target Audience | Description |
| :--- | :--- | :--- |
| 📖 **[DEVELOPER_SETUP_GUIDE.md](./DEVELOPER_SETUP_GUIDE.md)** | **Local Quickstart & Execution** | Step-by-step instructions to set up virtual environments, install dependencies, run offline indexing, and launch backend & frontend servers locally. |
| 🛡️ **[GATEWAY_AND_DEFENSIVE_LAYERS.md](./GATEWAY_AND_DEFENSIVE_LAYERS.md)** | **Security & Defensive Architecture** | Deep-dive documentation covering Gemini 3.6 Flash Gateway, in-memory intent caching, exact category path matching, and confidence formulas. |
| 🏗️ **[ARCHITECTURE_README.md](./ARCHITECTURE_README.md)** | **Backend Architecture Reference** | Detailed technical reference tracking data flow from client Base64 ingestion to Gemini 3.6 Flash cognitive gateway, vector fusion, FAISS retrieval, and multi-factor re-ranking. |
| 🧠 **[ML_PIPELINE_CONCEPTS.md](./ML_PIPELINE_CONCEPTS.md)** | **Machine Learning Concept Guide** | Conceptual explanation of latent space alignment, two-stage vector retrieval, zero-shot taxonomy auto-annotation, and deterministic hashing formulas. |

---

## ⚡ 5-Phase End-to-End Pipeline Overview

```
[ User Input: Text / Sketch Image ]
                 │
                 ▼
 🧠 Phase 1: Gemini 3.6 Flash Gateway   <-- Strips prompt injection, normalizes query & checks intent cache
                 │
                 ▼
 🧬 Phase 2: Multimodal Vector Fusion    <-- Fuses text & CLIP image features into normalized 512-dim vector
                 │
                 ▼
 🎯 Phase 3: FAISS Vector Retrieval      <-- Sub-millisecond ANN search with dynamic k-scaling (40 to 80+ items)
                 │
                 ▼
 🛡️ Phase 4: Strict Category Filtering   <-- Ground-truth folder & exact category path matching
                 │
                 ▼
 📊 Phase 5: Multi-Factor Reranking      <-- Exact matrix dot product confidence scoring & item hydration
                 │
                 ▼
 🚀 Phase 6: Hydration & Delivery        <-- Returns top K items & AI responses to React Glassmorphism UI
```

---

## 🔑 Key Features & Technical Innovations

1. **Google Gemini 3.6 Flash Intent Gateway & In-Memory Caching**:
   - Parses handwritten text in user sketches, detects jewellery context, and filters out non-jewellery queries.
   - Uses an in-memory MD5 query intent cache (`_gemini_cache`) to bypass redundant LLM API latency when users adjust display limits or filters.

2. **Multimodal CLIP Vector Fusion**:
   - Embeds text and images into a shared 512-dimensional latent space using `openai/clip-vit-base-patch32`.
   - Blends query weights dynamically based on input modality (`Image Weight = 0.9` for uploaded image search).

3. **Dynamic FAISS Candidate Scaling & Safety Buffering**:
   - Candidate pool size dynamically scales based on user display preferences (`base_k = max(Config.RERANK_K, top_k * 2)`), guaranteeing adequate candidates after strict category filtering.

4. **Strict Category Path Isolation**:
   - Uses exact path matching (`primary_type == category_core or category_core in path_parts`) to eliminate zero-shot substring false positives (e.g. preventing `"ring"` queries from matching `"earring"` items).

5. **60 FPS Luxury Glassmorphism Frontend**:
   - Built with React 18, Tailwind CSS, Framer Motion, and hardware GPU transform acceleration (`transform-gpu`, `will-change-transform`).
   - Features custom luxury dropdown selectors (`[5, 10, 15, 20, 30, 40]`), item inspection modals, and zero-jank smooth scrolling.

---

## 📂 Project Repository Topology

```
jwellery-Recomennder-System/
├── README.md                      <-- Main Documentation Hub (This file)
├── DEVELOPER_SETUP_GUIDE.md       <-- Local environment & launch guide
├── ARCHITECTURE_README.md         <-- Technical backend architectural reference
├── GATEWAY_AND_DEFENSIVE_LAYERS.md <-- Security & defensive pipeline mechanisms
├── ML_PIPELINE_CONCEPTS.md        <-- Machine learning theory & conceptual formulas
│
├── data/                          <-- External Data Storage (Dataset, JSON, FAISS)
│   ├── tanishq-jewellery-dataset/ <-- Raw product images organized by folder
│   ├── tanishq_metadata.json      <-- Pre-computed zero-shot attribute map
│   └── faiss_index/
│       ├── jewellery_faiss.index  <-- L2-normalized FAISS IndexFlatIP
│       ├── image_embeddings.npy   <-- Dense matrix array [N, 512]
│       └── metadata.json          <-- Unified metadata matching FAISS index positions
│
├── backend/                       <-- Production FastAPI Backend
│   ├── config.py                  <-- Centralized configuration & CLIP prompt map
│   ├── schemas.py                 <-- Pydantic API response models
│   ├── search_engine.py           <-- Singleton search pipeline, cache & reranker
│   ├── routes.py                  <-- FastAPI endpoints (/api/search, /api/collection)
│   ├── main.py                    <-- ASGI app entrypoint & CORS middleware
│   ├── prompts/
│   │   └── gemini_gateway_prompt.txt <-- Strict taxonomy & gateway rules for Gemini
│   └── pipeline_build/            <-- Offline build & indexing scripts
│       ├── build_faiss_index.py   <-- Single-pass vector & metadata index builder
│       ├── generate_clip_metadata.py <-- Standalone metadata extraction tool
│       └── run_all_builds.py      <-- Unified builder execution entrypoint
│
└── frontend/                      <-- React + Vite + TypeScript Client UI
    ├── src/
    │   ├── components/            <-- DiscoverHeader, ChatMessage, ChatInput, ProductModal
    │   ├── pages/                 <-- DiscoverPage, HomePage
    │   ├── services/              <-- API search integration
    │   ├── index.css              <-- Luxury tokens, Glassmorphism & GPU keyframes
    │   └── App.tsx                <-- Router configuration
    ├── package.json
    └── vite.config.ts
```

---

## 🚀 Quick Start Guide

### 1. Backend Setup & Pipeline Indexing
```bash
# Clone repository & navigate to root
cd jwellery-Recomennder-System

# Create virtual environment & install backend requirements
python -m venv venv
venv\Scripts\activate      # On Windows
# source venv/bin/activate # On Linux/macOS

pip install -r backend/requirements.txt # installs fastapi uvicorn faiss-cpu torch transformers openai requests pillow python-dotenv

# Set your NVIDIA API key in .env
echo NVIDIA_API_KEY=your_nvidia_api_key_here > .env

# Build FAISS index and metadata (Run once)
python backend/pipeline_build/run_all_builds.py

# Start FastAPI server (Port 8000)
python backend/main.py
```

### 2. Frontend Setup & Launch
```bash
# Open a new terminal in frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite React dev server (Port 5173 / 8080)
npm run dev
```

---

## 📡 Core API Endpoints

### `POST /api/search`
* **Content-Type**: `multipart/form-data`
* **Form Fields**:
  * `query` (optional string): Text search prompt or sketch description.
  * `file` (optional image): Uploaded image or sketch drawing file.
  * `limit` (integer, default `10`): Number of results to return (`5`, `10`, `15`, `20`, `30`, `40`).
  * `category` (string, default `"All"`): Explicit category override.

### `GET /api/collection`
* Returns curated default items from the luxury collection.

---

## ⚖️ License & Attribution

Designed and developed for high-precision luxury jewellery retrieval combining generative vision LLMs with sub-millisecond neural similarity search.
