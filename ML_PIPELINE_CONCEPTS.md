# Technical Concept Guide: End-to-End Multimodal Search Pipeline (Aurum v2)

> **Document**: `ML_PIPELINE_CONCEPTS.md`  
> **Scope**: Conceptual step-by-step walkthrough of how Aurum v2 retrieves and ranks jewellery (aligned with `backend/`).

---

## Overview: Pre-Filtered Two-Stage Retrieval

```mermaid
flowchart TD
    In["Input: Text · Retail Photo · Sketch · Screenshot"] --> Gate{"Greeting or bare category?"}
    Gate -->|"Greeting"| Show["Curated Showcase"]
    Gate -->|"Category"| V["Step 2: Marqo-FashionSigLIP Shared 768-D Space"]
    Gate -->|"Complex"| GW["Step 1: Gemini Flash-Lite Gateway (SHA-256 TTL Cache)"]
    GW --> Kind{"image_kind"}
    Kind -->|"text_only"| W1["1.00 text + 0.00 image (skips vision encoder)"]
    Kind -->|"sketch"| W2["0.95 text + 0.05 image (suppresses paper noise)"]
    Kind -->|"photo"| W3["0.25/0.75 photo-only · 0.55/0.45 hybrid"]
    W1 --> V
    W2 --> V
    W3 --> V
    V --> Norm["Step 3: L2 Unit Normalization (length = 1.0)"]
    Norm --> Pre["Step 4: Pre-Filter (category, metal, stone, occasion)"]
    Pre --> FAISS["Exact Dot Product (FAISS IndexFlatIP, 0.05 ms p50)"]
    FAISS -->|"0 matches"| Relax["Relax: occasion -> stone -> metal"]
    Relax --> Rank["Step 5: Honest Score + Soft Synonym Boosts + MMR (lambda = 0.80)"]
    FAISS --> Rank
    Rank --> Out["Hydrated Top-K Jewellery Results"]
```

---

## Step 1: Intent Normalization & `image_kind` Classification

Raw user inputs vary widely: conversational text, retail photos, hand-drawn sketches, or screenshots containing only text. Before running neural encoders:
- Exact greetings and bare category pills take fast-paths that skip LLM latency.
- Other queries go to **Google Gemini (`gemini-flash-lite-latest`)** (`backend/gateway.py`), which checks whether the request relates to jewellery, rewrites verbose text into concise descriptive terms, allow-lists extracted attributes, and assigns an explicit `image_kind`:
  - **`photo`**: Real photograph of a jewellery piece.
  - **`sketch`**: Hand-drawn sketch or line drawing.
  - **`text_only`**: Pure text query or screenshot containing text without a jewellery photo.
- Results are cached using a SHA-256 hash of raw image bytes plus normalized text.

---

## Step 2: Shared Cross-Modal Space (`Marqo/marqo-fashionSigLIP`)

