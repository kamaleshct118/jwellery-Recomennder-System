# Aurum Multimodal Jewellery Search & Recommendation Engine

> **Developer Quickstart & Local Setup Guide**  
> **Document**: `DEVELOPER_SETUP_GUIDE.md`

---

## 📋 System Requirements & Stack Overview

- **Operating System**: Windows / Linux / macOS
- **Language & Runtime**: Python 3.10+ & Node.js 18+ (bun / npm)
- **Backend Framework**: FastAPI (Uvicorn web server)
- **AI Models**: OpenAI CLIP (`openai/clip-vit-base-patch32`) & Step 3.7 Flash (NVIDIA API)
- **Vector Search Engine**: FAISS (`IndexFlatIP`)
- **Frontend Framework**: React 18, TypeScript, TailwindCSS, Vite

---

## 📂 Physical Directory Layout

```
jwellery-Recomennder-System/
│
├── data/                              <-- External Data Directory
│   ├── tanishq-jewellery-dataset/     <-- Product catalog images
│   └── faiss_index/                   <-- Unified vector index & metadata artifacts
│       ├── jewellery_faiss.index      <-- FAISS Inner Product search index
│       ├── image_embeddings.npy       <-- Dense 512-dim PyTorch NumPy matrix
│       └── metadata.json              <-- Unified array (Vector Index -> Image Path & Attributes)
│
├── backend/                           <-- FastAPI Backend Server
│   ├── config.py                      <-- Settings & path resolution pointing to ../data/
│   ├── schemas.py                     <-- Pydantic API schemas
│   ├── search_engine.py               <-- Multimodal search & retrieval engine
│   ├── routes.py                      <-- REST API endpoints (/api/search, /api/collection)
│   ├── main.py                        <-- Server startup & lifespan manager
│   └── pipeline_build/                <-- Offline indexing & metadata tools
│       ├── build_faiss_index.py       <-- Single-pass CLIP vector & metadata builder
│       └── run_all_builds.py          <-- Master offline build orchestrator
│
├── frontend/                          <-- React + Vite Client
│   ├── src/
│   │   ├── services/api.ts            <-- API client configured for localhost:8000
│   │   └── App.tsx
│   └── package.json
│
├── .env                               <-- Centralized environment variables
└── DEVELOPER_SETUP_GUIDE.md           <-- Local setup guide (This file)
```

---

## 🛠️ Step-by-Step Local Setup Instructions

### Step 1: Environment Variables Configuration
Create a `.env` file in the project root directory:

```env
NVIDIA_API_KEY="YOUR_NVIDIA_API_KEY_HERE"
```

---

### Step 2: Backend Setup & Python Dependencies

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create and activate a Python Virtual Environment:
   ```bash
   python -m venv venv
   # On Windows PowerShell:
   .\venv\Scripts\Activate.ps1
   # On Linux/macOS:
   source venv/bin/activate
   ```

3. Install required Python packages:
   ```bash
   # For CPU-only systems (Linux / Windows / macOS):
   pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu

   # Or for NVIDIA CUDA GPU systems:
   pip install torch torchvision

   # Then install remaining backend requirements:
   pip install -r requirements.txt
   ```

---

### Step 3: Run Unified 1-Pass Offline Build Pipeline

Before running the FastAPI backend for the first time, generate the vector index and unified metadata artifact in a single pass over your dataset:

```bash
# Run the single-pass unified builder
python pipeline_build/build_faiss_index.py
```
*Or via the master orchestrator:*
```bash
python pipeline_build/run_all_builds.py
```

> **Note**: This will extract 512-dim visual vectors AND zero-shot taxonomy attributes in 1 pass, writing `jewellery_faiss.index`, `image_embeddings.npy`, and `metadata.json` directly into `data/faiss_index/`.

---

### Step 4: Start the FastAPI Backend Server

Run the backend server using Uvicorn:

```bash
cd backend
python main.py
```
*Or using uvicorn directly:*
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

- **API Base URL**: `http://localhost:8000`
- **Swagger Documentation**: `http://localhost:8000/docs`
- **Static Image Mount**: `http://localhost:8000/images/`

---

### Step 5: Frontend Setup & Running Client UI

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install Node.js dependencies:
   ```bash
   npm install
   # or with bun
   bun install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   # or with bun
   bun run dev
   ```

4. Open `http://localhost:5173` in your browser to interact with the visual recommender interface!

---

## 📡 Essential API Contracts

### 1. Multimodal Search Endpoint
- **URL**: `POST /api/search`
- **Payload**:
  ```json
  {
    "query": "Floral gold ring for wedding",
    "image_data": "data:image/jpeg;base64,...",
    "limit": 10,
    "category": "Rings"
  }
  ```

### 2. Collection Random Sample Endpoint
- **URL**: `GET /api/collection`
- **Response**: Returns sample product cards for UI grid display.
