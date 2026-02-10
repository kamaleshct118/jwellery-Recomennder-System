# Tanishq Jewellery Semantic Search Engine (Prototype)

This directory contains the initial prototype for a multimodal semantic search system designed for the Tanishq Jewellery dataset. The system utilizes OpenAI's CLIP model for embedding generation, FAISS for efficient vector similarity search, and Google's Gemini 2.5 Flash for advanced intent understanding and query normalization.

## 📂 Project Structure

This prototype is divided into two main Colab notebooks:

1.  **`embedgen.ipynb` (Indexing Pipeline)**
    *   **Purpose:** Handles data ingestion, processing, and index creation.
    *   **Key Functions:**
        *   Downloads the Tanishq Jewellery Dataset from Kaggle.
        *   Initializes the CLIP model (`openai/clip-vit-base-patch32`).
        *   Generates vector embeddings for all images in the dataset.
        *   Extracts and standardizes metadata (consensus-based tagging).
        *   Builds a FAISS index for fast retrieval.
        *   Saves the system state (embeddings, index, metadata) to a local `faiss_index/` directory.

2.  **`querypipeline.ipynb` (Search & Inference Pipeline)**
    *   **Purpose:** Provides the search interface and logic, loading the artifacts created by `embedgen.ipynb`.
    *   **Key Functions:**
        *   **Multimodal Fusion:** Accepts both text descriptions and reference images as input.
        *   **Intent Normalization (Gemini 2.5 Flash):** Uses LLMs to analyze user inputs, validate relevance (filtering out non-jewellery queries), and rewrite loose queries into canonical search terms (e.g., converting "red stone neck piece" -> "ruby necklace").
        *   **Weighted Fusion:** Smartly combines text and image embeddings based on the input type (`text_only`, `image_only`, or `image_text`).
        *   **Two-Stage Search:** Performs initial retrieval using FAISS followed by an exact re-ranking step.
        *   **Confidence Scoring:** Calculates composite scores based on vector similarity, metadata overlap, and intent confidence.

## 🚀 Getting Started

### Prerequisites

*   **Google API Key:** Required for Gemini 2.5 Flash integration. Store this in your environment as `GOOGLE_API_KEY`.
*   **Kaggle API Credentials:** Required to download the dataset programmatically.
*   **Python Environment:** The notebooks are designed to run in Google Colab but can be adapted for local environments.

**Required Libraries:**
```bash
pip install faiss-cpu torch transformers pillow tqdm matplotlib opendatasets gradio accelerate huggingface_hub google-generativeai python-dotenv
```

### Usage Workflow

1.  **Run `embedgen.ipynb` FIRST:**
    *   Execute this notebook to download the data and build the vector index.
    *   Wait for the process to complete. It will create a folder named `faiss_index` containing specific artifacts (`image_embeddings.npy`, `jewellery_faiss.index`, `metadata.json`).

2.  **Run `querypipeline.ipynb` SECOND:**
    *   Ensure the `faiss_index` folder generated in the previous step is accessible.
    *   Configure your `GOOGLE_API_KEY`.
    *   Run the notebook to initialize the search engine.
    *   Use the `unified_search()` function or the Gradio interface (if enabled) to perform queries.

## 🧠 Key Features

*   **Robust Encoding:** Includes an `EnhancedEncoder` class with hard negative support to improve embedding quality.
*   **Hybrid Intelligence:** Combines the speed of vector search (CLIP/FAISS) with the reasoning capabilities of Large Language Models (Gemini).
*   **Metadata Awareness:** Search results are reranked not just by visual similarity but also by metadata constraints (e.g., ensuring a "gold" query actually returns gold items).
