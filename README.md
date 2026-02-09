# Aurum: AI-Powered Jewellery Discovery Platform

## Overview
Aurum is a premium, AI-driven jewellery discovery platform that allows users to search for jewellery using both text and images. By leveraging advanced multimodal search architectures, Aurum understands user intent, analyzes visual inputs, and retrieves the perfect jewellery pieces from a curated collection.

## Key Features
- **Multimodal Search**: Search using text queries, image uploads, or both simultaneously.
- **AI Intent Normalization**: Uses **Google Gemini 2.5 Flash** to analyze user input, rewrite queries, and extract structured attributes (e.g., metal type, gemstone, style).
- **Semantic Image Search**: Utilizes **OpenAI CLIP** and **FAISS** for high-performance vector similarity search.
- **Weighted Fusion**: Intelligently combines text and image search results based on input type (Text-Only, Image-Only, or Hybrid).
- **Interactive UI**: A modern, responsive React frontend with premium aesthetics, smooth animations using Framer Motion, and a chat-like interface.

## Tech Stack

### Frontend
- **Framework**: React (Vite)
- **Styling**: TailwindCSS
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Networking**: Fetch API

### Backend
- **Framework**: FastAPI
- **AI/ML Models**:
    - **LLM**: Google Gemini 2.5 Flash (via `google-generativeai`)
    - **Embeddings**: CLIP (Contrastive Language-Image Pre-Training)
    - **Vector Search**: FAISS (Facebook AI Similarity Search)
- **Data Handling**: Pandas, NumPy, Pillow

## Prerequisites
Ensure you have the following installed:
- **Python 3.8+**
- **Node.js 16+** & **npm**
- **Git**

## Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd CapstoneProj-2
```

### 2. Backend Setup
Navigate to the server directory and set up the Python environment.

```bash
cd server
```

**Create and Activate Virtual Environment:**
*   **Windows:**
    ```bash
    python -m venv venv
    .\venv\Scripts\activate
    ```
*   **Mac/Linux:**
    ```bash
    python3 -m venv venv
    source venv/bin/activate
    ```

**Install Dependencies:**
```bash
pip install -r requirements.txt
```

**Configure Environment Variables:**
Create a `.env` file in the `server` directory and add your Google Gemini API key:
```ini
GOOGLE_API_KEY=your_gemini_api_key_here
```

**Build Search Index (First Time Only):**
Before running the server, you need to generate the embeddings and build the FAISS index.
```bash
python scripts/build_index.py
```
*This process may take a few minutes depending on your hardware, as it downloads the dataset and generates embeddings.*

### 3. Frontend Setup
Open a new terminal, navigate to the client directory, and install dependencies.

```bash
cd client
npm install
```

## Running the Application

### Step 1: Start the Backend Server
In your **backend terminal** (with virtual environment activated):

```bash
cd server
python main.py
```
*The server will start on `http://localhost:8000`.*

### Step 2: Start the Frontend Application
In your **frontend terminal**:

```bash
cd client
npm run dev
```
*The application will be accessible at `http://localhost:5173` (or the port shown in your terminal).*

## Project Structure

```
CapstoneProj-2/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # UI Components (Chat, Navbar, Gallery)
│   │   ├── pages/          # Application Pages (Discover, About, Collection)
│   │   ├── services/       # API Integration
│   │   └── ...
│   └── ...
│
├── server/                 # FastAPI Backend
│   ├── api/                # API Endpoints
│   ├── core/               # Configuration settings
│   ├── services/           # Search Logic (Gemini, CLIP, FAISS)
│   ├── models/             # Pydantic Models
│   ├── scripts/            # Utility scripts (Index Builder)
│   ├── faiss_index/        # Generated Vector Index (after build)
│   ├── main.py             # Server Entry Point
│   └── requirements.txt    # Python Dependencies
│
└── README.md
```

## Troubleshooting
- **CORS Errors**: If you encounter CORS issues, ensure the backend `CORS_ORIGINS` setting in `server/core/config.py` allows your frontend's origin (default is `*` for development).
- **Model Loading**: First-time startup might be slow as it loads the CLIP model. Ensure you have a stable internet connection.
- **Index Nof Found**: If the server fails to start saying index not found, run `python scripts/build_index.py` first.


# 🔍 Jewellery Search System – Data Flow Overview

This document describes the end-to-end data flow of the **HeroSearch** jewellery search system, covering frontend input handling, intelligent multimodal search, and response generation.

---

## 🧭 High-Level Architecture

The system operates in **three main stages**:

1. **Client-Side Input (Frontend)**
2. **Intelligent Analysis & Retrieval (Backend + AI)**
3. **Response Generation & Display**

