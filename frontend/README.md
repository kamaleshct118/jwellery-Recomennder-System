# Aurum v2 — Frontend

React 18 + TypeScript + Vite + Tailwind CSS atelier client for the **Aurum** multimodal jewellery search and recommendation system.

- **Live site:** https://jwellery-recomennder-system.vercel.app/
- **Interactive benchmarks:** https://jwellery-recomennder-system.vercel.app/benchmarks
- **Project docs:** [`../README.md`](../README.md) · [`../MODEL_EVALUATION.md`](../MODEL_EVALUATION.md)

## Routes

| Path | Page | Purpose |
| :--- | :--- | :--- |
| `/` | `Index` | Emerald Satin hero, multimodal search capsule, curated marquee |
| `/discover` | `DiscoverPage` | AI concierge sidebar, drag/paste image search, multi-facet filters |
| `/collection` | `CollectionPage` | Live catalog browser (`GET /api/collection` + `GET /api/filters`) |
| `/benchmarks` | `BenchmarksPage` | Lazy-loaded interactive Recharts lab (CLIP vs. FashionSigLIP + self-audit) |
| `/about` | `AboutPage` | Brand story and craft philosophy |
| `/contact` | `ContactPage` | Direct contact details, FAQ, and inquiry brief builder |

## Local Development (`pnpm`)

```bash
pnpm install
cp ../.env.example .env.local   # or set VITE_API_BASE_URL=http://localhost:8000
pnpm run dev
```

## Checks & Production Build

```bash
node node_modules/typescript/bin/tsc --noEmit
node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit
pnpm run build
```

## Deployment (Vercel)

- Root directory: `frontend/`
- Environment variable: `VITE_API_BASE_URL` (e.g., your Hugging Face Spaces backend URL)
- SPA rewrite & security headers are configured in [`vercel.json`](./vercel.json).
