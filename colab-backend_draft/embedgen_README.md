# EmbedGen: Indexing Pipeline for Tanishq Semantic Search

This notebook (`embedgen.ipynb`) serves as the foundation for the Tanishq Semantic Search Engine. It is responsible for the **Offline Indexing Phase**, where raw images are converted into vector embeddings and organized for efficient retrieval.

## 📋 Table of Contents
1.  [Environment Setup](#environment-setup)
2.  [Dataset Acquisition](#dataset-acquisition)
3.  [Model Initialization](#model-initialization)
4.  [Embedding Generation](#embedding-generation)
5.  [Metadata Extraction](#metadata-extraction)
6.  [Index Creation](#index-creation)
7.  [Output Artifacts](#output-artifacts)

## 🛠️ Key Components

### 1. Environment Setup
*   Installs dependencies: `faiss-cpu`, `torch`, `transformers`, `pillow`, `opendatasets`.
*   Configures `matplotlib` for visualization and `tqdm` for progress tracking.

### 2. Dataset Acquisition
*   automatically downloads the **Tanishq Jewellery Dataset** from Kaggle using `opendatasets`.
*   **Source:** [Kaggle Dataset](https://www.kaggle.com/datasets/sapnilpatel/tanishq-jewellery-dataset)

### 3. Model Initialization (CLIP)
*   Loads **OpenAI's CLIP model (`clip-vit-base-patch32`)**.
*   Implements an **`EnhancedEncoder` class**:
    *   **Robust Image Encoding:** Handles different output formats from the vision model.
    *   **Hard Negative Support:** (Experimental) Logic to refine embeddings based on text contrast.

### 4. Embedding Generation
*   Iterates through the dataset images.
*   Converts each image into a **512-dimensional vector** using the CLIP Vision Transformer.
*   Normalizes vectors for Cosine Similarity search.

### 5. Metadata Extraction
*   Since the raw dataset lacks structured metadata, this notebook implements a **Consensus-Based Auto-Tagging** system (conceptual/placeholder logic in draft).
*   Extracts inferred attributes like `category` (ring, necklace), `material` (gold, diamond), and `color` from file paths or visual classifiers.

### 6. Index Creation (FAISS)
*   Initializes a **FAISS Index** (`IndexFlatIP`) for inner-product (cosine similarity) search.
*   Adds the generated image embeddings to the index.

### 7. Output Artifacts
The notebook saves the entire system state to a local directory `./faiss_index/`:
*   `image_embeddings.npy`: Raw numpy array of all image vectors.
*   `jewellery_faiss.index`: The serialized FAISS index structure.
*   `metadata.json`: Dictionary mapping Image IDs to their attributes.
*   `image_ids.json`: List maintaining the order of images to map index positions back to filenames.

## 🚀 How to Run
1.  Open `embedgen.ipynb` in Google Colab or a local Jupyter environment with GPU support.
2.  Run all cells sequentially.
3.  **Authentication:** You will be prompted for your Kaggle username and key to download the dataset.
4.  Once complete, zip and download the `faiss_index` folder. This folder is **REQUIRED** for the Search Pipeline (`querypipeline.ipynb`).