---

## 🔄 System Data Flow Diagram

```mermaid
flowchart TD
    A[User Interaction<br/>HeroSearch Component] --> B[Frontend Data Preparation]

    B -->|Text Query| C[POST /api/search]
    B -->|Image Upload → Base64| C
    B -->|Multimodal Input| C

    C --> D[API Layer<br/>server/api/endpoints.py]

    D -->|Decode Base64| E[SearchEngine.search]

    %% Intent Analysis
    E --> F[Intent Analysis<br/>Gemini 2.5 Flash]
    F -->|Validate Jewellery| F1[is_valid_jewellery]
    F -->|Classify Intent| F2[Query Type]
    F -->|Normalize Query| F3[Canonical Query]
    F -->|Extract Attributes| F4[Material, Gemstone, Style]

    %% Embedding
    F3 --> G[CLIP Text Encoder]
    B -->|Image| H[CLIP Image Encoder]

    G --> I[Embedding Fusion]
    H --> I

    I -->|Weighted Vector| J[FAISS Vector Search]

    %% Retrieval
    J --> K[ANN Candidate Retrieval<br/>Top 20–50]

    %% Post Processing
    K --> L[Category Filtering]
    L --> M[Re-Ranking<br/>Cosine Similarity]
    M --> N[Confidence Scoring]

    %% Response
    N --> O[Metadata Retrieval]
    O --> P[JSON Response]
    P --> Q[Frontend Results Grid]
```

## 📝 Detailed Data Flow Description

### 1. Data Ingestion (Offline Process)
Before any search can happen, the system builds its "memory" (Index).
- **Source**: Tanishq Jewellery Dataset (Images).
- **Processing**:
  1. **Image Loading**: Iterates through all valid images (`.jpg`, `.png`, etc.).
  2. **Feature Extraction**: Passes each image through **CLIP (Contrastive Language-Image Pre-training)** to generate a 512-dimensional vector (embedding).
  3. **Indexing**: These vectors are stored in a **FAISS (Facebook AI Similarity Search)** index for ultra-fast retrieval.
  4. **Metadata Mapping**: A JSON map (`image_ids.json` & `metadata.json`) links vector IDs back to file paths and attributes (e.g., "Gold", "Necklace").

### 2. Runtime Search Flow (Online Process)

#### Step A: User Input & Frontend
- **User Action**: The user types "gold ring with ruby" or uploads an image of a ring.
- **Frontend**: 
  - Converts uploaded images to **Base64** strings.
  - Packages the query + image + filters into a JSON payload.
  - Sends a `POST /api/search` request to the backend.

#### Step B: Intent Normalization (The "Brain")
- **Service**: Google Gemini 2.5 Flash.
- **Input**: User's raw text and/or image.
- **Action**: 
  - **Validates**: Is this actually jewellery? (Rejects cars, faces, etc.)
  - **Normalizes**: Rewrites vague queries (e.g., "I want a shiny red finger band") into canonical terms ("Gold ring with ruby gemstone").
  - **Classifies**: Determines if the search is text-dominant, image-dominant, or multimodal.

#### Step C: Multimodal Embedding (The "Eyes")
- **Service**: OpenAI CLIP Model.
- **Action**:
  - **Text**: The *rewritten canonical query* is converted into a 512-d vector.
  - **Image**: If provided, the user's image is converted into a 512-d vector.
  - **Fusion**: The system creates a single **Weighted Query Vector**.
    - *Text Only*: 100% Text Vector.
    - *Image Only*: 70% Image Vector + 30% Text Vector (if any).
    - *Multimodal*: 60% Text + 40% Image (configurable weights).

#### Step D: Vector Retrieval (The "Memory")
- **Service**: FAISS.
- **Action**: 
  - Uses the **Weighted Query Vector** to search the index.
  - Retrieves the top ~50 closest vectors (Approximate Nearest Neighbors).
  - These represent the most visually and semantically similar items in the database.

#### Step E: Precision Refinement
- **Filtering**: Removes items that don't match the hard category filter (e.g., if User selected "Earrings", remove "Necklaces").
- **Re-Ranking**: Calculates the **Exact Cosine Similarity** between the query and the shortlist to ensure perfect ordering.
- **Confidence Scoring**: Computes a final match score based on:
  - Visual Similarity (Vector Dot Product).
  - Metadata Match (e.g., Text says "Gold", metadata says "Gold" = Bonus).
  - Image Quality.

#### Step F: Response Construction
- **Action**:
  - Retrieves full details (Image URL, Name, Price, Description) for the top results.
  - Generates a natural language summary (e.g., "I found these gold rings for you...").
  - Returns a JSON response to the frontend.
