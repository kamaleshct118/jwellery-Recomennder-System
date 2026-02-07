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
