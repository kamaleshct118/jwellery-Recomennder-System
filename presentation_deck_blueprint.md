# 💎 Aurum Multimodal Jewellery Recommender System
## Complete 8-Slide Presentation Blueprint & Slide Design Guide

This document contains a slide-by-slide blueprint for building a high-impact presentation deck. Each slide includes **Exact Content**, **Visual Component Placement Layouts**, **Speaker Notes**, and **AI Presentation Generation Prompts** (compatible with Canva, Gamma.app, Pitch.com, or PowerPoint Copilot).

---

## 📌 Presentation Overview
- **Total Slides**: 8 Slides
- **Theme/Palette**: Luxury Dark Mode (`#0D0D0E` background, `#D4AF37` warm gold accents, `#FFFFFF` crisp text, `#1A1A1E` glassmorphism card backgrounds)
- **Design Philosophy**: Minimalist, high contrast, clean visual flow, zero jargon clutter.

---

## 🎬 Slide-by-Slide Blueprint

### 📍 Slide 1: Project Title & Identity
* **Header / Title**: AURUM — Multimodal Jewellery Search & Recommendation Engine
* **Subtitle**: Next-Generation AI Search Powered by Gemini 2.5 Flash, OpenAI CLIP & FAISS Vector Indexing
* **Key Details**:
  * **Presenter**: Kamalesh C T
  * **Domain**: Artificial Intelligence / Multimodal Information Retrieval
  * **Core Value**: Transforming luxury jewellery search using text, images, and sketch intent.

#### 📐 Visual Component Layout
```
+-----------------------------------------------------------------------+
|                                                                       |
|   [LOGO ICON: 💎 Gold Diamond Silhouette]                            |
|                                                                       |
|   TITLE (Large Bold Gold): AURUM AI                                   |
|   SUBTITLE (Clean White): Multimodal Jewellery Recommendation System  |
|                                                                       |
|   -----------------------------------------------------------------   |
|   [Pill Badge 1: Gemini 2.5]  [Pill Badge 2: CLIP]  [Pill Badge 3: FAISS]|
|                                                                       |
|   Presented by: Kamalesh C T                                          |
|                                                                       |
+-----------------------------------------------------------------------+
```

#### 📝 Slide Speaker Notes
> "Welcome everyone. Today I'm presenting Aurum, an end-to-end multimodal search and recommendation engine designed specifically for fine luxury jewellery catalog retrieval."

