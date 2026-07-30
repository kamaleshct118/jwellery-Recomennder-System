# Aurum Jewellery Search & Multimodal Recommendation Engine

![Aurum Architecture](https://img.shields.io/badge/Architecture-Multimodal_CLIP_%2B_FAISS-gold)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI_Python_3.10-blue)
![React](https://img.shields.io/badge/Frontend-React_18_TypeScript-cyan)

Aurum is an end-to-end, production-grade multimodal jewellery recommender system powered by **OpenAI CLIP**, **Google Gemini 2.5 Flash**, and **FAISS (Facebook AI Similarity Search)**. It enables instant visual similarity search, text query filtering, and hybrid visual-text constraint matching across retail product catalogs.

---

## 📚 Complete Project Documentation Index

| Document File | Topic / Target Audience | Description |
| :--- | :--- | :--- |
| 📖 **[DEVELOPER_SETUP_GUIDE.md](./DEVELOPER_SETUP_GUIDE.md)** | **Local Quickstart & Execution** | Step-by-step instructions to set up virtualenvs, install dependencies, run offline indexing, and launch backend & frontend servers locally. |
| 🛡️ **[GATEWAY_AND_DEFENSIVE_LAYERS.md](./GATEWAY_AND_DEFENSIVE_LAYERS.md)** | **Security & Defensive Architecture** | Deep-dive documentation covering Gemini Gateway, Circuit Breakers, Aspect-ratio Letterboxing, Secondary tag safety valves, and Hybrid confidence formulas. |
| 🏗️ **[ARCHITECTURE_README.md](./ARCHITECTURE_README.md)** | **Backend Architecture Reference** | Detailed technical post-mortem tracking the data flow from client Base64 ingestion to Gemini cognitive gateway, vector weighting, FAISS candidate retrieval, and 2-layer matrix re-ranking. |
| 🧠 **[ML_PIPELINE_CONCEPTS.md](./ML_PIPELINE_CONCEPTS.md)** | **Machine Learning Concept Guide** | A formula-free conceptual explanation of latent space alignment, two-stage vector retrieval, and zero-shot taxonomy auto-annotation. |

---

## ⚡ Quick System Overview

```
[ User Input: Text / Base64 Image ]
                 │
                 ▼
 [ 1. Gemini Intent Gateway ]       <-- Strips noise & extracts structured JSON constraints
                 │
                 ▼
 [ 2. Multimodal Vector Fusion ]    <-- Blends text & image into 512-dim L2-normalized vector
                 │
                 ▼
 [ 3. Stage 1: FAISS RAM Search ]  <-- Sub-10ms candidate retrieval (Top 40)
                 │
                 ▼
 [ 4. Stage 2: Category Filter ]   <-- Hard taxonomy filter (Pluralization normalized)
                 │
                 ▼
 [ 5. Exact Matrix Re-Ranking ]    <-- Dense matrix dot product re-scoring
                 │
                 ▼
 [ 6. Hydration & Response ]       <-- Returns top K product items to React UI
```

---

## 📂 Project Repository Topology

```
jwellery-Recomennder-System/
├── README.md                      <-- Main Documentation Hub (This file)
├── DEVELOPER_SETUP_GUIDE.md       <-- Local working & setup instructions
├── ARCHITECTURE_README.md         <-- End-to-end backend technical flow
├── ML_PIPELINE_CONCEPTS.md        <-- Machine learning theory & conceptual guide
│
├── data/                          <-- External Data Storage (Dataset, JSON, FAISS)
│   ├── tanishq-jewellery-dataset/
│   ├── tanishq_metadata.json
│   └── faiss_index/
│
├── backend/                       <-- Clean FastAPI Backend Server
│   ├── config.py
│   ├── schemas.py
│   ├── search_engine.py
│   ├── routes.py
│   ├── main.py
│   └── pipeline_build/            <-- Offline build & indexing scripts
│
└── frontend/                      <-- React + Vite + TypeScript Client UI
```

---

## 🚀 Quick Launch Command Summary

```bash
# 1. Install & Build Offline Index (Run once)
python backend/pipeline_build/run_all_builds.py

# 2. Run Backend API Server (Port 8000)
cd backend && python main.py

# 3. Run Frontend UI Client (Port 5173)
cd frontend && npm run dev
```
