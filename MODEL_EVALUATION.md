# Aurum v1 → v2 — Model & Pipeline Evaluation

> **Interactive Explorer:** GitHub blocks JavaScript inside Markdown, so for hover tooltips, `Recall@1 / Recall@5 / MRR` toggles, a hover-for-photo **2D `t-SNE` cluster map**, and clickable contradictory-tag items, open the live page on Vercel: **[`jwellery-recomennder-system.vercel.app/benchmarks`](https://jwellery-recomennder-system.vercel.app/benchmarks)**
>
> **Scope:** 100% offline run on **486 unique catalog photos** (490 raw files, 4 exact SHA-256 duplicates removed — `297` necklaces, `189` rings; mostly `262×262` thumbnails). Zero API calls. Zero fabricated numbers.

---

## The Short Version (30 Seconds)

When I upgraded Aurum from **`CLIP ViT-B/32`** (`512-D`, `7×7` patches) to **`Marqo/marqo-fashionSigLIP`** (`768-D`, `14×14` patches), I wanted to know if the switch *actually* made search better — not just assume it because the model is newer.

So I ran a fair, completely offline benchmark on the exact same 486 photos, kept **model comparison** and **pipeline behavior** strictly separate, and even caught **two real bugs in my own code**.

| What I Measured | v1 (`CLIP ViT-B/32`) | v2 (`Marqo-FashionSigLIP`) | Delta | Plain-English Takeaway |
| :--- | :---: | :---: | :---: | :--- |
| **Messy-Photo `Recall@1`** *(macro avg, 6 tests)* | 53.9% | **74.0%** | **+20.2 pts** | Huge win — 6 out of 6 tests cleared 95% paired CI |
| **Messy-Photo `MRR`** *(near-miss aware)* | 0.617 | **0.790** | **+0.173** | Even misses land much closer to the top |
| **Ring vs. Necklace Accuracy** | 100.0% | 100.0% | Tie | Binary folder task is saturated (0 errors / 486) |
| **Cluster Separation `AUROC`** | **95.0%** | 90.6% | −4.4 pts | CLIP packs tighter global blobs; SigLIP fans styles out |
| **Single-Photo CPU Latency (`p50`)** | **60.5 ms** | 210.5 ms | 3.48× slower | Honest CPU cost of `4×` finer visual patches |
| **Top-10 Visual Variety (`1 − ILS`)** | 22.5% *(no MMR)* | **31.4%** *(MMR)* | **+8.9 pts** | Less repetition across 18/18 queries *(pipeline)* |
| **Narrow-Filter Fill Rate** | 70.6% *(post-10)* | **100.0%** *(pre)* | **+29.4 pts** | Pre-filtering stops dropping valid items *(pipeline)* |
| **`metadata.json` Over-Tagging** | — | **99.2% bug** | Fix in v2.1 | `482/486` items tagged `plain_metal` + a gemstone |

![Real thumbnail proof strip comparing CLIP vs FashionSigLIP](assets/benchmarks/06_visual_proof_strip.png)

*No cherry-picking — each row above is simply the first matching case in its bucket, including an honest CLIP win (`Blur + JPEG`, where CLIP beat SigLIP on 40 items) and a shared failure (`Canny Edge-Sketch`).*

---

## Section 1 — Strict Model Comparison *(Raw Vectors Only)*

*Identical 486 images, identical white-canvas letterboxing, zero metadata boosts, zero reranker. I kept the pipeline completely out of this section so you can see what the backbone swap alone earned.*

### 1A. Can it still find the exact piece from a messy photo?

![Robustness under 6 messy photo degradations](assets/benchmarks/01_robustness_augmentations.svg)

Real shoppers don't upload studio catalog photos — they upload cropped close-ups, dim or harsh store lighting, tilted shots, and blurry JPEGs. Because we don't have manual style labels for all 486 photos, distorting each photo into 6 messy versions lets us test real visual robustness **with zero guesswork**.

What genuinely surprised me: **grayscale (`+36.2 pts`)** and **lighting shift (`+31.3 pts`)** jumped the hardest. Even when you erase color completely or drown a pendant in yellow glare, FashionSigLIP still nails #1 `84–91%` of the time. On raw edge sketches, both models struggle (`1.0%` vs `11.3%`) — honest proof that raw doodle search still needs Gemini's text description (or a dedicated sketch/edge index) instead of trusting raw Canny pixels.

<details>
<summary><strong>Show full table: All 6 degradations, paired 95% CIs &amp; McNemar win/loss counts</strong></summary>

| Degradation | CLIP `R@1` | SigLIP `R@1` | `Δ` [Paired 95% CI] | `MRR` (CLIP → SigLIP) | McNemar (`+SigLIP / −CLIP`) | Verdict |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Center Crop (65%) | 75.7% | **94.4%** | +18.7 pts [+15.2, +22.8] | 0.825 → **0.959** | +97 / −6 | SigLIP wins |
| Blur + JPEG (q=35) | 51.2% | **64.4%** | +13.2 pts [+8.2, +17.7] | 0.623 → **0.723** | +104 / −40 | SigLIP wins |
| Lighting Shift | 53.1% | **84.4%** | +31.3 pts [+27.2, +35.6] | 0.613 → **0.879** | +157 / −5 | SigLIP wins |
| Rotation (±15°) | 87.6% | **99.0%** | +11.3 pts [+8.4, +14.2] | 0.919 → **0.994** | +56 / −1 | SigLIP wins |
| Grayscale | 54.5% | **90.7%** | +36.2 pts [+31.7, +40.7] | 0.671 → **0.940** | +180 / −4 | SigLIP wins |
| Canny Edge-Sketch | 1.0% | **11.3%** | +10.3 pts [+7.6, +13.0] | 0.049 → **0.247** | +51 / −1 | SigLIP wins |

*Random guess baseline on `486` items: `R@1 = 0.21%`, `R@5 = 1.03%`, `MRR = 0.014`. Clean → clean sanity check: `100.0%` for both.*

</details>

---

### 1B. Do style words distract it from the right jewellery type?

![2D t-SNE category separation and modifier-query overlap](assets/benchmarks/02_category_separation_tsne.svg)

Here's a result I didn't expect when I started: **CLIP actually scored a higher `AUROC` (`95.0%` vs `90.6%`)** for separating rings from necklaces. I left that right in the chart instead of hiding it!

Why did that happen? Look at the within-class spread: CLIP compresses every ring and every necklace into tight single blobs (`intra_std = 0.051`), whereas FashionSigLIP spreads items wider (`intra_std = 0.082`) into richer style neighborhoods. Both hit **`100.0%` (`0` errors out of `486`)** on simple prompts, ensemble prompts, and all 16 modifier-heavy queries (like `"bridal traditional necklace"` and `"rose gold diamond ring"`). Even better, their **median top-10 overlap (`Jaccard`) is just `21%`** (and `0%` on `"ring"`!) — meaning they genuinely surface very different jewellery sets even when both get the category right.

*Tip: I deliberately did **not** compare raw cosine similarity (`0.87` vs `0.72`), because CLIP (`logit_scale = 100.0`, no bias) and this SigLIP checkpoint (`logit_scale = 91.862`, `logit_bias = 0.0`) live on different numeric scales.*

<details>
<summary><strong>Show full table: All 16 modifier queries &amp; zero-shot checks</strong></summary>

| Query | Target Folder | CLIP `P@10` | SigLIP `P@10` | Top-10 Overlap (`Jaccard`) |
| :--- | :---: | :---: | :---: | :---: |
| `ring` | ring | 100% | 100% | 0% |
| `necklace` | necklace | 100% | 100% | 5% |
| `bridal traditional necklace` | necklace | 100% | 100% | 11% |
| `choker necklace` | necklace | 100% | 100% | 11% |
| `floral ring` | ring | 100% | 100% | 11% |
| `two tone ring` | ring | 100% | 100% | 11% |
| `minimalist daily wear necklace` | necklace | 100% | 100% | 18% |
| `white gold diamond necklace` | necklace | 100% | 100% | 18% |
| `pearl necklace` | necklace | 100% | 100% | 25% |
| `plain gold necklace` | necklace | 100% | 100% | 25% |
| `yellow gold ring` | ring | 100% | 100% | 33% |
| `white gold minimalist ring` | ring | 100% | 100% | 33% |
| `plain gold ring` | ring | 100% | 100% | 33% |
| `rose gold diamond ring` | ring | 100% | 100% | 43% |
| `solitaire ring` | ring | 100% | 100% | 25% |
| `emerald necklace` | necklace | 100% | 100% | 82% |

</details>

---

### 1C. What did the upgrade actually cost on CPU & RAM?

![CPU speed and memory cost tradeoff](assets/benchmarks/03_speed_footprint_tradeoff.svg)

Upgrades aren't free. FashionSigLIP has `4×` more visual patches (`196` vs `49`), so on CPU it is **3.48× slower per uploaded photo** (`210.5 ms` vs `60.5 ms` `p50`), **4.80× slower per text query** (`79.8 ms` vs `16.6 ms`), and uses more active RAM (`1,926 MB` vs `1,584 MB`). Notice I reported **post-inference RSS**, not load-time RSS — Hugging Face safetensors are lazy-mapped by the OS, so reporting CLIP's `42.4 MB` load delta would have been misleading.

Meanwhile, **FAISS vector search itself takes `0.050 ms` `p50` (`0.150 ms` `p95`)** — essentially instant compared to the encoder and Gemini gateway. For under a quarter-second per photo, the `+20.2 pt` robustness jump is easily worth the trade.

---

## Section 2 — Full Pipeline Behavior & Bugs I Caught

*This section is strictly about the wiring around the model — scoring, MMR diversity, pre-filtering, metadata quality, and tests — so it never gets confused with FashionSigLIP itself.*

### 2A. Are match scores honest, and do results look varied?

![Score calibration honesty and MMR visual variety](assets/benchmarks/04_pipeline_calibration_mmr.svg)

Legacy v1 added `0.70 + raw × 0.45` to every result, which crammed **all 180 scores into `79.3%–85.1%`** (`std = 1.4%`). Everything looked like a glowing ~82% match, whether it was awesome or mediocre. Removing that fake inflation opened a **5.2× wider spread** (`6.3%–32.6%`, `std = 7.1%`).

Switching on **MMR (`λ = 0.80`)** also raised top-10 visual variety (`1 − avg pairwise similarity`) from **`22.5%` → `31.4%` (`+8.9 pts`, paired 95% CI `[+7.2, +10.7]`)** — improving **all 18 out of 18 queries** so four near-identical studio shots don't crowd the first row.

---

### 2B. Filter fill rate & two real `v2.1` bugs this audit exposed

![Pre-filter fill rate and metadata.json over-tagging audit](assets/benchmarks/05_pipeline_health_overtagging.svg)

On the bright side, moving filters **before** vector ranking lifted narrow multi-facet fill rate from **`70.6%` (`v1 post-filter top-10`) → `100.0%` (`v2 pre-filter`)** — on combos like `Necklace · Bridal`, v1 used to throw away 8 out of 10 valid pieces! We also dropped 4 exact SHA-256 duplicates (`490 → 486`), cut `metadata.json` from `1.63 MB` (v1 README) to `0.73 MB` (`55%` smaller), skipped the duplicate `.npy` RAM load (`−1.42 MB`), and went from `0` to **`22 / 22` passing unit tests** (`0.027s`).

**And here are the two real bugs I'm glad I didn't sweep under the rug:**
1. **`metadata.json` over-tagging (`99.2%` contradictory):** In `backend/pipeline_build/build_faiss_index.py`, `KEYWORD_MIN_CONFIDENCE = 0.25` is applied directly to uncalibrated SigLIP sigmoid outputs — and because this loaded checkpoint exposes **`logit_bias = 0.0`** with **`logit_scale = 91.862`**, even a tiny positive dot product (`0.05`) maps to `sigmoid(4.59) = 0.990`! Result: primary means sit at `0.96–0.99`, pieces average **`19.4` keywords** (`min 9, max 26`), and **`482/486` items carry BOTH `plain_metal` AND a gemstone**! *Fix next:* switch to top-margin / z-score gating (or verify/restore the pretrained negative bias) and block `plain_metal` when a gemstone is primary.
2. **Score-label threshold mismatch:** In `backend/reranker.py`, `_score_label` expects `≥ 0.35` for `"Strong Match"` and `≥ 0.55` for `"Top Match"`. Because pure text SigLIP scores maxed out at **`0.326`** across all 18 test queries (`raw cos μ = 0.081`), those badges never trigger on text-only searches! *Fix next:* recalibrate badge thresholds to SigLIP's actual distribution.

<details>
<summary><strong>Show full table: Pre-filter vs. post-filter fill rates (8 scenarios)</strong></summary>

| Filter Scenario | Eligible Items | v1 Post-Filter (top-10) | v1 Post-Filter (top-30) | v2 Pre-Filter |
| :--- | :---: | :---: | :---: | :---: |
| Ring · Yellow Gold | 54 | 9/10 | 10/10 | **10/10** |
| Ring · Diamond | 138 | 10/10 | 10/10 | **10/10** |
| Ring · Plain Metal | 28 | 10/10 | 10/10 | **10/10** |
| Ring · Two Tone · Diamond | 47 | 3/10 | 9/10 | **10/10** |
| Necklace · Pearl | 93 | 10/10 | 10/10 | **10/10** |
| Necklace · Bridal | 10 | 2/10 | 3/10 | **10/10** |
| Necklace · White Gold | 4 | 1/4 | 1/4 | **4/4** |
| Necklace · Traditional · Yellow | 1 | 1/1 | 1/1 | **1/1** |

</details>

---

## How I Built, Tested & Compared This *(The Human Walkthrough)*

```mermaid
flowchart LR
    Raw["490 Raw Catalog Photos"] --> Dedupe["SHA-256 Dedupe -> 486 Unique"]
    Dedupe --> Sub1["Subprocess A: CLIP ViT-B/32 (512-D, offline)"]
    Dedupe --> Sub2["Subprocess B: FashionSigLIP (768-D, offline)"]
    Sub1 --> S1["Section 1: Raw Vectors Only (6 Degradations · AUROC · Cost)"]
    Sub2 --> S1
    Sub2 --> Parity["Parity Check vs jewellery_faiss.index (cos = 1.000)"]
    Meta["metadata.json + reranker.py + retriever.py"] --> S2["Section 2: Pipeline Audit (Scores · MMR · Filters · Over-Tagging)"]
    S1 --> Pub["5 Vector SVGs + Proof Strip + Vercel /benchmarks"]
    S2 --> Pub
```

If you're reading this wondering *"okay, how do I know these charts aren't rigged?"* — here's exactly how I thought through every decision:

1. **Why I split Section 1 and Section 2:** Upgrading Aurum changed both the embedding model and the pipeline around it. Throwing them into one blended score makes it impossible to tell what actually helped. Keeping raw-vector comparison separate from reranker/filter behavior forces every claim to earn its keep.
2. **Why I refused to test keyword accuracy against `metadata.json`:** FashionSigLIP generated those tags itself — grading it against its own output would be circular (and as Section 2B showed, those tags are way too noisy anyway).
3. **How both models ran identically:** Both went through the exact production wrapper ([`backend/encoder.py`](backend/encoder.py)) with white-canvas letterboxing and L2 normalization, inside separate fresh offline subprocesses (`HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`). I double-checked parity against single-image production calls (`min cos = 1.000000` for both!) and against the live stored `jewellery_faiss.index` (`min cos = 1.000000`).
4. **How statistical wins were called:** Instead of eyeballing overlapping bars, I ran **2,000 paired bootstrap resamples** on the *per-item difference* (`SigLIP − CLIP`). Every robustness win cleared `0` cleanly, and McNemar's exact win/loss counts let you inspect the exceptions where CLIP still beat SigLIP.
5. **What I deliberately left unmeasured:** There are **no human labels** for fine-grained `metal`, `stone`, or `motif` accuracy on these 486 photos (`2` folders only, `262×262` thumbnails), and I did not re-call Gemini during this offline run. Rather than invent numbers, I flagged those gaps openly — and built an optional offline blind `0/1/2` grader locally in `scratch/blind_eval.html` *(gitignored, local-only)* whenever I want gold human-graded attribute scores.

### Sanity Checks Run
| Check | Result | Verdict |
| :--- | :--- | :---: |
| `clean → clean` self-retrieval | CLIP `100.0%` · SigLIP `100.0%` | Pass |
| Batch vs. production `encode_image()` | `min cos = 1.000000` (both models) | Pass |
| Fresh SigLIP vs. stored `jewellery_faiss.index` | `min cos = 1.000000` | Pass |
| Live backend unit tests | `Ran 22 tests in 0.027s` · OK | Pass |
| Random-guess baselines disclosed | `0.21%` item `R@1` · `61.1%` class majority | Shown |
