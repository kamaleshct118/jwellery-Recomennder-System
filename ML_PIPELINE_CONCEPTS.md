# Technical Concept Guide: End-to-End Multimodal Search Pipeline

> **Document**: `ML_PIPELINE_CONCEPTS.md`  
> **Scope**: Conceptual step-by-step walkthrough of how Aurum retrieves and ranks jewellery (aligned with `backend/`).

---

## Overview: Pre-Filtered Two-Stage Retrieval

```
[ User Input: Text / Photo / Sketch / Screenshot ]
                       │
                       ▼
[ Step 1: Intent Normalization & image_kind Classification ]
  (Google Gemini 2.5 Flash — backend/gateway.py)
                       │
                       ▼
[ Step 2: Shared Cross-Modal Embedding & Fusion ]
  (CLIP Text/Vision Encoders — backend/encoder.py + search_engine.py)
                       │
                       ▼
[ Step 3: Unit-Length Normalization ]
  (Rescales fused 512-dim vector to length 1.0)
                       │
                       ▼
[ Step 4: Pre-Filtered Vector Retrieval ]
  (Filters attributes BEFORE exact FAISS dot-product scoring — backend/retriever.py)
                       │
                       ▼
[ Step 5: Honest Re-Ranking & Item Hydration ]
  (Uninflated similarity + strong metadata overlap — backend/reranker.py)
```

---

## Step 1: Intent Normalization & `image_kind` Classification

Raw user inputs vary widely: conversational text, retail photos, hand-drawn sketches, or screenshots containing only text. Before running neural encoders:
- Exact greetings and bare category pills take fast-paths that skip LLM latency.
- Other queries go to **Google Gemini 2.5 Flash** (`backend/gateway.py`), which checks whether the request relates to jewellery, rewrites verbose text into concise descriptive terms, and assigns an explicit `image_kind`:
  - **`photo`**: Real photograph of a jewellery piece.
  - **`sketch`**: Hand-drawn sketch or line drawing.
  - **`text_only`**: Pure text query or screenshot containing text without a jewellery photo.
- Results are cached using a SHA-256 hash of raw image bytes plus normalized text.

---

## Step 2: Shared Cross-Modal Space (CLIP)

Aurum uses **`openai/clip-vit-base-patch32`** to project both text and images into the same 512-dimensional vector space:
- **Text Encoder**: Turns rewritten query phrases into a 512-dim semantic vector.
- **Vision Encoder**: Pads non-square images onto a white square canvas (preventing edge cropping) and turns the image pixels into a 512-dim visual vector.

Because text and images share coordinates, the system can search catalog photos using text, photos, or a blend of both.

---

## Step 3: `image_kind`-Aware Vector Fusion

Rather than blending every image blindly, weights adapt to `image_kind`:

- **`text_only` (or no image)**: `100%` text, `0%` image. The vision encoder is **skipped completely** so screenshot/paper backgrounds never distort the search vector.
- **`sketch`**: `95%` text, `5%` image. Hand-drawn paper doodles introduce strong domain mismatch for CLIP, so Gemini's description carries the query with a faint visual cue.
- **`photo` (image only)**: `25%` text, `75%` image. Visual similarity leads, anchored by Gemini's description.
- **`photo` (image + text)**: `55%` text, `45%` image. User refinement terms (such as metal or occasion) slightly outweigh raw appearance.

---

## Step 4: Unit-Length Normalization

Blending two vectors changes the combined vector's length. Rescaling the fused vector back to unit length (`1.0`) ensures the inner product with catalog vectors (also unit-normalized at build time) measures pure cosine similarity (angle), independent of magnitude.

---

## Step 5: Pre-Filtered Retrieval (FAISS `IndexFlatIP`)

The current catalog contains **490 images** (`necklace`: 301, `ring`: 189) indexed in an exact `IndexFlatIP` (`jewellery_faiss.index`).

- **When filters are active** (`category`, `metal`, `stone`, or `occasion`): The retriever filters candidate indices **first**, then reconstructs only those vectors from FAISS and computes exact dot products. This prevents post-filtering from starving rare attribute combinations.
- **When no filters are active**: FAISS searches the top `max(40, top_k * 2)` candidates directly in RAM.

---

## Step 6: Honest Multi-Factor Re-Ranking

Each surviving candidate receives an uninflated score between `0.0` and `1.0`:

1. **Exact Vector Similarity** (`75%` default / `65%` for metal-specific queries): Cosine similarity between query and product vectors, clamped to `[0.0, 1.0]`.
2. **Strong Metadata Overlap** (`25%` default / `35%` for metal-specific queries): Fraction of normalized query terms (including multi-word phrases like `"white gold"`) found in the item's `primary` attribute labels or strong `raw_scores >= 0.20`. Noisy `secondary` labels are ignored.

There is no artificial score boosting (`0.70 + raw * 0.45`) and no placebo norm-based quality score. Scores are blended only gently (`10%`, capped at the item's own score) with gateway confidence so low matches remain low.

Final labels communicate relevance honestly:
- **`Top Match`** (`>= 0.55`)
- **`Strong Match`** (`>= 0.35`)
- **`Similar Style`** (`< 0.35`)

---

## Summary Table

| Stage | Module | Role |
| :--- | :--- | :--- |
| Intent & Security | `backend/gateway.py` | Validate jewellery intent, classify `image_kind`, cache via SHA-256. |
| Feature Encoding | `backend/encoder.py` | Produce 512-dim L2-normalized CLIP text/image vectors. |
| Modality Fusion | `backend/search_engine.py` | Weight text vs. image according to `image_kind` and normalize. |
| Pre-Filtered Retrieval | `backend/retriever.py` | Filter attributes before scoring exact dot products in FAISS. |
| Honest Re-Ranking | `backend/reranker.py` | Score without inflation, label relevance, and hydrate items. |