Aurum v2 uses **`Marqo/marqo-fashionSigLIP`** (via `open_clip`, with `transformers` `openai/clip-vit-base-patch32` 512-D fallback) to project both text and images into the same **768-dimensional** ViT-B/16 vector space (`14×14 = 196` patches — 4× finer visual detail than ViT-B/32's `7×7 = 49` patches):
- **Text Encoder**: Turns rewritten query phrases into a 768-D semantic vector.
- **Vision Encoder**: Pads non-square images onto a white square canvas (preventing edge cropping) and turns image pixels into a 768-D visual vector.

At offline index-build time (`backend/pipeline_build/build_faiss_index.py`), attributes are assigned using multi-prompt ensembling (`PROMPT_ENSEMBLE_MAP`), SigLIP `sigmoid(logit_scale * dot + logit_bias)` scoring, and ground-truth folder labels for `jewellery_type`.

---

## Step 3: `image_kind`-Aware Vector Fusion

Rather than blending every image blindly, weights adapt to `image_kind`:

- **`text_only` (or no image)**: `100%` text, `0%` image. The vision encoder is **skipped completely** so screenshot/paper backgrounds never distort the search vector.
- **`sketch`**: `95%` text, `5%` image. Hand-drawn paper doodles introduce strong domain mismatch, so Gemini's description carries the query with a faint visual cue.
- **`photo` (image only, generic fallback)**: `0%` text, `100%` image. Skips text encoding so `"jewellery"` never dilutes the photo vector.
- **`photo` (image only, described)**: `25%` text, `75%` image. Visual similarity leads, anchored by the canonical description.
- **`photo` (image + text)**: `55%` text, `45%` image. User refinement terms (such as metal or occasion) slightly outweigh raw appearance.

---

## Step 4: Unit-Length Normalization

Blending two vectors changes the combined vector's length. Rescaling the fused vector back to unit length (`1.0`) ensures the inner product with catalog vectors (also unit-normalized at build time) measures pure cosine similarity (angle), independent of magnitude.

---

## Step 5: Pre-Filtered Retrieval & Graceful Relaxation (FAISS `IndexFlatIP`)

The current index contains **486 unique catalog images** (`necklace`: 297, `ring`: 189; 4 SHA-256 duplicates skipped from 490 raw files) stored in an exact 768-D `IndexFlatIP` (`jewellery_faiss.index`).

- **When filters are active** (`category`, `metal`, `stone`, or `occasion`): The retriever filters candidate indices **first**, then reconstructs only those vectors from FAISS and computes exact dot products. This prevents post-filtering from starving narrow attribute combinations.
- **Graceful relaxation**: If no items satisfy all active filters, the orchestrator relaxes them sequentially (`occasion → stone → metal`, keeping `category` locked) so users still see relevant pieces.
- **MMR candidate pool**: Fetches up to `min(max(top_k * 2, top_k), MAX_TOP_K * 2)` candidates for downstream diversity re-ranking.

---

## Step 6: Honest Re-Ranking, Soft Boosts & MMR Diversity

Each surviving candidate receives an uninflated score between `0.0` and `1.0`:

1. **Exact Vector Similarity** (`75%` default / `65%` for metal-specific queries): Cosine similarity between query and product vectors, clamped to `[0.0, 1.0]`.
2. **Strong Metadata Overlap** (`25%` default / `35%` for metal-specific queries): Fraction of normalized query terms (including multi-word phrases like `"white gold"`) found in the item's `primary` attribute labels, high-confidence `keywords`, or strong `raw_scores >= 0.20`. Noisy `secondary` labels are ignored.
3. **Soft Intent Boosts** (capped at `+0.15`): Adds `+0.05` for an exact LLM-extracted attribute match or `+0.025` for a synonym group match (e.g., `white gold ↔ platinum ↔ silver`).
4. **MMR Diversity (`λ = 0.80`)**: Re-orders the top results using 80% relevance / 20% visual diversity to prevent near-duplicate product photos from dominating top slots.

Scores are blended gently (`10%`, capped at the item's own score) with gateway confidence so low matches remain low. Final labels:
- **`Top Match`** (`>= 0.55`)
- **`Strong Match`** (`>= 0.35`)
- **`Similar Style`** (`< 0.35`)

> **Benchmark details:** See [`MODEL_EVALUATION.md`](./MODEL_EVALUATION.md) for the offline CLIP ViT-B/32 vs. `Marqo/marqo-fashionSigLIP` evaluation and v2.1 tuning notes.

---

## Summary Table

| Stage | Module | Role |
| :--- | :--- | :--- |
| Intent & Security | `backend/gateway.py` | Validate jewellery intent, sanitize & allow-list attributes, classify `image_kind`, cache via SHA-256. |
| Feature Encoding | `backend/encoder.py` | Produce 768-D L2-normalized `Marqo/marqo-fashionSigLIP` vectors (CLIP 512-D fallback). |
| Modality Fusion | `backend/search_engine.py` | Weight text vs. image by `image_kind`, skip inactive encoders, and normalize. |
| Pre-Filtered Retrieval | `backend/retriever.py` | Filter attributes before scoring exact dot products in FAISS; relax if empty. |
| Honest Re-Ranking & MMR | `backend/reranker.py` | Score without inflation, apply soft synonym boosts, diversify with MMR (`λ = 0.80`). |
