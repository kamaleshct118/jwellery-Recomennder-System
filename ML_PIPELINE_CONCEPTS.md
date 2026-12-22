# Technical Concept Guide: End-to-End Multimodal Search Pipeline

> **Document Identifier**: `theoretical_pipeline_guide.md`  
> **Topic**: Technical Concepts & Step-by-Step System Flow  
> **Constraint Checklist**: 
> - [x] No story-telling or metaphors (no warehouses, curators, etc.)  
> - [x] No mathematical formulas or LaTeX equations  
> - [x] Pure technical step-by-step conceptual pipeline  

---

## Process Overview: The Two-Stage Search Architecture

The system operates as a two-stage retrieval pipeline designed to balance sub-second search speed with fine-grained precision.

```
[ Raw User Query: Text / Image ]
               │
               ▼
[ STEP 1: Feature Extraction & Embedding ]
(Text Transformer & Vision Transformer)
               │
               ▼
[ STEP 2: Cross-Modal Alignment & Vector Fusion ]
(Blends text and vision into one combined direction)
               │
               ▼
[ STEP 3: Stage 1 - Fast Candidate Retrieval ]
(Scans RAM index to pull top 40 candidate IDs)
               │
               ▼
[ STEP 4: Stage 2 - Category Metadata Filtering ]
(Hard logic check: drops products failing category match)
               │
               ▼
[ STEP 5: Stage 2 - Exact Re-ranking & Scoring ]
(Computes exact similarity and Orders final results)
```

---

## Step 1: Feature Extraction & Concept Translation

When a user submits a query, raw unstructured data (words or image pixels) cannot be directly searched. The pipeline first converts these inputs into dense numerical representations called **embeddings**.

- **Text Processing**: The text string is split into tokens and processed through a Text Transformer network. This converts words into a fixed list of 512 numerical values that capture the semantic meaning of the phrase.
- **Image Processing**: The raw RGB image is cropped, resized, and processed through a Vision Transformer network. This converts visual patterns (shapes, colors, textures) into a separate list of 512 numerical values.

---

## Step 2: Shared Cross-Modal Space Alignment

In traditional AI, text models and image models operate in isolated spaces. This system uses **CLIP**, a model trained to align text and visual representations into a single **Shared Conceptual Space**.

- Words describing a concept (e.g., *"gold ring"*) and a photograph displaying that concept are assigned nearly identical numerical coordinates.
- This alignment allows the system to compare a written text query directly against a database of product photos without needing manual text tags for every image.

---

## Step 3: Modality Weighting & Vector Fusion

Depending on what the user submits, the system shifts how it blends the numerical representations:

### 1. Text-Only Mode
When the user submits text only, the system uses 100% of the text representation and ignores image processing.

### 2. Image-Only Mode
When the user submits an image only:
- Step 3.7 Flash (NVIDIA API) generates a text description of the image.
- The system blends 70% of the image representation with 30% of the generated text description to anchor the visual search.

### 3. Hybrid Mode (Text + Image)
When the user submits both an image AND text (e.g., uploading a chain photo and typing *"make it rose gold"*):
- The image provides the visual shape and structure (40% weight).
- The text provides explicit material constraints (60% weight).
- The system combines these two directional signals into a single blended search concept.

---

## Step 4: Vector Length Normalization

After blending text and image representations, the resulting combined numbers change in magnitude (length). 

To ensure fair comparison across all products in the database:
- The system rescales the blended vector so its overall magnitude is standardized to 1.0.
- This preserves the *direction* of the search concept (what the user is looking for) while normalizing the *scale*, allowing the computer to measure similarity purely by the angle between vectors.

---

## Step 5: Stage 1 - Fast Candidate Retrieval (FAISS)

Searching millions of detailed product records one-by-one is too slow. To solve this, the pipeline uses a two-stage funnel strategy.

- **Objective**: Rapidly eliminate 99.9% of irrelevant items.
- **Mechanism**: The system sends the standardized search vector to an in-memory index (FAISS). 
- **Operation**: The index instantly scans pre-computed product clusters stored in RAM and retrieves the top 40 candidate product IDs.
- **Trade-off**: Prioritizes extreme speed over absolute precision.

---

## Step 6: Stage 2 - Deterministic Category Filtering

Once the top 40 candidates are retrieved, the pipeline enters Stage 2 for high-precision refinement.

- **Logic Check**: If the user selected a specific product category (e.g., *"Rings"*), the backend checks the category tag of each candidate item.
- **Normalization**: The code strips trailing plural letters (e.g., converting *"Rings"* to *"ring"*) to prevent string mismatch bugs.
- **Discard Operation**: Any candidate item whose category does not match the requested filter is immediately dropped from the candidate list (e.g., removing a necklace that appeared during a ring search).

---

## Step 7: Stage 2 - Exact Re-Ranking & Final Scoring

For all candidate items that survive category filtering, the backend calculates a final precise match score combining three signals:

1. **Exact Vector Similarity (50% weight)**:  
   The backend pulls the raw, un-compressed vector for the candidate item from RAM and computes the exact numerical dot-product against the user's search vector. This removes any approximation errors introduced during Stage 1 retrieval.

2. **Metadata Tag Match (30% weight)**:  
   The system counts how many words from the user's search query explicitly match the product's catalog tags (e.g., checking if the tag *"gold"* appears in both).

3. **Quality Signal (20% weight)**:  
   A baseline confidence score ensuring the vector representation is clean and clear.

---

## Step 8: Hydration & Payload Delivery

- The candidate items are sorted in descending order by their final combined match score.
- The top requested number of products (e.g., top 20) are hydrated with their titles, prices, descriptions, and image URLs from the product metadata catalog.
- The structured list is serialized into JSON and returned to the client application.

---

## Summary of the Two-Stage Funnel Design

| Pipeline Stage | Purpose | Processing Location | Outcome |
| :--- | :--- | :--- | :--- |
| **Input Processing** | Convert words/pixels to numbers | PyTorch (CPU / GPU) | Two 512-value lists |
| **Modality Fusion** | Combine & normalize weights | Python / NumPy | One 512-value search vector |
| **Stage 1 Retrieval** | Broad fast candidate search | FAISS Index in RAM | Shortlist of 40 Product IDs |
| **Stage 2 Filtering** | Remove category mismatches | Python Logic | Cleaned Shortlist |
| **Stage 2 Re-Ranking** | Compute exact match scores | NumPy & Metadata Logic | Final Ordered Product List |
