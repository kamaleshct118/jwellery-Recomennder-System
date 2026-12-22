---
title: Aurum Jewellery Search API
emoji: "\U0001F48E"
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
---

# Aurum v2 — Backend API

FastAPI multimodal jewellery search backend powered by **`Marqo/marqo-fashionSigLIP` (768-D)**, **FAISS `IndexFlatIP`**, and **Google Gemini (`gemini-flash-lite-latest`)**.

## Required Space Secrets (Settings → Variables and secrets)
- `GEMINI_API_KEY`: Your Google Gemini API key
- `GEMINI_MODEL`: `gemini-flash-lite-latest`
- `FRONTEND_ORIGINS`: Your deployed frontend URL (e.g. `https://your-app.vercel.app`)

## Endpoints
- `GET /health` — Readiness & component status
- `GET /api/filters` — Real catalog filter options & counts
- `GET /api/collection` — Filtered catalog sample
- `POST /api/search` — JSON multimodal search
- `POST /api/search/upload` — `multipart/form-data` image upload search