#### 🎨 AI Prompt for Slide 1
> *Create a luxury dark-mode title slide for a tech presentation named 'AURUM'. Use a deep obsidian black background (#0D0D0E) with elegant gold typography (#D4AF37). Include three pill badges at the bottom for Gemini 2.5, OpenAI CLIP, and FAISS vector index. Clean, modern, minimalist aesthetic.*

---

### 📍 Slide 2: Problem Statement — Keyword vs. Vector Search
* **Header**: Why Traditional Keyword Search Fails in Luxury Commerce
* **Left Box — Traditional Keyword Search (The Problem)**:
  * Rigid text matching fails on natural language (e.g., *"ring with diamond on top"* fails if title is *"Solitaire Band"*).
  * Cannot process hand-drawn user sketches or visual design inputs.
  * Zero-shot classification noise causes category leakage (e.g., payals/anklets showing in ring searches).
* **Right Box — Vector Semantic Search (The Solution)**:
  * Maps text, photos, and hand-drawn sketches into a shared 512-dimensional vector latent space.
  * Understands design motifs, metal finishes, and gemstones semantically without needing exact keyword overlap.
  * Sub-millisecond ANN visual similarity retrieval using FAISS.

#### 📐 Visual Component Layout
```
+-----------------------------------------------------------------------+
|  HEADER: Problem Statement — Keyword Search vs. Vector Search         |
+-----------------------------------++----------------------------------+
|  ❌ TRADITIONAL KEYWORD SEARCH     ||  ✅ AURUM VECTOR RETRIEVAL       |
|  - Fails on abstract descriptions ||  - Fuses visual + text semantics |
|  - Cannot read user sketches      ||  - Parses sketches via OCR + CLIP|
|  - High category noise & leakage  ||  - Strict exact path isolation   |
|  - Requires exact tag match       ||  - Sub-10ms similarity match     |
+-----------------------------------++----------------------------------+
```

#### 📝 Slide Speaker Notes
> "Traditional e-commerce search relies on strict SQL/Elasticsearch tag matching. If a user searches for 'sparkly flower ring' but the database lists 'Solitaire Floral Band', search fails. Aurum solves this using dense multimodal vector embeddings."

#### 🎨 AI Prompt for Slide 2
> *Design a 2-column comparison slide on a dark background. Left column: 'Traditional Keyword Search' with subtle dark red accents. Right column: 'Aurum Vector Search' with glowing warm gold accents. Clean font hierarchy, icon bullet points, high contrast.*

---

### 📍 Slide 3: End-to-End System Pipeline Architecture
* **Header**: System Architecture & Data Flow
* **Flow Steps (Left-to-Right Horizontal Diagram)**:
  1. **User Input**: Text Query / Sketch Image / Filter Options.
  2. **Phase 1 — Gemini Intent Gateway**: Normalizes intent, performs OCR on sketches, strips injection, and validates jewellery context.
  3. **Phase 2 — Multimodal Embedding**: Encodes inputs using CLIP ViT-B/32 into a 512-D L2-normalized vector.
  4. **Phase 3 — FAISS Vector Retrieval**: Sub-millisecond Candidate Search with dynamic $k$-scaling ($40 \rightarrow 80+$ items).
  5. **Phase 4 — Strict Category Filter**: Ground-truth folder path matching blocks category leakage.
  6. **Phase 5 — Response & Hydration**: Multi-factor re-ranking & hydration sent to React Glassmorphism UI.

#### 📐 Visual Component Layout
```
+-----------------------------------------------------------------------+
|  HEADER: System Architecture & Data Flow                              |
|                                                                       |
|  [Input] ➔ [Gemini Gateway] ➔ [CLIP Embedding] ➔ [FAISS Retrieval] ➔ [Strict Filter] ➔ [React UI]
|                                                                       |
|  +-----------------------+  +--------------------------------------+  |
|  | Security Gateway      |  | Performance Highlights               |  |
|  | - Intent Normalization|  | - Latency: < 15ms total search time  |  |
|  | - In-Memory Intent Cache | - Scalability: 10,000+ catalog items |  |
|  +-----------------------+  +--------------------------------------+  |
+-----------------------------------------------------------------------+
```

#### 📝 Slide Speaker Notes
> "Here is our 5-phase pipeline architecture. When a request comes in, it first passes through the Gemini Intent Gateway to validate security and normalize attributes, then gets converted into a 512-dimensional vector by CLIP, searched in RAM by FAISS, filtered by strict category rules, and hydrated for the React UI."

#### 🎨 AI Prompt for Slide 3
> *Create a horizontal process flow diagram slide on a dark luxury background. 5 connected steps with golden glowing arrows: Input -> Gemini Gateway -> CLIP Fusion -> FAISS Vector Search -> Hydrated UI. Place two metric summary boxes at the bottom.*

---

### 📍 Slide 4: Multimodal Embedding Phase — Gemini & CLIP
* **Header**: Deep Dive — Multimodal Embedding & Intent Normalization
* **Left Card — Gemini 2.5 Flash Intent Gateway**:
  * **Role**: Cognitive Intent Gateway & Security Filter.
  * **OCR & Sketch Handoff**: Reads handwritten labels inside user sketches (e.g. *"heart ring"*).
  * **In-Memory Intent Cache**: MD5 hashing caches intent JSON to bypass LLM latency on filter adjustments.
* **Right Card — OpenAI CLIP (ViT-B/32)**:
  * **Role**: 512-Dimensional Joint Latent Space Vector Encoder.
  * **Multimodal Fusion Formula**:
    $$E_{\text{fused}} = \frac{w_t \cdot E_{\text{text}} + w_i \cdot E_{\text{img}}}{\|w_t \cdot E_{\text{text}} + w_i \cdot E_{\text{img}}\|_2}$$
  * **Weights**: Text-Only ($1.0$), Image-Only ($0.7$), Hybrid Text+Image ($0.75 / 0.25$).

#### 📐 Visual Component Layout
```
+-----------------------------------------------------------------------+
|  HEADER: Multimodal Embedding Phase                                   |
+-----------------------------------++----------------------------------+
|  🧠 GEMINI 2.5 FLASH GATEWAY      ||  🧬 OPENAI CLIP (ViT-B/32)       |
|  - Cognitive Intent Analysis      ||  - 512-D Latent Vector Space     |
|  - Sketch & OCR Text Extraction   ||  - L2 Normalized Cosine Fusion   |
|  - Fast In-Memory MD5 Cache       ||  - Text/Image Dynamic Weighting  |
+-----------------------------------++----------------------------------+
|  FORMULA: Fused Vector = Normalize(0.75 * Text_Vec + 0.25 * Image_Vec)|
+-----------------------------------------------------------------------+
```

#### 📝 Slide Speaker Notes
> "Why CLIP and Gemini? Gemini acts as the intelligent brain that understands human intent and sketch handwriting, while OpenAI CLIP projects both visual features and text into a shared 512-dimensional vector space for instant similarity scoring."

#### 🎨 AI Prompt for Slide 4
> *Create a dual-card presentation slide detailing AI models on a dark background. Left card highlights 'Gemini 2.5 Flash Intent Gateway' with an AI brain icon. Right card highlights 'OpenAI CLIP ViT-B/32' with a neural network vector icon. Bottom banner features a mathematical vector fusion formula.*

---

### 📍 Slide 5: High-Speed Vector Retrieval & FAISS
* **Header**: Stage 1 Search — FAISS Sub-Millisecond Vector Retrieval
* **Key Column 1 — FAISS IndexFlatIP**:
  * Operates entirely in RAM for sub-10ms similarity calculation.
  * Uses L2-normalized Inner Product (`IndexFlatIP`), equivalent to Cosine Similarity:
    $$\text{Similarity}(A, B) = A \cdot B = \sum_{i=1}^{512} A_i B_i$$
* **Key Column 2 — Dynamic Candidate Scaling**:
  * Automatically scales retrieval $k$ based on user display limit selection:
    $$\text{Retrieval } k = \max(\text{Config.RERANK\_K}, \text{top\_k} \times 2)$$
  * Guarantees candidate pool safety (40 to 80+ items) even after strict category filtering.

#### 📐 Visual Component Layout
```
+-----------------------------------------------------------------------+
|  HEADER: High-Speed Vector Retrieval via FAISS                       |
|                                                                       |
|  +------------------------+  +-------------------------------------+  |
|  | FAISS IndexFlatIP      |  | Dynamic Candidate Scaling           |  |
|  | - Sub-10ms RAM Search  |  | - Base Pool: Top 40 Candidates      |  |
|  | - Direct Dot Product   |  | - Scaled Pool: top_k * 2            |  |
|  | - Zero Storage I/O     |  | - Prevents Empty Result Sets        |  |
|  +------------------------+  +-------------------------------------+  |
|                                                                       |
|  [ STAT HIGHLIGHT 1: < 10ms Search ]   [ STAT HIGHLIGHT 2: 512 Vector Dims ]
+-----------------------------------------------------------------------+
```

#### 📝 Slide Speaker Notes
> "For search retrieval, we utilize FAISS IndexFlatIP. Because all visual vectors are L2-normalized upon index creation, computing dot product multiplication is mathematically identical to cosine similarity, taking less than 10 milliseconds in RAM."

#### 🎨 AI Prompt for Slide 5
> *Design an engineering performance slide on a dark background. Two main feature cards for FAISS vector search and dynamic candidate scaling. Include two prominent glowing gold stat callout boxes at the bottom displaying '< 10ms Search Time' and '512-D Latent Space'.*

---

### 📍 Slide 6: Defensive Engineering & Category Filtering
* **Header**: Defensive Architecture & Category Isolation
* **Problem Solved — Eliminating Substring & Secondary Tag Leakage**:
  * **The Bug**: Loose substring checks caused `"ring"` to match `"earring"`, and noisy zero-shot tags caused necklaces to appear in ring searches.
  * **The Fix**: Strict Exact Primary & Path Filter:
    $$\text{IsMatch} = (\text{primary\_type} == \text{category\_core}) \lor (\text{category\_core} \in \text{path\_parts})$$
* **Ground-Truth Taxonomy Fallback**:
  * Dataset folder structure (`/ring/`, `/necklace/`, `/earring/`) acts as the ultimate ground-truth override, fixing zero-shot dataset labeling errors.

#### 📐 Visual Component Layout
```
+-----------------------------------------------------------------------+
|  HEADER: Defensive Architecture & Category Isolation                  |
+-----------------------------------++----------------------------------+
|  ❌ SUBSTRING LEAKAGE (BEFORE)    ||  🛡️ GROUND-TRUTH FILTER (AFTER)  |
|  - "ring" matched "ear-ring"      ||  - Exact primary category match  |
|  - Secondary zero-shot noise      ||  - Folder path ground-truth check|
|  - Anklets leaked into ring list  ||  - 100% strict category boundary |
+-----------------------------------++----------------------------------+
|  CODE HIGHLIGHT: (primary_type == category_core) or (category in path_parts)
+-----------------------------------------------------------------------+
```

#### 📝 Slide Speaker Notes
> "In early testing, loose string matching allowed earrings to slip into ring queries because 'earring' contains 'ring'. We hardened the backend with exact path filtering and ground-truth dataset folder overrides, achieving 100% category isolation."

#### 🎨 AI Prompt for Slide 7
> *Create a before-and-after defensive engineering slide on a dark theme. Left side red border: 'Substring Leakage Bug'. Right side green/gold border: 'Ground-Truth Category Isolation'. Bottom panel showcasing a clean Python code logic block.*

---

### 📍 Slide 7: Complete Technology Stack
* **Header**: Production Technology Stack Breakdown
* **Frontend Tier (Client UI)**:
  * React 18 + Vite + TypeScript
  * Tailwind CSS + Custom Luxury Tokens (`#D4AF37`)
  * Framer Motion & Hardware GPU Acceleration (`transform-gpu`)
* **Backend Tier (REST API)**:
  * FastAPI (Python 3.10) + Uvicorn ASGI Server
  * Pydantic Schema Validation
* **Machine Learning & AI Tier**:
  * Google Gemini 2.5 Flash (Cognitive LLM Intent Gateway)
  * HuggingFace Transformers (OpenAI CLIP ViT-B/32)
  * PyTorch & NumPy Dense Matrix Algebra
* **Vector Index Tier**:
  * FAISS IndexFlatIP (Facebook AI Similarity Search)

#### 📐 Visual Component Layout
```
+-----------------------------------------------------------------------+
|  HEADER: Technology Stack Architecture                                |
|                                                                       |
|  +-------------------+  +-------------------+  +-------------------+  |
|  | FRONTEND TIER     |  | BACKEND TIER      |  | AI & VECTOR TIER  |  |
|  | - React 18 + Vite |  | - FastAPI Python  |  | - Gemini 2.5 Flash|  |
|  | - TypeScript      |  | - Pydantic        |  | - CLIP ViT-B/32   |  |
|  | - Tailwind CSS    |  | - Uvicorn ASGI    |  | - FAISS Vector RAM|  |
|  | - Framer Motion   |  | - RESTful Endpoints| | - PyTorch & NumPy |  |
|  +-------------------+  +-------------------+  +-------------------+  |
+-----------------------------------------------------------------------+
```

#### 📝 Slide Speaker Notes
> "Aurum's tech stack combines a lightweight React 18 TypeScript frontend with a high-performance FastAPI backend, powered by PyTorch, OpenAI CLIP, Gemini 2.5 Flash, and FAISS for vector indexing."

#### 🎨 AI Prompt for Slide 7
> *Design a 3-column technology stack slide on a dark obsidian background. Column 1: 'Frontend Tier' (cyan accents), Column 2: 'Backend Tier' (blue accents), Column 3: 'AI & Vector Tier' (gold accents). Modern card layout with tech logos/icons.*

---

### 📍 Slide 8: Conclusion & Future Scope
* **Header**: Project Summary & Future Innovations
* **Key Achievements**:
  * **Sub-15ms Latency**: Real-time vector search across thousands of jewellery items.
  * **Multimodal Flexibility**: Native support for text, real photos, and hand-drawn sketches.
  * **100% Category Isolation**: Robust defensive filtering against classification noise.
* **Future Roadmap**:
  * Fine-tuning CLIP on domain-specific luxury jewellery datasets (Tanishq / Tiffany & Co.).
  * Real-time 3D AR Try-On integration in React frontend.
  * Personalized user recommendation loops based on session browsing history.

#### 📐 Visual Component Layout
```
+-----------------------------------------------------------------------+
|  HEADER: Conclusion & Future Scope                                    |
|                                                                       |
|  +--------------------------------+  +-----------------------------+  |
|  | 🏆 KEY ACHIEVEMENTS            |  | 🚀 FUTURE ROADMAP           |  |
|  | - Sub-15ms vector retrieval    |  | - Fine-tuned Luxury CLIP    |  |
|  | - Multimodal text/photo/sketch |  | - 3D AR Try-On Integration  |  |
|  | - 100% category accuracy       |  | - Personalized User History |  |
|  +--------------------------------+  +-----------------------------+  |
|                                                                       |
|  THANK YOU!  |  Q & A SESSION                                         |
+-----------------------------------------------------------------------+
```

#### 📝 Slide Speaker Notes
> "To conclude, Aurum delivers a production-ready, sub-15ms multimodal search engine. In the future, we plan to fine-tune CLIP on proprietary fine jewellery datasets and add 3D Augmented Reality try-on capabilities. Thank you, and I am happy to answer any questions."

#### 🎨 AI Prompt for Slide 8
> *Create a conclusion and future scope presentation slide on a dark luxury background. Left card with gold crown icon: 'Key Achievements'. Right card with rocket icon: 'Future Roadmap'. Bottom centered section displaying 'THANK YOU - Q&A'. Elegant, high-impact final slide.*
