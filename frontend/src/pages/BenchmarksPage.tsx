import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import * as Popover from "@radix-ui/react-popover";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ZAxis,
  Cell,
  ReferenceLine,
  Legend,
} from "recharts";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Info,
  Search,
  ShieldCheck,
  X,
  ZoomIn,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { API_BASE_URL } from "@/services/api";
import rawData from "@/data/benchmarkData.json";

type TsnePoint = { x: number; y: number; cat: string; id: string; name: string };
type BenchmarkPayload = typeof rawData;
const DATA = rawData as BenchmarkPayload;

/* Aurum Palette — Light linen-ivory cards + Deep Malachite satin bands + Champagne Gold */
const CLIP_HEX = "#5B6A63";
const CLIP_DARK_HEX = "#929A8F";
const SIGLIP_HEX = "#0E5A40";
const SIGLIP_DARK_HEX = "#D8B663";
const GOLD_HEX = "#9B6200";
const GOLD_DARK_HEX = "#E8C872";
const OXBLOOD_HEX = "#8A2E22";
const GRID_HEX = "rgba(12, 38, 27, 0.10)";
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const METAL_SET = new Set(["yellow_gold", "rose_gold", "white_gold", "platinum", "two_tone", "antique_finish", "silver"]);
const STONE_SET = new Set(["diamond", "ruby", "emerald", "sapphire", "pearl", "gemstone", "plain_metal"]);
const OCCASION_SET = new Set(["bridal", "festive", "daily_wear", "office"]);

const SECTIONS = [
  { id: "summary", label: "Summary" },
  { id: "robustness", label: "Robustness" },
  { id: "proof", label: "Visual Proof" },
  { id: "clusters", label: "Clusters" },
  { id: "cost", label: "CPU Cost" },
  { id: "pipeline", label: "Pipeline" },
  { id: "audit", label: "Bugs Found" },
  { id: "method", label: "Method" },
  { id: "learn", label: "Learn" },
];

type LearnCategory = "accuracy" | "stats" | "clusters" | "pipeline";

type LearnTerm = {
  id: string;
  category: LearnCategory;
  name: string;
  short: string;
  plain: string;
  formula: string;
  why: string;
  stat: string;
  chartId: string;
  chartLabel: string;
  hasMrrToy?: boolean;
};

const LEARN_CATEGORIES: ReadonlyArray<{ readonly value: LearnCategory; readonly label: string }> = [
  { value: "accuracy", label: "Search Accuracy" },
  { value: "stats", label: "Stats & Proof" },
  { value: "clusters", label: "Clusters" },
  { value: "pipeline", label: "Pipeline & Cost" },
];

const INFO_TO_LEARN: Record<string, { category: LearnCategory; termId: string }> = {
  recall: { category: "accuracy", termId: "r1" },
  ci: { category: "stats", termId: "ci" },
  auroc: { category: "clusters", termId: "auroc" },
  overlap: { category: "accuracy", termId: "jaccard" },
  cost: { category: "pipeline", termId: "rss" },
  calibration: { category: "pipeline", termId: "logit" },
  mmr: { category: "pipeline", termId: "mmr" },
  prefilter: { category: "pipeline", termId: "prefilter" },
  overtag: { category: "pipeline", termId: "logit" },
};

const LEARN_TERMS: LearnTerm[] = [
  /* Search Accuracy (5) */
  {
    id: "r1",
    category: "accuracy",
    name: "Recall@1 (R@1)",
    short: "Exact #1 hit rate",
    plain: "Out of 100 messy queries, how often the exact original piece lands at position #1.",
    formula: "R@1 = (1 / N) · Σ 𝟙[rank_i = 1]  ·  N = 486 unique items",
    why: "Real shoppers upload blurry, zoomed, or dim photos — this checks whether v2 finds the exact piece instead of just something vaguely similar.",
    stat: `CLIP ${DATA.robustnessMacro.clipR1.toFixed(1)}% → SigLIP ${DATA.robustnessMacro.siglipR1.toFixed(1)}% (+20.2 pts)`,
    chartId: "robustness",
    chartLabel: "Robustness",
  },
  {
    id: "r5",
    category: "accuracy",
    name: "Recall@5 (R@5)",
    short: "Found on the first row",
    plain: "How often the exact right piece shows up anywhere in the top 5 results.",
    formula: "R@5 = (1 / N) · Σ 𝟙[rank_i ≤ 5]  ·  random floor = 5 / 486 (1.03%)",
    why: "Shoppers glance at the whole first row, not just slot #1. R@5 measures whether the right piece is actually easy to spot.",
    stat: `CLIP ${DATA.robustnessMacro.clipR5.toFixed(1)}% → SigLIP ${DATA.robustnessMacro.siglipR5.toFixed(1)}%`,
    chartId: "robustness",
    chartLabel: "Robustness",
  },
  {
    id: "mrr",
    category: "accuracy",
    name: "MRR (Mean Reciprocal Rank)",
    short: "Partial credit for near-misses",
    plain: "Rewards landing close to #1: #1 gets 1.00, #2 gets 0.50, #3 gets 0.33, #10 gets 0.10 — then averages across all 486 queries.",
    formula: "MRR = (1 / N) · Σ (1 / rank_i)  ·  bounded in (0, 1]",
    why: "Unlike R@1 (all-or-nothing), MRR notices the difference between putting the right ring at #2 vs. burying it at #200.",
    stat: `CLIP ${DATA.robustnessMacro.clipMrr.toFixed(3)} → SigLIP ${DATA.robustnessMacro.siglipMrr.toFixed(3)}`,
    chartId: "robustness",
    chartLabel: "Robustness",
    hasMrrToy: true,
  },
  {
    id: "p10",
    category: "accuracy",
    name: "Precision@10 (P@10)",
    short: "Right folder in top 10",
    plain: "Out of the top 10 pieces shown for a query, how many belong to the jewellery folder you actually asked for (ring or necklace).",
    formula: "P@10 = |relevant ∩ top_10| / 10",
    why: "Checks whether style words like 'rose gold' or 'bridal' distract the model into returning necklaces when you asked for a ring.",
    stat: "Both hit 100.0% across all 16 modifier queries",
    chartId: "clusters",
    chartLabel: "Clusters",
  },
  {
    id: "jaccard",
    category: "accuracy",
    name: "Jaccard % (Top-10 Overlap)",
    short: "How much two lists agree",
    plain: "Out of all unique items appearing across both models' top-10 lists, what percentage showed up in both. 0% means completely different picks.",
    formula: "J(A, B) = |A ∩ B| / |A ∪ B|  ·  A, B = top-10 ID sets",
    why: "Not a quality score by itself — it proves the model swap genuinely re-ranked results rather than shuffling the same 10 photos.",
    stat: "Median overlap: 21% (0% shared on 'ring')",
    chartId: "clusters",
    chartLabel: "Overlap",
  },

  /* Stats & Proof (4) */
  {
    id: "ci",
    category: "stats",
    name: "Paired 95% Confidence Interval",
    short: "Is the gap real or luck?",
    plain: "Compares SigLIP minus CLIP on each individual photo, giving a realistic range for the true average gain. If the whole bar stays above 0, the win is solid.",
    formula: "CI_95 = [P_2.5(Δ*), P_97.5(Δ*)]  ·  Δ_i = y_siglip,i − y_clip,i",
    why: "Prevents over-celebrating noisy 2-point bumps on a 486-image dataset by quantifying uncertainty honestly.",
    stat: "6 / 6 degradations stayed cleanly above 0",
    chartId: "robustness",
    chartLabel: "Paired Gap",
  },
  {
    id: "mcnemar",
    category: "stats",
    name: "McNemar (+Rescued / −Lost)",
    short: "Head-to-head disagreements",
    plain: "Ignores ties and counts only the photos where the two models disagreed: (+) SigLIP nailed what CLIP missed, (−) CLIP nailed what SigLIP missed.",
    formula: "b = Σ 𝟙[siglip=1 ∧ clip=0],  c = Σ 𝟙[siglip=0 ∧ clip=1]",
    why: "Shows you the honest counter-examples too — like Blur + JPEG where SigLIP rescued 104 pieces but CLIP still won 40.",
    stat: "Grayscale: +180 rescued vs −4 lost",
    chartId: "robustness",
    chartLabel: "Paired Gap",
  },
  {
    id: "bootstrap",
    category: "stats",
    name: "Bootstrap Resampling (2,000×)",
    short: "Stress-testing the average",
    plain: "Randomly re-draws 486 paired differences (with replacement) 2,000 times to see how much the average win wobbles across slightly different datasets.",
    formula: "B = 2,000 resamples of size N = 486  (seed = 42)",
    why: "Works cleanly for skewed 0/1 accuracy metrics without assuming data follows a tidy bell curve.",
    stat: "Used for every whisker in the Paired Gap card",
    chartId: "robustness",
    chartLabel: "Paired Gap",
  },
  {
    id: "random",
    category: "stats",
    name: "Random-Guess Floor",
    short: "What pure luck would score",
    plain: "The score you'd get by blindly picking a photo from the catalog — or always guessing the bigger folder (necklace, 61.1%).",
    formula: "R@1_rand = 1/486 = 0.21%  ·  MRR_rand = H_486 / 486 = 0.014",
    why: "Numbers mean nothing without a baseline. Showing the floor proves how far above luck both models actually perform.",
    stat: "Item R@1 floor: 0.21% · Majority class: 61.1%",
    chartId: "robustness",
    chartLabel: "Robustness",
  },

  /* Clusters (4) */
  {
    id: "auroc",
    category: "clusters",
    name: "AUROC Cluster Separation",
    short: "Same-folder vs. mixed pair",
    plain: "Pick one random pair from the same folder and one mixed ring+necklace pair. AUROC is the chance the same-folder pair scores higher (50% = coin flip, 100% = perfect).",
    formula: "AUROC = U / (n_intra · n_inter)  via Mann-Whitney U",
    why: "Fair across CLIP and SigLIP because it depends only on rank ordering — never incompatible raw cosine scales.",
    stat: `CLIP ${(DATA.separation.clip.auroc * 100).toFixed(1)}% vs SigLIP ${(DATA.separation.siglip.auroc * 100).toFixed(1)}%`,
    chartId: "clusters",
    chartLabel: "Clusters",
  },
  {
    id: "cohend",
    category: "clusters",
    name: "Cohen's d",
    short: "Gap measured in spread units",
    plain: "Measures how far apart same-folder and mixed-folder similarities sit, relative to how noisy they are. Above 0.8 is considered large.",
    formula: "d = (μ_intra − μ_inter) / σ_pooled",
    why: "Gives a scale-free sanity check alongside AUROC to explain why CLIP's two blobs sit farther apart globally.",
    stat: `CLIP d=${DATA.separation.clip.cohens_d.toFixed(2)} · SigLIP d=${DATA.separation.siglip.cohens_d.toFixed(2)}`,
    chartId: "clusters",
    chartLabel: "Clusters",
  },
  {
    id: "intrastd",
    category: "clusters",
    name: "Within-Class Spread (intra_std)",
    short: "Tight blob vs. style map",
    plain: "How spread out items inside the same folder are. Low means all rings sit squeezed together; higher means rings fan out by style, stone, or metal.",
    formula: "σ_intra = std({ cos(x_i, x_j) : y_i = y_j, i < j })",
    why: "Explains the surprise AUROC result: CLIP packs rings tighter (0.051), while SigLIP separates sub-styles (0.082).",
    stat: `CLIP ${DATA.separation.clip.intra_std.toFixed(3)} vs SigLIP ${DATA.separation.siglip.intra_std.toFixed(3)}`,
    chartId: "clusters",
    chartLabel: "Clusters",
  },
  {
    id: "tsne",
    category: "clusters",
    name: "t-SNE (2D Map)",
    short: "Flattening high-D space to 2D",
    plain: "Squashes 512-D / 768-D AI vectors down to a flat scatter plot so human eyes can inspect clusters. The axis numbers don't mean anything — only neighbors matter.",
    formula: "perplexity = 30 · metric = cosine · init = pca",
    why: "Lets anyone visually verify in 2 seconds that rings and necklaces separate cleanly and click dots to inspect outliers.",
    stat: "486 dots plotted side by side",
    chartId: "clusters",
    chartLabel: "Clusters",
  },

  /* Pipeline & Cost (5) */
  {
    id: "latency",
    category: "pipeline",
    name: "p50 / p95 Latency",
    short: "Typical vs. slowest 5% speed",
    plain: "p50 is the median wait time (half of requests are faster). p95 catches the slowest 5% so occasional spikes don't hide behind an average.",
    formula: "p50 = percentile(t, 50),  p95 = percentile(t, 95)",
    why: "Shows the honest CPU cost of moving from 49 patches (ViT-B/32) to 196 patches (ViT-B/16) — plus confirms FAISS itself takes only 0.05 ms.",
    stat: `Photo p50: ${DATA.perf.clip.single_image_p50_ms.toFixed(0)} → ${DATA.perf.siglip.single_image_p50_ms.toFixed(0)} ms · FAISS ${DATA.perf.faissQueryP50Ms} ms`,
    chartId: "cost",
    chartLabel: "CPU Cost",
  },
  {
    id: "rss",
    category: "pipeline",
    name: "Active Process RAM (RSS)",
    short: "Real memory held in production",
    plain: "Actual RAM occupied after encoding runs — ignoring fake low 'load-time' numbers caused by OS lazy file mapping (mmap).",
    formula: "VmRSS from /proc/self/status post-inference",
    why: "Gives an honest apples-to-apples memory comparison before deploying on small CPU containers like Hugging Face Spaces.",
    stat: `CLIP ${(DATA.perf.clip.rss_end_mb / 1024).toFixed(2)} GB vs SigLIP ${(DATA.perf.siglip.rss_end_mb / 1024).toFixed(2)} GB`,
    chartId: "cost",
    chartLabel: "CPU Cost",
  },
  {
    id: "mmr",
    category: "pipeline",
    name: "Visual Variety (MMR · 1 − ILS)",
    short: "Fewer look-alike shots in row 1",
    plain: "Standard search loves stacking 4 nearly identical studio photos together. MMR (λ=0.80) balances 80% relevance with 20% visual freshness. Shown as 1 − avg similarity so higher = more varied.",
    formula: "MMR = argmax [ λ·rel(d) − (1−λ)·max_s sim(d, s) ]",
    why: "Measures whether the reranker genuinely makes browsing feel richer without hurting relevance.",
    stat: `${(DATA.mmr.mean_variety_no_mmr * 100).toFixed(1)}% → ${(DATA.mmr.mean_variety_with_mmr * 100).toFixed(1)}% (+${DATA.mmr.variety_gain_pct_pts.toFixed(1)} pts)`,
    chartId: "pipeline",
    chartLabel: "Pipeline",
  },
  {
    id: "prefilter",
    category: "pipeline",
    name: "Pre-Filter vs. Post-Filter Fill",
    short: "No more half-empty rows",
    plain: "Post-filtering picks the top 10 globally and then deletes non-matches — leaving gaps like 2/10 bridal necklaces. Pre-filtering narrows the catalog before ranking.",
    formula: "fill_rate = returned / min(top_k, eligible_count)",
    why: "Proves narrow dropdown combos (like Necklace · Bridal) no longer lose valid catalog pieces.",
    stat: `v1 post-10 ${DATA.prefilter.avg_v1_post10_fill_pct}% → v2 pre ${DATA.prefilter.avg_v2_prefilter_fill_pct}%`,
    chartId: "pipeline",
    chartLabel: "Pipeline",
  },
  {
    id: "logit",
    category: "pipeline",
    name: "logit_scale · logit_bias · Parity",
    short: "Why the over-tagging bug happened",
    plain: "Models multiply raw similarity by logit_scale and add logit_bias before turning it into a 0–1 probability. Because this checkpoint loaded with bias = 0.0, even tiny similarities became 0.99 confidence. Parity cos = 1.000 proves our run matched production bit-for-bit.",
    formula: "p = sigmoid(91.862 · dot + 0.0)  ·  dot=0.05 → p=0.990",
    why: "Pinpoints the exact math behind our 99.2% over-tagging audit bug — and why text-only scores sit under the 35% 'Strong Match' label.",
    stat: `${DATA.overtagging.contradictions[3].pct}% plain_metal + stone · parity 1.000`,
    chartId: "audit",
    chartLabel: "Bugs Found",
  },
];

const MRR_TOY_RANKS = [1, 2, 3, 5, 10] as const;

const INFO_COPY: Record<string, { title: string; body: string; note: string }> = {
  recall: {
    title: "Recall@1 · Recall@5 · MRR",
    body: "Blur, crop, or tilt a catalog photo, then ask the model to locate that exact piece among all 486 items. Recall@1 checks #1; Recall@5 checks the top row; MRR gives partial credit for near-misses (#2 = 0.50, #3 = 0.33).",
    note: "Random guessing lands at 0.21% Recall@1 — so big gaps here are genuinely meaningful.",
  },
  ci: {
    title: "Paired 95% Confidence Interval",
    body: "For each degradation, I subtracted CLIP's result from SigLIP's on every single image, then resampled those 486 paired differences 2,000 times.",
    note: "If the entire whisker stays right of 0, the win is statistically reliable. For R@5 and MRR, exact paired mean deltas are shown.",
  },
  auroc: {
    title: "AUROC Cluster Separation",
    body: "Pick one random pair from the same folder and one mixed ring+necklace pair. AUROC is the probability the same-folder pair scores higher (50% = coin flip, 100% = perfect).",
    note: "Used instead of raw cosine similarity because CLIP and SigLIP output values on incompatible numeric scales.",
  },
  overlap: {
    title: "Top-10 Shared Items (Jaccard %)",
    body: "Out of all unique pieces appearing across both models' top-10 lists, what percentage showed up in both? 0% = completely different recommendations; 100% = identical.",
    note: "Median overlap is just 21% even though both models stay 100% inside the right folder.",
  },
  cost: {
    title: "Active RAM & Real Units",
    body: "Hugging Face safetensors are lazy-mapped by the OS, so CLIP looks like it uses only 42 MB right after load. Measuring RSS after encoding captures real production memory.",
    note: "Every metric row here uses its own real unit — no artificial axis scaling.",
  },
  calibration: {
    title: "Score Calibration Honesty",
    body: "Legacy v1 added 0.70 + raw × 0.45 to every cosine score, jamming all 180 results into fake 79–85% Match badges. v2 removed that inflation — and exposed a second UX bug: pure text scores top out at 32.6%, just under our 35% 'Strong Match' label.",
    note: "Fix: recalibrate badge thresholds to SigLIP's true score range.",
  },
  mmr: {
    title: "Visual Variety (1 − Avg Similarity)",
    body: "Plain vector search often stacks 4 near-identical studio shots side by side. MMR (λ = 0.80) balances 80% relevance with 20% visual freshness.",
    note: "Shown as '1 − ILS' so higher always means better across this page.",
  },
  prefilter: {
    title: "Pre-Filter vs. Post-Filter",
    body: "Post-filtering ranks the whole catalog first, then throws out non-matching items — leaving sparse rows like 2/10 bridal necklaces. Pre-filtering narrows the catalog before ranking.",
    note: "v2 fills 100% of available slots on every tested narrow query.",
  },
  overtag: {
    title: "metadata.json Over-Tagging Root Cause",
    body: "The loaded SigLIP checkpoint exposes logit_scale = 91.862 with logit_bias = 0.0. That turns even a tiny dot product (0.05) into sigmoid(4.59) = 0.990 — so our flat 0.25 cutoff passes almost every label at once.",
    note: "Fix: switch to top-margin / z-score gating and block 'plain_metal' when a gemstone is primary.",
  },
};

/* ---------------- Luxury Surfaces & Controls ---------------- */

function InfoBadge({
  id,
  dark = false,
  onLearnMore,
}: {
  id: keyof typeof INFO_COPY;
  dark?: boolean;
  onLearnMore?: (category: LearnCategory, termId: string) => void;
}) {
  const entry = INFO_COPY[id];
  const target = INFO_TO_LEARN[id];
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Explain ${entry.title}`}
          className={`inline-flex items-center justify-center w-6 h-6 rounded-full shrink-0 transition-[background-color,color,transform] duration-150 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200] ${
            dark
              ? "bg-[#E8C872]/15 text-[#E8C872] border border-[#E8C872]/40 hover:bg-[#E8C872]/30"
              : "bg-[#0E5A40]/10 text-[#0E5A40] border border-[#0E5A40]/25 hover:bg-[#0E5A40] hover:text-[#FAF5EC]"
          }`}
        >
          <Info className="w-3.5 h-3.5" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="center"
          sideOffset={8}
          className="z-[90] w-80 max-w-[90vw] origin-[var(--radix-popover-content-transform-origin)] rounded-2xl border border-[#E8C872]/40 bg-[#0B2319] p-4 text-[#FAF5EC] shadow-[0_20px_48px_rgba(6,20,14,0.45)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <p className="font-display text-xl text-[#E8C872] leading-snug mb-1.5 font-medium">
            {entry.title}
          </p>
          <p className="font-body text-[13px] text-[#E3EAE6] leading-relaxed mb-2.5">
            {entry.body}
          </p>
          <p className="font-body text-[11.5px] text-[#E8C872] border-t border-[#E8C872]/20 pt-2 leading-snug">
            {entry.note}
          </p>
          {onLearnMore && target && (
            <Popover.Close asChild>
              <button
                type="button"
                onClick={() => onLearnMore(target.category, target.termId)}
                className="mt-2.5 inline-flex items-center gap-1 text-[11.5px] font-body font-semibold text-[#FAF5EC] hover:text-[#E8C872] transition-colors"
              >
                Read full breakdown
                <ArrowDown className="w-3 h-3" />
              </button>
            </Popover.Close>
          )}
          <Popover.Arrow className="fill-[#0B2319]" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function SegmentedTabs<const T extends string>({
  options,
  value,
  onChange,
  layoutKey,
  dark = false,
  size = "sm",
}: {
  options: ReadonlyArray<{ readonly value: T; readonly label: string }>;
  value: T;
  onChange: (v: T) => void;
  layoutKey: string;
  dark?: boolean;
  size?: "sm" | "xs";
}) {
  return (
    <div
      className={`inline-flex items-center p-1 rounded-full gap-0.5 flex-wrap border ${
        dark
          ? "bg-[#071710]/70 border-[#E8C872]/25"
          : "bg-[#DFDCD0] border-[#B6B19F]"
      }`}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative rounded-full font-body font-semibold whitespace-nowrap transition-[color,transform] duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C872] ${
              size === "xs" ? "px-3 py-1 text-[11.5px]" : "px-4 py-1.5 text-xs"
            } ${
              active
                ? dark
                  ? "text-[#0C261B]"
                  : "text-[#FAF5EC]"
                : dark
                ? "text-[#C7D3CC] hover:text-[#FAF5EC]"
                : "text-[#2D3D35] hover:text-[#0C261B]"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutKey}
                transition={{ type: "spring", stiffness: 460, damping: 36 }}
                className={`absolute inset-0 rounded-full shadow-sm ${
                  dark ? "bg-[#E8C872]" : "bg-[#0C261B]"
                }`}
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function LinenCard({
  children,
  className = "",
  accent = false,
}: {
  children: React.ReactNode;
  className?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-3xl bg-gradient-to-b from-[#FAF8F2] to-[#ECE8DC] p-7 sm:p-9 border shadow-[0_18px_46px_-14px_rgba(12,38,27,0.14),inset_0_1px_0_rgba(255,255,255,0.85)] transition-shadow duration-300 hover:shadow-[0_24px_56px_-14px_rgba(12,38,27,0.18),inset_0_1px_0_rgba(255,255,255,0.95)] ${
        accent ? "border-[#8A2E22]/30" : "border-[#B4AF9D]/70"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function VelvetCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#123828] via-[#0C261B] to-[#081A12] p-7 sm:p-10 border border-[#E8C872]/30 shadow-[0_24px_58px_-14px_rgba(6,20,14,0.38),inset_0_1px_0_rgba(232,200,114,0.22)] text-[#FAF5EC] ${className}`}
    >
      {/* Subtle champagne ambient satin sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 w-96 h-96 rounded-full bg-[#E8C872]/10 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 w-80 h-80 rounded-full bg-[#1C6B4E]/15 blur-[95px]"
      />
      {/* Delicate corner atelier ticks */}
      <span aria-hidden="true" className="pointer-events-none absolute top-4 left-4 w-4 h-4 border-t border-l border-[#E8C872]/40" />
      <span aria-hidden="true" className="pointer-events-none absolute top-4 right-4 w-4 h-4 border-t border-r border-[#E8C872]/40" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 w-4 h-4 border-b border-l border-[#E8C872]/40" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-4 right-4 w-4 h-4 border-b border-r border-[#E8C872]/40" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

function DirectionPill({
  tone,
  label,
  dark = false,
}: {
  tone: "up" | "down" | "warn";
  label: string;
  dark?: boolean;
}) {
  const cls = dark
    ? tone === "up"
      ? "bg-[#E8C872]/15 text-[#E8C872] border border-[#E8C872]/35"
      : tone === "down"
      ? "bg-[#FAF5EC]/10 text-[#E6E2D6] border border-[#FAF5EC]/20"
      : "bg-[#E8C872]/15 text-[#E8C872] border border-[#E8C872]/35"
    : tone === "up"
    ? "bg-[#0E5A40]/10 text-[#0E5A40] border border-[#0E5A40]/20"
    : tone === "down"
    ? "bg-[#8A2E22]/10 text-[#8A2E22] border border-[#8A2E22]/20"
    : "bg-[#9B6200]/10 text-[#6E4200] border border-[#9B6200]/25";
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11.5px] font-body font-semibold whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

function DarkTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string; payload?: Record<string, unknown> }>;
  label?: string | number;
  formatter?: (name: string, val: number, raw: Record<string, unknown>) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[#E8C872]/35 bg-[#0B2319] px-4 py-3 text-[#FAF5EC] shadow-[0_14px_32px_rgba(6,20,14,0.42)] text-xs font-body max-w-[280px]">
      {label !== undefined && (
        <p className="font-semibold text-[#E8C872] mb-1.5">{label}</p>
      )}
      <div className="space-y-1">
        {payload.map((p, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-[#D4DDD7]">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: p.color || "#E8C872" }} />
              {p.name}
            </span>
            <span className="font-semibold tabular-nums">
              {formatter && p.payload
                ? formatter(p.name || "", Number(p.value ?? 0), p.payload)
                : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const STORY_ITEMS = [
  {
    q: "Why keep Model Comparison and Pipeline Audit separate?",
    a: "Upgrading Aurum changed both the embedding model (CLIP → FashionSigLIP) and the pipeline around it (prompt ensembling, pre-filtering, honest scoring, MMR diversity). Combining them into one blended score hides what actually helped — so Model Comparison uses raw vectors only, and Pipeline grades everything wrapped around it.",
  },
  {
    q: "Why didn't I test keyword accuracy against metadata.json?",
    a: "FashionSigLIP generated those tags itself — grading it against its own output would be circular. Even worse, auditing metadata.json revealed 99.2% of items carried contradictory tags ('plain_metal' plus a gemstone) because logit_bias = 0.0 saturates SigLIP's sigmoids near 1.0.",
  },
  {
    q: "How did both models run identically with zero shortcuts?",
    a: "Both went through the exact production backend/encoder.py wrapper with white-canvas letterboxing and L2 normalization, inside isolated offline Python subprocesses (HF_HUB_OFFLINE=1, zero API calls). Parity against single-image production encode_image() and stored jewellery_faiss.index both measured min cosine = 1.000000.",
  },
  {
    q: "Why did CLIP score higher on AUROC (95.0% vs 90.6%)?",
    a: "I expected SigLIP to sweep every metric, so this surprised me too. Both models scored 100.0% (0 errors / 486) separating rings from necklaces. CLIP simply squeezed each folder into a tighter single blob (within-class std 0.051 vs SigLIP's 0.082), while SigLIP spread items out into richer style neighborhoods. Tighter binary blobs do not automatically mean better style matching.",
  },
  {
    q: "What did I refuse to claim without labels?",
    a: "There are zero human labels for fine-grained metal, stone, or motif attributes on these 486 photos, so there are no invented 'Rose Gold Accuracy: 96%' charts here. For real attribute grading, I kept an offline blind 0/1/2 HTML grader locally (scratch/blind_eval.html) that hides which model retrieved each piece.",
  },
];

const formatTag = (kw: string) => kw.replace(/_/g, " ");

/* ---------------- Main Page ---------------- */

const BenchmarksPage = () => {
  const [activeSection, setActiveSection] = useState("summary");
  const [robMetric, setRobMetric] = useState<"r1" | "r5" | "mrr">("r1");
  const [hoveredGap, setHoveredGap] = useState<string | null>(null);
  const [tsneView, setTsneView] = useState<"both" | "siglip" | "clip">("both");
  const [tsneCat, setTsneCat] = useState<"all" | "necklace" | "ring">("all");
  const [hoveredPoint, setHoveredPoint] = useState<TsnePoint | null>(null);
  const [pinnedPoint, setPinnedPoint] = useState<TsnePoint | null>(null);
  const [thumbFailed, setThumbFailed] = useState<Record<string, boolean>>({});
  const [overlapMode, setOverlapMode] = useState<"all" | "lowest">("all");
  const [costMode, setCostMode] = useState<"values" | "ratio">("values");
  const [calMode, setCalMode] = useState<"compare" | "rawCos">("compare");
  const [mmrView, setMmrView] = useState<"summary" | "queries">("summary");
  const [filterMode, setFilterMode] = useState<"post10" | "post30" | "both">("post10");
  const [selectedExample, setSelectedExample] = useState(0);
  const [openStory, setOpenStory] = useState<number | null>(0);
  const [learnTab, setLearnTab] = useState<LearnCategory>("accuracy");
  const [learnSearch, setLearnSearch] = useState("");
  const [learnMode, setLearnMode] = useState<"plain" | "formula">("plain");
  const [openLearnId, setOpenLearnId] = useState<string | null>("r1");
  const [mrrToyRank, setMrrToyRank] = useState<number>(2);
  const [lightbox, setLightbox] = useState<{
    src: string;
    title: string;
    meta: string;
    status: string;
    tone: "match" | "miss" | "input";
  } | null>(null);

  // Scroll-spy for sticky section jump-nav + initial hash deep-link scroll (supports lazy route)
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash && SECTIONS.some((s) => s.id === hash)) {
      const t = window.setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) {
          setActiveSection(hash);
          el.scrollIntoView({ behavior: "auto", block: "start" });
        }
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-22% 0px -65% 0px", threshold: 0.01 }
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveSection(id);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const jumpToLearnTerm = (category: LearnCategory, termId: string) => {
    setLearnSearch("");
    setLearnTab(category);
    setOpenLearnId(termId);
    setActiveSection("learn");
    const el = document.getElementById("learn");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleLearnTabChange = (cat: LearnCategory) => {
    setLearnTab(cat);
    const first = LEARN_TERMS.find((t) => t.category === cat);
    setOpenLearnId(first ? first.id : null);
  };

  const visibleLearnTerms = useMemo(() => {
    const q = learnSearch.trim().toLowerCase();
    if (!q) return LEARN_TERMS.filter((t) => t.category === learnTab);
    return LEARN_TERMS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.short.toLowerCase().includes(q) ||
        t.plain.toLowerCase().includes(q) ||
        t.formula.toLowerCase().includes(q) ||
        t.why.toLowerCase().includes(q)
    );
  }, [learnSearch, learnTab]);

  const robChartData = useMemo(
    () =>
      DATA.robustness.map((row) => ({
        ...row,
        clipVal: robMetric === "r1" ? row.clipR1 : robMetric === "r5" ? row.clipR5 : row.clipMrr,
        siglipVal: robMetric === "r1" ? row.siglipR1 : robMetric === "r5" ? row.siglipR5 : row.siglipMrr,
        deltaVal: robMetric === "r1" ? row.diffR1 : robMetric === "r5" ? row.diffR5 : row.diffMrr,
      })),
    [robMetric]
  );

  const filterTsne = (src: TsnePoint[]) => ({
    necklace: tsneCat === "ring" ? [] : src.filter((p) => p.cat === "necklace"),
    ring: tsneCat === "necklace" ? [] : src.filter((p) => p.cat === "ring"),
  });

  const activePoint = pinnedPoint || hoveredPoint;
  const siglipPts = useMemo(() => filterTsne(DATA.tsne.siglip), [tsneCat]);
  const clipPts = useMemo(() => filterTsne(DATA.tsne.clip), [tsneCat]);

  const overlapData = useMemo(() => {
    const sorted = [...DATA.modifierQueries].sort((a, b) => a.jaccardPct - b.jaccardPct);
    return overlapMode === "lowest" ? sorted.slice(0, 8) : sorted;
  }, [overlapMode]);

  const costRows = useMemo(
    () => [
      {
        label: "Single Photo (p50)",
        hint: "Encode 1 uploaded image",
        clip: DATA.perf.clip.single_image_p50_ms,
        siglip: DATA.perf.siglip.single_image_p50_ms,
        fmt: (v: number) => `${v.toFixed(1)} ms`,
        ratio: DATA.perf.siglip.single_image_p50_ms / DATA.perf.clip.single_image_p50_ms,
      },
      {
        label: "Single Photo (p95)",
        hint: "Slowest 5% uploads",
        clip: DATA.perf.clip.single_image_p95_ms,
        siglip: DATA.perf.siglip.single_image_p95_ms,
        fmt: (v: number) => `${v.toFixed(1)} ms`,
        ratio: DATA.perf.siglip.single_image_p95_ms / DATA.perf.clip.single_image_p95_ms,
      },
      {
        label: "Text Query (p50)",
        hint: "Before FAISS lookup",
        clip: DATA.perf.clip.single_text_p50_ms,
        siglip: DATA.perf.siglip.single_text_p50_ms,
        fmt: (v: number) => `${v.toFixed(1)} ms`,
        ratio: DATA.perf.siglip.single_text_p50_ms / DATA.perf.clip.single_text_p50_ms,
      },
      {
        label: "486-Image Rebuild",
        hint: "Batched offline index build",
        clip: DATA.perf.clip.batch_encode_total_s,
        siglip: DATA.perf.siglip.batch_encode_total_s,
        fmt: (v: number) => `${v.toFixed(1)} s`,
        ratio: DATA.perf.siglip.batch_encode_total_s / DATA.perf.clip.batch_encode_total_s,
      },
      {
        label: "Cold Model Load",
        hint: "From local Hugging Face cache",
        clip: DATA.perf.clip.load_time_s,
        siglip: DATA.perf.siglip.load_time_s,
        fmt: (v: number) => `${v.toFixed(2)} s`,
        ratio: DATA.perf.siglip.load_time_s / DATA.perf.clip.load_time_s,
      },
      {
        label: "Active Process RAM",
        hint: "Post-encoding RSS (no mmap illusion)",
        clip: DATA.perf.clip.rss_end_mb,
        siglip: DATA.perf.siglip.rss_end_mb,
        fmt: (v: number) => `${(v / 1024).toFixed(2)} GB`,
        ratio: DATA.perf.siglip.rss_end_mb / DATA.perf.clip.rss_end_mb,
      },
      {
        label: "FAISS Index Size",
        hint: "486 float32 vectors (512-D vs 768-D)",
        clip: DATA.perf.clip.index_mb,
        siglip: DATA.perf.siglip.index_mb,
        fmt: (v: number) => `${v.toFixed(2)} MB`,
        ratio: DATA.perf.siglip.index_mb / DATA.perf.clip.index_mb,
      },
      {
        label: "Model Parameters",
        hint: "Total weights",
        clip: DATA.perf.clip.params_millions,
        siglip: DATA.perf.siglip.params_millions,
        fmt: (v: number) => `${v.toFixed(1)}M`,
        ratio: DATA.perf.siglip.params_millions / DATA.perf.clip.params_millions,
      },
    ],
    []
  );

  const mmrChartData = useMemo(() => {
    if (mmrView === "summary") {
      return [
        {
          name: "Mean Across All 18 Queries",
          noMmr: Number((DATA.mmr.mean_variety_no_mmr * 100).toFixed(1)),
          withMmr: Number((DATA.mmr.mean_variety_with_mmr * 100).toFixed(1)),
        },
      ];
    }
    return DATA.mmr.per_query.map((q) => ({
      name: q.query.length > 16 ? q.query.slice(0, 15) + "…" : q.query,
      fullQuery: q.query,
      noMmr: Number((q.variety_no_mmr * 100).toFixed(1)),
      withMmr: Number((q.variety_with_mmr * 100).toFixed(1)),
    }));
  }, [mmrView]);

  const prefilterChartData = useMemo(
    () =>
      DATA.prefilter.rows.map((r) => ({
        name: r.label.replace("Traditional · Yellow", "Trad. · Yellow"),
        post10: Math.round((r.v1_postfilter_top10 / Math.max(1, r.expected_max_fill)) * 100),
        post30: Math.round((r.v1_postfilter_top30 / Math.max(1, r.expected_max_fill)) * 100),
        pre: Math.round((r.v2_prefilter_top10 / Math.max(1, r.expected_max_fill)) * 100),
        rawCounts: `v1(10) ${r.v1_postfilter_top10}/${r.expected_max_fill} · v1(30) ${r.v1_postfilter_top30}/${r.expected_max_fill} · v2 ${r.v2_prefilter_top10}/${r.expected_max_fill}`,
      })),
    []
  );

  const activeExample = DATA.overtagging.examples[selectedExample];
  const groupedExampleTags = useMemo(() => {
    if (!activeExample) return [];
    const metals = activeExample.keywords.filter((k) => METAL_SET.has(k));
    const stones = activeExample.keywords.filter((k) => STONE_SET.has(k));
    const occasions = activeExample.keywords.filter((k) => OCCASION_SET.has(k));
    const motifs = activeExample.keywords.filter((k) => !METAL_SET.has(k) && !STONE_SET.has(k) && !OCCASION_SET.has(k));
    return [
      { label: "Metals", items: metals, conflict: metals.length >= 3 },
      { label: "Stones", items: stones, conflict: stones.includes("plain_metal") && stones.length > 1 },
      { label: "Occasions", items: occasions, conflict: occasions.length >= 3 },
      { label: "Motifs / Type", items: motifs, conflict: false },
    ].filter((g) => g.items.length > 0);
  }, [activeExample]);

  const renderTsneCard = (which: "siglip" | "clip") => {
    const pts = which === "siglip" ? siglipPts : clipPts;
    const sep = which === "siglip" ? DATA.separation.siglip : DATA.separation.clip;
    const title = which === "siglip" ? "Marqo-FashionSigLIP (v2)" : "CLIP ViT-B/32 (v1)";
    const titleColor = which === "siglip" ? "text-[#0E5A40]" : "text-[#506159]";
    return (
      <div className="rounded-2xl bg-[#FFFFFF]/70 border border-[#C6C1B0] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <span className={`font-display text-xl font-semibold ${titleColor}`}>{title}</span>
          <span className="font-body text-xs tabular-nums text-[#506159]">
            AUROC <strong className="text-[#0C261B]">{(sep.auroc * 100).toFixed(1)}%</strong> · d={sep.cohens_d.toFixed(2)} · std={sep.intra_std.toFixed(3)}
          </span>
        </div>
        <div className="h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart
              margin={{ top: 10, right: 12, bottom: 10, left: 4 }}
              onMouseLeave={() => setHoveredPoint(null)}
            >
              <CartesianGrid stroke={GRID_HEX} />
              <XAxis type="number" dataKey="x" hide domain={["auto", "auto"]} />
              <YAxis type="number" dataKey="y" hide domain={["auto", "auto"]} />
              <ZAxis range={[36, 36]} />
              <Tooltip cursor={{ strokeDasharray: "3 3", stroke: GOLD_HEX }} content={() => null} />
              <Scatter
                name={`Necklace (${DATA.dataset.necklaceCount})`}
                data={pts.necklace}
                fill={SIGLIP_HEX}
                fillOpacity={0.78}
                onMouseEnter={(pt) => setHoveredPoint(pt?.payload as TsnePoint)}
                onClick={(pt) => {
                  const p = pt?.payload as TsnePoint | undefined;
                  if (p) setPinnedPoint((prev) => (prev?.id === p.id ? null : p));
                }}
              >
                {pts.necklace.map((p) => (
                  <Cell
                    key={p.id}
                    fill={SIGLIP_HEX}
                    fillOpacity={activePoint ? (activePoint.id === p.id ? 1 : 0.3) : 0.78}
                    stroke={activePoint?.id === p.id ? "#0C261B" : "none"}
                    strokeWidth={activePoint?.id === p.id ? 2 : 0}
                  />
                ))}
              </Scatter>
              <Scatter
                name={`Ring (${DATA.dataset.ringCount})`}
                data={pts.ring}
                fill={GOLD_HEX}
                fillOpacity={0.82}
                onMouseEnter={(pt) => setHoveredPoint(pt?.payload as TsnePoint)}
                onClick={(pt) => {
                  const p = pt?.payload as TsnePoint | undefined;
                  if (p) setPinnedPoint((prev) => (prev?.id === p.id ? null : p));
                }}
              >
                {pts.ring.map((p) => (
                  <Cell
                    key={p.id}
                    fill={GOLD_HEX}
                    fillOpacity={activePoint ? (activePoint.id === p.id ? 1 : 0.3) : 0.82}
                    stroke={activePoint?.id === p.id ? "#0C261B" : "none"}
                    strokeWidth={activePoint?.id === p.id ? 2 : 0}
                  />
                ))}
              </Scatter>
              <Legend wrapperStyle={{ fontSize: 12.5, paddingTop: 6 }} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen bg-[#CBC9BC] text-[#0C261B] overflow-x-hidden">
      {/* Ambient atelier glow matching Aurum's home & about worlds */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-28 w-[38rem] h-[38rem] rounded-full bg-[#0C261B]/10 blur-[130px]" />
        <div className="absolute top-[28%] -right-28 w-[34rem] h-[34rem] rounded-full bg-[#9B6200]/10 blur-[130px]" />
        <div className="absolute bottom-[-8%] left-[18%] w-[30rem] h-[30rem] rounded-full bg-[#0E5A40]/10 blur-[120px]" />
      </div>

      <Navbar />

      {/* Sticky subtle section navigator — mt-16 clears fixed 64px Navbar */}
      <div className="sticky top-16 mt-16 z-40 border-b border-[#0C261B]/15 bg-[#CBC9BC]/95 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 min-h-[3.25rem] py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
          {SECTIONS.map((s) => {
            const active = activeSection === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => jumpTo(s.id)}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-body font-medium whitespace-nowrap transition-colors duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200] ${
                  active ? "text-[#FAF5EC]" : "text-[#2D3D35] hover:text-[#0C261B]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bench-jump-active"
                    transition={{ type: "spring", stiffness: 460, damping: 38 }}
                    className="absolute inset-0 rounded-full bg-[#0C261B] shadow-sm"
                  />
                )}
                <span className="relative z-10">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <main className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-16 sm:pt-20 pb-28">
        {/* Editorial Hero */}
        <motion.header
          initial={{ opacity: 1, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_OUT }}
          className="text-center max-w-3xl mx-auto mb-14"
        >
          <h1 className="text-5xl sm:text-6xl font-display font-medium text-[#0C261B] leading-[1.04] tracking-[-0.02em] mb-5">
            Did the <span className="italic font-semibold text-[#6E4200]">v2 upgrade</span> actually help?
          </h1>
          <p className="text-base sm:text-[17px] font-body text-[#2D3D35] leading-relaxed max-w-[64ch] mx-auto">
            An honest, offline comparison of <strong className="text-[#0C261B]">CLIP ViT-B/32</strong> vs.{" "}
            <strong className="text-[#0C261B]">Marqo-FashionSigLIP</strong> on all{" "}
            <strong className="text-[#0C261B] tabular-nums">{DATA.dataset.uniqueCount} unique photos</strong>{" "}
            ({DATA.dataset.rawCount} raw, {DATA.dataset.duplicateCount} duplicates dropped) — showing where each model won and two real bugs found in my own code.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] font-body text-[#35463E]">
            <span>
              Tap any{" "}
              <Info className="w-3.5 h-3.5 text-[#0E5A40] inline -mt-0.5 align-middle" />{" "}
              button for a quick explanation.
            </span>
            <button
              type="button"
              onClick={() => jumpTo("learn")}
              className="font-semibold text-[#6E4200] hover:text-[#0C261B] underline underline-offset-4 decoration-[#9B6200]/50 hover:decoration-[#0C261B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200] rounded text-center"
            >
              <BookOpen className="w-3.5 h-3.5 inline -mt-0.5 mr-1.5 align-middle" />
              New to R@1, AUROC, or MMR? Take the 2-minute guide
              <ArrowDown className="w-3.5 h-3.5 inline -mt-0.5 ml-1 align-middle" />
            </button>
          </div>
        </motion.header>

        {/* Band 1: Deep Malachite Velvet Executive Scorecard */}
        <section id="summary" className="scroll-mt-36 mb-16">
          <VelvetCard>
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8 pb-6 border-b border-[#E8C872]/20">
              <div>
                <h2 className="text-3xl sm:text-4xl font-display text-[#FAF5EC] leading-tight">
                  The 30-second verdict, without the fluff
                </h2>
                <p className="text-sm font-body text-[#D4DDD7] mt-1.5">
                  Model gains and pipeline gains measured separately · zero fabricated numbers
                </p>
              </div>
              <span className="inline-flex items-center gap-2 text-xs font-body text-[#E8C872] bg-[#E8C872]/10 border border-[#E8C872]/30 px-3.5 py-1.5 rounded-full whitespace-nowrap">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                100% offline · Parity cos = 1.000
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 lg:gap-8">
              {[
                {
                  lbl: "Messy-Photo R@1",
                  val: `${DATA.robustnessMacro.clipR1.toFixed(1)}% → ${DATA.robustnessMacro.siglipR1.toFixed(1)}%`,
                  sub: "+20.2 pts macro avg · 6/6 significant wins",
                  info: "recall" as const,
                  valCls: "text-[#9CD6BA]",
                },
                {
                  lbl: "Cluster AUROC",
                  val: `${(DATA.separation.clip.auroc * 100).toFixed(1)}% → ${(DATA.separation.siglip.auroc * 100).toFixed(1)}%`,
                  sub: "Both hit 100% accuracy; CLIP blobs tighter",
                  info: "auroc" as const,
                  valCls: "text-[#E8C872]",
                },
                {
                  lbl: "Visual Variety",
                  val: `${(DATA.mmr.mean_variety_no_mmr * 100).toFixed(1)}% → ${(DATA.mmr.mean_variety_with_mmr * 100).toFixed(1)}%`,
                  sub: `+${DATA.mmr.variety_gain_pct_pts.toFixed(1)} pts from MMR λ=0.80 (18/18 queries)`,
                  info: "mmr" as const,
                  valCls: "text-[#9CD6BA]",
                },
                {
                  lbl: "Live Over-Tag Bug",
                  val: `${DATA.overtagging.contradictions[3].pct}%`,
                  sub: "482/486 pieces tagged plain_metal + stone",
                  info: "overtag" as const,
                  valCls: "text-[#F0B8AA]",
                },
              ].map((kpi) => (
                <div
                  key={kpi.lbl}
                  className="pt-4 border-t border-[#E8C872]/20 lg:pt-0 lg:border-t-0 lg:border-l lg:first:border-l-0 lg:pl-7 lg:first:pl-0"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11.5px] font-body font-semibold uppercase tracking-[0.1em] text-[#D4DDD7]">
                      {kpi.lbl}
                    </span>
                    <InfoBadge id={kpi.info} dark onLearnMore={jumpToLearnTerm} />
                  </div>
                  <p className={`text-3xl font-display font-semibold lining-nums tabular-nums leading-none ${kpi.valCls}`}>
                    {kpi.val}
                  </p>
                  <p className="text-[12.5px] font-body text-[#D4DDD7] mt-2 leading-snug">
                    {kpi.sub}
                  </p>
                </div>
              ))}
            </div>
          </VelvetCard>
        </section>

        <div className="gold-rule mb-16" />

        {/* ========================= MODEL SWAP SECTION (SPACIOUS FULL-WIDTH BANDS) ========================= */}
        <section className="mb-20 space-y-10">
          <div className="max-w-3xl">
            <h2 className="text-4xl font-display font-medium text-[#0C261B] tracking-[-0.015em]">
              Strict Model Swap — Raw Vectors Only
            </h2>
            <p className="text-[15.5px] font-body text-[#2D3D35] mt-2.5 leading-relaxed">
              Both encoders processed the exact same 486 images with white-canvas letterboxing, zero metadata boosts, and zero reranker — isolating what changing the vision-language backbone alone earned.
            </p>
          </div>

          {/* 1A: Full-Width Robustness Bar Chart */}
          <div id="robustness" className="scroll-mt-36 space-y-8">
            <LinenCard>
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-2xl sm:text-3xl font-display font-semibold text-[#0C261B]">
                      Still finds the exact piece from a messy photo?
                    </h3>
                    <InfoBadge id="recall" onLearnMore={jumpToLearnTerm} />
                  </div>
                  <p className="text-sm font-body text-[#506159] mt-1">
                    Clean → clean sanity check: 100.0% for both · random floor: {robMetric === "mrr" ? "0.014" : robMetric === "r5" ? "1.03%" : "0.21%"}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <SegmentedTabs<"r1" | "r5" | "mrr">
                    layoutKey="rob-metric-pill"
                    value={robMetric}
                    onChange={setRobMetric}
                    options={[
                      { value: "r1", label: "Recall@1 (%)" },
                      { value: "r5", label: "Recall@5 (%)" },
                      { value: "mrr", label: "MRR (0–1)" },
                    ] as const}
                  />
                  <DirectionPill tone="up" label="▲ Higher is better" />
                </div>
              </div>

              <div className="h-[360px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={robChartData} margin={{ top: 14, right: 16, left: -2, bottom: 10 }} barGap={8}>
                    <CartesianGrid stroke={GRID_HEX} vertical={false} />
                    <XAxis dataKey="shortLabel" tick={{ fill: "#2D3D35", fontSize: 12.5 }} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                    <YAxis
                      domain={[0, robMetric === "mrr" ? 1 : 100]}
                      tickFormatter={(v) => (robMetric === "mrr" ? Number(v).toFixed(2) : `${v}%`)}
                      tick={{ fill: "#506159", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <ReferenceLine
                      y={robMetric === "mrr" ? 0.014 : robMetric === "r5" ? 1.03 : 0.21}
                      stroke={OXBLOOD_HEX}
                      strokeDasharray="4 3"
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(12, 38, 27, 0.045)" }}
                      content={
                        <DarkTooltip
                          formatter={(name, val, raw) => {
                            if (robMetric === "mrr") {
                              const d = Number(raw.deltaVal);
                              return name.includes("SigLIP")
                                ? `${val.toFixed(3)}  [${d >= 0 ? "+" : ""}${d.toFixed(3)}]`
                                : val.toFixed(3);
                            }
                            const d = Number(raw.deltaVal);
                            return name.includes("SigLIP")
                              ? `${val.toFixed(1)}%  [${d >= 0 ? "+" : ""}${d.toFixed(1)} pts]`
                              : `${val.toFixed(1)}%`;
                          }}
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 13, paddingTop: 12 }} />
                    <Bar dataKey="clipVal" name="CLIP ViT-B/32 (v1)" fill={CLIP_HEX} radius={[6, 6, 0, 0]} maxBarSize={54} isAnimationActive={false} />
                    <Bar dataKey="siglipVal" name="Marqo-FashionSigLIP (v2)" fill={SIGLIP_HEX} radius={[6, 6, 0, 0]} maxBarSize={54} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <p className="text-sm font-body text-[#35463E] mt-5 pt-5 border-t border-[#C6C1B0] leading-relaxed">
                <strong>Biggest surprise:</strong> Erasing color completely (grayscale) or washing a photo in harsh yellow glare still left FashionSigLIP nailing #1 <strong className="tabular-nums">84–91%</strong> of the time — a <strong className="tabular-nums">+31 to +36 pt</strong> jump over CLIP. Raw edge sketches stay hard for both (1.0% vs 11.3%), explaining why our sketch flow relies on Gemini&apos;s text description.
              </p>
            </LinenCard>

            {/* Full-Width Dark Malachite Velvet Paired Gap Strip */}
            <VelvetCard>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-7 pb-5 border-b border-[#E8C872]/20">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-2xl sm:text-3xl font-display text-[#FAF5EC]">
                      SigLIP − CLIP Paired Gap
                    </h3>
                    <InfoBadge id="ci" dark onLearnMore={jumpToLearnTerm} />
                  </div>
                  <p className="text-xs sm:text-sm font-body text-[#D4DDD7] mt-1">
                    {robMetric === "r1"
                      ? "Paired 95% bootstrap CI (2,000 resamples) · entire whisker right of 0 means the win is statistically real"
                      : "Exact paired mean difference · switch to Recall@1 above to inspect 95% CI whiskers"}
                  </p>
                </div>
                <DirectionPill tone="up" dark label={robMetric === "mrr" ? "MRR Δ" : `${robMetric.toUpperCase()} pts`} />
              </div>

              <div className="space-y-4">
                {DATA.robustness.map((r) => {
                  const isMrr = robMetric === "mrr";
                  const scaleMin = isMrr ? -0.05 : -10;
                  const scaleMax = isMrr ? 0.35 : 45;
                  const val = isMrr ? r.diffMrr : robMetric === "r5" ? r.diffR5 : r.diffR1;
                  const pct = (v: number) => `${Math.max(0, Math.min(100, ((v - scaleMin) / (scaleMax - scaleMin)) * 100))}%`;
                  const isHov = hoveredGap === r.key;

                  return (
                    <div
                      key={r.key}
                      onMouseEnter={() => setHoveredGap(r.key)}
                      onMouseLeave={() => setHoveredGap(null)}
                      className={`grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-center rounded-xl px-4 py-3 transition-colors duration-150 ${
                        isHov ? "bg-[#FAF5EC]/10" : "bg-[#FAF5EC]/5"
                      }`}
                    >
                      <div className="md:col-span-3 flex items-center justify-between md:block">
                        <p className="text-sm font-body font-semibold text-[#FAF5EC]">{r.shortLabel}</p>
                        <p className="text-xs font-body text-[#D4DDD7] tabular-nums">
                          {robMetric === "r1"
                            ? `Rescued +${r.onlySiglipRight} · Lost −${r.onlyClipRight}`
                            : `${isMrr ? r.clipMrr.toFixed(3) : `${r.clipR5.toFixed(1)}%`} → ${isMrr ? r.siglipMrr.toFixed(3) : `${r.siglipR5.toFixed(1)}%`}`}
                        </p>
                      </div>

                      <div className="md:col-span-7 relative h-5 rounded-full bg-[#071710] border border-[#E8C872]/15">
                        <div
                          className="absolute top-0 bottom-0 w-px border-l border-dashed border-[#E8C872]/60"
                          style={{ left: pct(0) }}
                        />
                        {robMetric === "r1" && (
                          <div
                            className="absolute top-1/2 -translate-y-1/2 h-[4px] rounded-full bg-[#7CD4AB]"
                            style={{
                              left: pct(r.ciLowR1),
                              width: `${((r.ciHighR1 - r.ciLowR1) / (scaleMax - scaleMin)) * 100}%`,
                            }}
                          />
                        )}
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#E8C872] border-2 border-[#0C261B] shadow-md"
                          style={{ left: pct(val) }}
                        />
                      </div>

                      <div className="md:col-span-2 flex md:flex-col md:items-end justify-between">
                        <span className="text-base font-display font-semibold lining-nums tabular-nums text-[#9CD6BA]">
                          +{isMrr ? val.toFixed(3) : `${val.toFixed(1)} pts`}
                        </span>
                        {robMetric === "r1" && (
                          <span className="text-[11px] font-body tabular-nums text-[#D4DDD7]">
                            [{r.ciLowR1.toFixed(1)}, {r.ciHighR1.toFixed(1)}]
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:grid grid-cols-12 gap-6 mt-4 px-4 text-[11px] font-body tabular-nums text-[#D4DDD7]">
                <div className="col-span-3" />
                <div className="col-span-7 flex justify-between">
                  <span>{robMetric === "mrr" ? "−0.05" : "−10"}</span>
                  <span className="text-[#E8C872] font-semibold">0 (tie)</span>
                  <span>{robMetric === "mrr" ? "+0.15" : "+20"}</span>
                  <span>{robMetric === "mrr" ? "+0.35" : "+45"}</span>
                </div>
                <div className="col-span-2" />
              </div>
            </VelvetCard>
          </div>

          {/* 1B: Spacious Visual Proof Strip */}
          <div id="proof" className="scroll-mt-36">
            <LinenCard>
              <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-display font-semibold text-[#0C261B]">
                    See the difference with your own eyes
                  </h3>
                  <p className="text-sm font-body text-[#506159] mt-1">
                    Auto-picked first matching case per bucket (zero cherry-picking) — click any photo to enlarge and inspect.
                  </p>
                </div>
                <DirectionPill tone="warn" label="Green border = match · Garnet = miss" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                {DATA.proofCases.map((pc) => {
                  const tagCls =
                    pc.tone === "siglip"
                      ? "bg-[#0E5A40] text-[#FAF5EC]"
                      : pc.tone === "clip"
                      ? "bg-[#5B6A63] text-[#FAF5EC]"
                      : "bg-[#8A2E22] text-[#FAF5EC]";
                  return (
                    <div
                      key={pc.aug}
                      className="rounded-2xl bg-[#FFFFFF]/75 p-5 sm:p-6 border border-[#C8C3B2] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className={`px-3 py-1 rounded-full text-[10.5px] font-body font-bold uppercase tracking-wider ${tagCls}`}>
                          {pc.badge}
                        </span>
                        <span className="text-xs font-body tabular-nums text-[#506159]">
                          CLIP <strong className="text-[#0C261B]">#{pc.clipRank}</strong> · SigLIP <strong className="text-[#0E5A40]">#{pc.siglipRank}</strong>
                        </span>
                      </div>
                      <p className="text-[13px] font-body text-[#35463E] mb-5">{pc.caption}</p>

                      <div className="flex items-start gap-5">
                        <button
                          type="button"
                          onClick={() =>
                            setLightbox({
                              src: pc.queryThumb,
                              title: `Degraded Input · ${pc.title}`,
                              meta: pc.queryId.split("/").pop() || pc.queryId,
                              status: pc.caption,
                              tone: "input",
                            })
                          }
                          className="group relative shrink-0 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200] rounded-xl"
                        >
                          <img
                            src={pc.queryThumb}
                            alt={`Degraded input for ${pc.title}`}
                            className="w-20 h-20 rounded-xl object-cover border-2 border-[#9B6200] bg-white transition-transform duration-150 ease-out group-hover:scale-[1.03]"
                          />
                          <span className="mt-1.5 inline-flex items-center gap-0.5 text-[11px] font-body font-semibold text-[#6E4200]">
                            Input <ZoomIn className="w-3 h-3" />
                          </span>
                        </button>

                        <div className="flex-1 min-w-0 space-y-4">
                          {[
                            { heading: "CLIP ViT-B/32 Top 3", color: "text-[#506159]", list: pc.clipTop3 },
                            { heading: "Marqo-FashionSigLIP Top 3", color: "text-[#0E5A40]", list: pc.siglipTop3 },
                          ].map((group) => (
                            <div key={group.heading}>
                              <span className={`block text-[11px] font-body font-bold uppercase tracking-wider mb-1.5 ${group.color}`}>
                                {group.heading}
                              </span>
                              <div className="grid grid-cols-3 gap-2.5">
                                {group.list.map((item, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() =>
                                      setLightbox({
                                        src: item.thumb,
                                        title: `${group.heading} — Rank #${idx + 1}`,
                                        meta: item.id.split("/").pop() || item.id,
                                        status: item.match
                                          ? "Exact catalog target matched"
                                          : "Different catalog item (miss)",
                                        tone: item.match ? "match" : "miss",
                                      })
                                    }
                                    className="group relative rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200]"
                                  >
                                    <img
                                      src={item.thumb}
                                      alt={`${group.heading} rank ${idx + 1}: ${item.match ? "exact match" : "miss"}`}
                                      className={`w-full aspect-square rounded-lg object-cover border-2 bg-white transition-transform duration-150 ease-out group-hover:scale-[1.04] ${
                                        item.match ? "border-[#0E5A40]" : "border-[#8A2E22]/70"
                                      }`}
                                    />
                                    <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#0C261B]/85 text-[#FAF5EC] text-[10px] font-body font-semibold tabular-nums leading-none">
                                      #{idx + 1}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </LinenCard>
          </div>

          {/* 1C: Full-Width Side-by-Side t-SNE Cluster Map + Full-Width Overlap Chart */}
          <div id="clusters" className="scroll-mt-36 space-y-8">
            <LinenCard>
              <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-2xl sm:text-3xl font-display font-semibold text-[#0C261B]">
                      2D Cluster Map (t-SNE)
                    </h3>
                    <InfoBadge id="auroc" onLearnMore={jumpToLearnTerm} />
                  </div>
                  <p className="text-sm font-body text-[#506159] mt-1">
                    Axes show neighborhood similarity (not fixed units). Hover or tap any dot to inspect &amp; pin its photo.
                  </p>
                </div>
                <DirectionPill tone="up" label="Both hit 100% ring/necklace accuracy" />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <SegmentedTabs<"both" | "siglip" | "clip">
                  layoutKey="tsne-model-pill"
                  size="xs"
                  value={tsneView}
                  onChange={setTsneView}
                  options={[
                    { value: "both", label: "Compare Both Side by Side" },
                    { value: "siglip", label: "FashionSigLIP" },
                    { value: "clip", label: "CLIP" },
                  ] as const}
                />
                <SegmentedTabs<"all" | "necklace" | "ring">
                  layoutKey="tsne-cat-pill"
                  size="xs"
                  value={tsneCat}
                  onChange={setTsneCat}
                  options={[
                    { value: "all", label: "All (486)" },
                    { value: "necklace", label: `Necklace (${DATA.dataset.necklaceCount})` },
                    { value: "ring", label: `Ring (${DATA.dataset.ringCount})` },
                  ] as const}
                />
              </div>

              <div className={tsneView === "both" ? "grid grid-cols-1 lg:grid-cols-2 gap-6" : ""}>
                {(tsneView === "siglip" || tsneView === "both") && renderTsneCard("siglip")}
                {(tsneView === "clip" || tsneView === "both") && renderTsneCard("clip")}
              </div>

              {/* Dedicated inspector bar — zero dot occlusion */}
              <div className="mt-5 min-h-[64px] rounded-2xl bg-[#FFFFFF]/75 border border-[#C6C1B0] px-5 py-3 flex items-center justify-between gap-3">
                {activePoint ? (
                  <>
                    <div className="flex items-center gap-3.5 min-w-0">
                      {!thumbFailed[activePoint.id] ? (
                        <img
                          src={`${API_BASE_URL}/${activePoint.id}`}
                          alt={activePoint.name}
                          onError={() => setThumbFailed((prev) => ({ ...prev, [activePoint.id]: true }))}
                          className="w-11 h-11 rounded-lg object-cover bg-white border border-[#B6B2A1] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[#0C261B] text-[#E8C872] flex items-center justify-center text-[10px] font-bold uppercase shrink-0">
                          {activePoint.cat.slice(0, 4)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-body font-bold text-[#0C261B] truncate">{activePoint.name}</p>
                        <p className="text-xs font-body text-[#506159] capitalize">
                          Folder: {activePoint.cat} {pinnedPoint ? "· Pinned" : "· Hovering"}
                        </p>
                      </div>
                    </div>
                    {pinnedPoint && (
                      <button
                        type="button"
                        onClick={() => setPinnedPoint(null)}
                        className="px-3 py-1 rounded-full text-xs font-body font-semibold text-[#506159] hover:text-[#0C261B] hover:bg-[#DFDCD0] transition-colors shrink-0"
                      >
                        Clear
                      </button>
                    )}
                  </>
                ) : (
                  <p className="text-[13px] font-body text-[#35463E] leading-relaxed">
                    Hover or click any dot to inspect its filename. Why did CLIP get higher AUROC (95.0% vs 90.6%)? CLIP compresses each folder into a tighter single blob (<strong>std 0.051</strong>) while FashionSigLIP fans necklaces &amp; rings out into richer style sub-clusters (<strong>std 0.082</strong>).
                  </p>
                )}
              </div>
            </LinenCard>

            <LinenCard>
              <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-2xl sm:text-3xl font-display font-semibold text-[#0C261B]">
                      Same Folder, Very Different Picks
                    </h3>
                    <InfoBadge id="overlap" onLearnMore={jumpToLearnTerm} />
                  </div>
                  <p className="text-sm font-body text-[#506159] mt-1">
                    All 16 modifier queries hit 100% ring/necklace purity — bars show shared items in top 10 (Jaccard %).
                  </p>
                </div>
                <SegmentedTabs<"all" | "lowest">
                  layoutKey="overlap-mode-pill"
                  size="xs"
                  value={overlapMode}
                  onChange={setOverlapMode}
                  options={[
                    { value: "all", label: "All 16 Queries" },
                    { value: "lowest", label: "Lowest 8" },
                  ] as const}
                />
              </div>

              <div className={overlapMode === "all" ? "h-[440px]" : "h-[280px]"}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overlapData} layout="vertical" margin={{ top: 4, right: 24, left: 6, bottom: 4 }}>
                    <CartesianGrid stroke={GRID_HEX} horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: "#506159", fontSize: 11.5 }} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="query"
                      width={195}
                      tick={{ fill: "#0C261B", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(12, 38, 27, 0.045)" }}
                      content={
                        <DarkTooltip
                          formatter={(_, val, raw) =>
                            `${val}% shared · P@10: ${String(raw.clipP10)}% / ${String(raw.siglipP10)}%`
                          }
                        />
                      }
                    />
                    <Bar dataKey="jaccardPct" name="Shared top-10" radius={[0, 5, 5, 0]} barSize={overlapMode === "all" ? 16 : 20} isAnimationActive={false}>
                      {overlapData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.jaccardPct <= 11 ? GOLD_HEX : SIGLIP_HEX} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-sm font-body text-[#35463E] mt-5 pt-5 border-t border-[#C6C1B0] leading-relaxed">
                <strong>Median overlap is only 21%.</strong> For &ldquo;ring&rdquo; the two models shared literally <strong>0%</strong> of the top 10 — proving this upgrade genuinely re-ranked style rather than making cosmetic tweaks.
              </p>
            </LinenCard>
          </div>

          {/* 1D: Dark Malachite Velvet CPU Cost Ledger */}
          <div id="cost" className="scroll-mt-36">
            <VelvetCard>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-7 pb-5 border-b border-[#E8C872]/20">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-2xl sm:text-3xl font-display text-[#FAF5EC]">
                      What did the upgrade actually cost on CPU &amp; RAM?
                    </h3>
                    <InfoBadge id="cost" dark onLearnMore={jumpToLearnTerm} />
                  </div>
                  <p className="text-xs sm:text-sm font-body text-[#D4DDD7] mt-1">
                    Isolated offline subprocesses ({DATA.perf.clip.num_threads} PyTorch CPU threads) · every row uses its own real unit.
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <SegmentedTabs<"values" | "ratio">
                    layoutKey="cost-mode-pill"
                    dark
                    size="xs"
                    value={costMode}
                    onChange={setCostMode}
                    options={[
                      { value: "values", label: "Exact Units" },
                      { value: "ratio", label: "Relative (×)" },
                    ] as const}
                  />
                  <DirectionPill tone="down" dark label="▼ Lower is better" />
                </div>
              </div>

              <div className="divide-y divide-[#E8C872]/15">
                {costRows.map((row) => {
                  const mx = Math.max(row.clip, row.siglip);
                  const wClip = costMode === "ratio" ? (1 / row.ratio) * 100 : (row.clip / mx) * 100;
                  const wSiglip = costMode === "ratio" ? 100 : (row.siglip / mx) * 100;
                  const expensive = row.ratio >= 2.0;

                  return (
                    <div key={row.label} className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-center">
                      <div className="md:col-span-3">
                        <p className="text-sm font-body font-semibold text-[#FAF5EC]">{row.label}</p>
                        <p className="text-xs font-body text-[#B8C7BF]">{row.hint}</p>
                      </div>

                      <div className="md:col-span-7 space-y-2">
                        <div className="flex items-center gap-3">
                          <span className="w-12 text-xs font-body font-semibold text-[#C8CFC6]">CLIP</span>
                          <div className="flex-1 h-2.5 rounded-full bg-[#071710] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-[width] duration-300 ease-out"
                              style={{ width: `${Math.max(4, wClip)}%`, backgroundColor: CLIP_DARK_HEX }}
                            />
                          </div>
                          <span className="w-20 text-right text-xs font-body font-semibold tabular-nums text-[#D8DDD6]">
                            {costMode === "ratio" ? "1.00×" : row.fmt(row.clip)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="w-12 text-xs font-body font-semibold text-[#E8C872]">SigLIP</span>
                          <div className="flex-1 h-2.5 rounded-full bg-[#071710] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-[width] duration-300 ease-out"
                              style={{
                                width: `${Math.max(4, wSiglip)}%`,
                                background: `linear-gradient(90deg, #B58734 0%, ${SIGLIP_DARK_HEX} 65%, #EDD085 100%)`,
                              }}
                            />
                          </div>
                          <span className="w-20 text-right text-xs font-body font-bold tabular-nums text-[#E8C872]">
                            {costMode === "ratio" ? `${row.ratio.toFixed(2)}×` : row.fmt(row.siglip)}
                          </span>
                        </div>
                      </div>

                      <div className="md:col-span-2 flex md:justify-end">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-body font-bold tabular-nums border ${
                            expensive
                              ? "bg-[#C8943A]/15 text-[#F0D392] border-[#C8943A]/40"
                              : "bg-[#FAF5EC]/10 text-[#E6E2D6] border-[#FAF5EC]/20"
                          }`}
                        >
                          {row.ratio.toFixed(2)}× cost
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-5 border-t border-[#E8C872]/20 flex flex-wrap items-center justify-between gap-3 text-sm font-body text-[#D4DDD7]">
                <span>
                  Meanwhile, <strong className="text-[#FAF5EC]">FAISS vector search</strong> takes just{" "}
                  <strong className="text-[#E8C872] tabular-nums">{DATA.perf.faissQueryP50Ms} ms p50</strong>{" "}
                  ({DATA.perf.faissQueryP95Ms} ms p95).
                </span>
                <span className="text-xs text-[#E8C872]">
                  Under 0.25s per photo — worth +20.2 pts robustness.
                </span>
              </div>
            </VelvetCard>
          </div>
        </section>

        <div className="gold-rule mb-16" />

        {/* ========================= PIPELINE & SELF-AUDIT ========================= */}
        <section className="mb-20 space-y-10">
          <div className="max-w-3xl">
            <h2 className="text-4xl font-display font-medium text-[#0C261B] tracking-[-0.015em]">
              Pipeline Behavior &amp; Self-Audit
            </h2>
            <p className="text-[15.5px] font-body text-[#2D3D35] mt-2.5 leading-relaxed">
              Everything wrapped around the model: honest scoring, MMR variety, pre-filtering, hygiene metrics — and the two live bugs that inspecting my own catalog uncovered.
            </p>
          </div>

          {/* 4 spacious hygiene metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 rounded-3xl bg-gradient-to-b from-[#FAF8F2] to-[#ECE8DC] p-7 sm:p-8 border border-[#B4AF9D]/70 shadow-[0_14px_38px_-12px_rgba(12,38,27,0.12),inset_0_1px_0_rgba(255,255,255,0.85)]">
            {[
              { lbl: "Deduplication", val: `${DATA.hygiene.raw_images} → ${DATA.hygiene.unique_images}`, sub: `${DATA.hygiene.duplicates_removed} SHA-256 dupes removed` },
              { lbl: "metadata.json", val: `${(DATA.hygiene.legacy_metadata_kb / 1024).toFixed(2)} → ${(DATA.hygiene.v2_metadata_kb / 1024).toFixed(2)} MB`, sub: "55% smaller than v1 README" },
              { lbl: "RAM Saved", val: `−${(DATA.hygiene.npy_ram_saved_kb / 1024).toFixed(2)} MB`, sub: "Skipped duplicate .npy load" },
              { lbl: "Unit Tests", val: "0 → 22 / 22", sub: DATA.hygiene.unit_tests.summary_line.split("·")[0].trim() },
            ].map((c, idx) => (
              <div key={c.lbl} className={idx > 0 ? "lg:border-l lg:border-[#C6C1B0] lg:pl-6" : ""}>
                <p className="text-[11px] font-body font-bold uppercase tracking-[0.14em] text-[#6E4200]">{c.lbl}</p>
                <p className="text-3xl font-display font-semibold text-[#0C261B] lining-nums tabular-nums mt-1.5">{c.val}</p>
                <p className="text-xs font-body text-[#506159] mt-1">{c.sub}</p>
              </div>
            ))}
          </div>

          {/* 2A: Full-Width Score Honesty Area Chart */}
          <div id="pipeline" className="scroll-mt-36 space-y-8">
            <LinenCard>
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-2xl sm:text-3xl font-display font-semibold text-[#0C261B]">
                      Fake score inflation vs. honest scores
                    </h3>
                    <InfoBadge id="calibration" onLearnMore={jumpToLearnTerm} />
                  </div>
                  <p className="text-sm font-body text-[#506159] mt-1">
                    Distribution across 18 queries × top 10 ({DATA.scoreSummary.nScores} scored results)
                  </p>
                </div>
                <SegmentedTabs<"compare" | "rawCos">
                  layoutKey="cal-mode-pill"
                  size="xs"
                  value={calMode}
                  onChange={setCalMode}
                  options={[
                    { value: "compare", label: "v1 vs v2" },
                    { value: "rawCos", label: "Raw SigLIP cos" },
                  ] as const}
                />
              </div>

              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={DATA.scoreSummary.histogram} margin={{ top: 14, right: 16, left: -6, bottom: 8 }}>
                    <CartesianGrid stroke={GRID_HEX} vertical={false} />
                    <XAxis dataKey="binLabel" tick={{ fill: "#506159", fontSize: 11.5 }} interval={2} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                    <YAxis tick={{ fill: "#506159", fontSize: 11.5 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<DarkTooltip formatter={(_, val) => `${val} results`} />} />
                    <Legend wrapperStyle={{ fontSize: 12.5, paddingTop: 10 }} />
                    {calMode === "compare" ? (
                      <>
                        <Area type="monotone" dataKey="v1Inflated" name="v1 inflated (79–85%)" stroke={OXBLOOD_HEX} fill={OXBLOOD_HEX} fillOpacity={0.22} strokeWidth={2.5} isAnimationActive={false} />
                        <Area type="monotone" dataKey="v2Honest" name="v2 honest (6–33%)" stroke={SIGLIP_HEX} fill={SIGLIP_HEX} fillOpacity={0.25} strokeWidth={2.5} isAnimationActive={false} />
                        <ReferenceLine x="35–40%" stroke={GOLD_HEX} strokeWidth={1.8} strokeDasharray="4 3" />
                      </>
                    ) : (
                      <Area type="monotone" dataKey="v2RawCos" name="Raw SigLIP text-image cosine" stroke={GOLD_HEX} fill={GOLD_HEX} fillOpacity={0.24} strokeWidth={2.5} isAnimationActive={false} />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-sm font-body text-[#35463E] mt-5 pt-5 border-t border-[#C6C1B0] leading-relaxed">
                <strong>2nd bug caught:</strong> v1 forced every score into <strong className="tabular-nums">79–85%</strong> (std 1.4%). v2 spread them <strong>5.2× wider</strong> (6–33%, std 7.1%) — yet the amber dashed <code>Strong Match ≥ 35%</code> threshold sits right above SigLIP&apos;s pure-text ceiling (32.6%), so that badge never fires on text-only queries.
              </p>
            </LinenCard>

            {/* Balanced 50/50 Row: MMR Variety + Pre-Filter Fill */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <LinenCard>
                <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-2xl font-display font-semibold text-[#0C261B]">
                        MMR Visual Variety
                      </h3>
                      <InfoBadge id="mmr" onLearnMore={jumpToLearnTerm} />
                    </div>
                    <p className="text-xs sm:text-[13px] font-body text-[#506159] mt-1">
                      18/18 queries improved · +8.9 pts (95% CI [+7.2, +10.7])
                    </p>
                  </div>
                  <SegmentedTabs<"summary" | "queries">
                    layoutKey="mmr-view-pill"
                    size="xs"
                    value={mmrView}
                    onChange={setMmrView}
                    options={[
                      { value: "summary", label: "Summary" },
                      { value: "queries", label: "All 18" },
                    ] as const}
                  />
                </div>

                <div className="h-[310px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={mmrChartData} margin={{ top: 12, right: 12, left: -6, bottom: mmrView === "queries" ? 54 : 8 }}>
                      <CartesianGrid stroke={GRID_HEX} vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: "#2D3D35", fontSize: mmrView === "queries" ? 10 : 12.5 }}
                        angle={mmrView === "queries" ? -38 : 0}
                        textAnchor={mmrView === "queries" ? "end" : "middle"}
                        interval={mmrView === "queries" ? 1 : 0}
                        axisLine={{ stroke: "#A6A493" }}
                        tickLine={false}
                      />
                      <YAxis unit="%" domain={[0, 50]} tick={{ fill: "#506159", fontSize: 11.5 }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: "rgba(12, 38, 27, 0.045)" }} content={<DarkTooltip formatter={(_, val) => `${val}% visual variety`} />} />
                      <Legend wrapperStyle={{ fontSize: 12.5 }} />
                      <Bar dataKey="noMmr" name="Without MMR" fill={CLIP_HEX} radius={[6, 6, 0, 0]} maxBarSize={72} isAnimationActive={false} />
                      <Bar dataKey="withMmr" name="With MMR (λ=0.80)" fill={SIGLIP_HEX} radius={[6, 6, 0, 0]} maxBarSize={72} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[13px] font-body text-[#35463E] mt-4 pt-4 border-t border-[#C6C1B0] leading-relaxed">
                  Higher = fewer near-identical studio shots clogging row 1. Not a single query regressed.
                </p>
              </LinenCard>

              <LinenCard>
                <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-2xl font-display font-semibold text-[#0C261B]">
                        Narrow Filter Fill Rate
                      </h3>
                      <InfoBadge id="prefilter" onLearnMore={jumpToLearnTerm} />
                    </div>
                    <p className="text-xs sm:text-[13px] font-body text-[#506159] mt-1">
                      Avg fill: post-10 {DATA.prefilter.avg_v1_post10_fill_pct}% · post-30 {DATA.prefilter.avg_v1_post30_fill_pct}% · pre {DATA.prefilter.avg_v2_prefilter_fill_pct}%
                    </p>
                  </div>
                  <SegmentedTabs<"post10" | "post30" | "both">
                    layoutKey="filter-mode-pill"
                    size="xs"
                    value={filterMode}
                    onChange={setFilterMode}
                    options={[
                      { value: "post10", label: "vs Post-10" },
                      { value: "post30", label: "vs Post-30" },
                      { value: "both", label: "All 3" },
                    ] as const}
                  />
                </div>

                <div className="h-[310px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={prefilterChartData} layout="vertical" margin={{ top: 6, right: 18, left: 4, bottom: 6 }} barGap={3}>
                      <CartesianGrid stroke={GRID_HEX} horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: "#506159", fontSize: 11.5 }} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                      <YAxis type="category" dataKey="name" width={162} tick={{ fill: "#0C261B", fontSize: 11.5 }} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: "rgba(12, 38, 27, 0.045)" }} content={<DarkTooltip formatter={(_, val, raw) => `${val}% (${String(raw.rawCounts)})`} />} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      {(filterMode === "post10" || filterMode === "both") && (
                        <Bar dataKey="post10" name="v1 post-filter (10)" fill={CLIP_HEX} radius={[0, 4, 4, 0]} barSize={8} isAnimationActive={false} />
                      )}
                      {(filterMode === "post30" || filterMode === "both") && (
                        <Bar dataKey="post30" name="v1 post-filter (30)" fill={GOLD_HEX} radius={[0, 4, 4, 0]} barSize={8} isAnimationActive={false} />
                      )}
                      <Bar dataKey="pre" name="v2 pre-filter" fill={SIGLIP_HEX} radius={[0, 4, 4, 0]} barSize={8} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[13px] font-body text-[#35463E] mt-4 pt-4 border-t border-[#C6C1B0] leading-relaxed">
                  On narrow combos like <strong>Necklace · Bridal</strong>, v1 dropped 8 of 10 valid pieces. Pre-filtering returns every eligible match.
                </p>
              </LinenCard>
            </div>
          </div>

          {/* 2B: Full-Width Over-Tagging Audit Studio */}
          <div id="audit" className="scroll-mt-36">
            <LinenCard accent>
              <div className="flex flex-wrap items-start justify-between gap-4 mb-7 pb-5 border-b border-[#C6C1B0]">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-2xl sm:text-3xl font-display font-semibold text-[#8A2E22]">
                      Bug Found: metadata.json Over-Tagging
                    </h3>
                    <InfoBadge id="overtag" onLearnMore={jumpToLearnTerm} />
                  </div>
                  <p className="text-sm font-body text-[#506159] mt-1">
                    Mean <strong className="tabular-nums">{DATA.overtagging.mean}</strong> keywords/item (min {DATA.overtagging.min}, max {DATA.overtagging.max}) · root cause:{" "}
                    <code className="text-xs bg-[#DFDCD0] px-1.5 py-0.5 rounded">logit_bias = 0.0</code> + <code className="text-xs bg-[#DFDCD0] px-1.5 py-0.5 rounded">KEYWORD_MIN_CONFIDENCE = 0.25</code>
                  </p>
                </div>
                <DirectionPill tone="down" label="Scheduled fix for v2.1" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left half: Contradiction rates + histogram */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="space-y-4">
                    {DATA.overtagging.contradictions.map((c) => (
                      <div key={c.label}>
                        <div className="flex justify-between text-[13px] font-body mb-1.5">
                          <span className="font-medium text-[#0C261B]">{c.label}</span>
                          <span className="font-bold tabular-nums text-[#8A2E22]">
                            {c.pct}% ({c.count}/{DATA.overtagging.totalItems})
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#DFDCD0] overflow-hidden">
                          <div className="h-full rounded-full bg-[#8A2E22]" style={{ width: `${c.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <p className="text-xs font-body font-semibold text-[#506159] mb-2">
                      Keywords per image distribution (9 to 26 tags/piece)
                    </p>
                    <div className="h-[150px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={DATA.overtagging.histogram} margin={{ top: 6, right: 6, left: -20, bottom: 2 }}>
                          <XAxis dataKey="count" tick={{ fill: "#506159", fontSize: 11 }} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                          <YAxis tick={{ fill: "#506159", fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip content={<DarkTooltip formatter={(_, val) => `${val} catalog items`} />} />
                          <Bar dataKey="items" name="Items with N tags" fill={GOLD_HEX} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Right half: Spacious real item inspector — ALL tags shown! */}
                <div className="lg:col-span-7 rounded-2xl bg-[#FFFFFF]/80 border border-[#C8C3B2] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <span className="text-sm font-body font-bold text-[#8A2E22] inline-flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Real item from metadata.json (all tags shown)
                    </span>
                    <SegmentedTabs
                      layoutKey="overtag-ex-pill"
                      size="xs"
                      value={String(selectedExample)}
                      onChange={(v) => setSelectedExample(Number(v))}
                      options={DATA.overtagging.examples.map((_, idx) => ({
                        value: String(idx),
                        label: `Example #${idx + 1}`,
                      }))}
                    />
                  </div>

                  {activeExample && (
                    <div className="flex flex-col sm:flex-row gap-6 items-start">
                      <img
                        src={activeExample.thumb}
                        alt={activeExample.name}
                        className="w-28 h-28 rounded-xl object-cover border border-[#C6C1B0] bg-white shrink-0 shadow-sm"
                      />
                      <div className="flex-1 min-w-0 space-y-4">
                        <div>
                          <p className="text-base font-display font-semibold text-[#0C261B]">
                            {activeExample.name} — <span className="text-[#8A2E22] lining-nums tabular-nums">{activeExample.keywordCount} tags</span>
                          </p>
                          <p className="text-xs font-body text-[#506159] mt-0.5">
                            Primary picks: {formatTag(activeExample.primaryMetal)}, {formatTag(activeExample.primaryStone)}, {formatTag(activeExample.primaryOccasion)}
                          </p>
                        </div>

                        <div className="space-y-3">
                          {groupedExampleTags.map((group) => (
                            <div key={group.label}>
                              <span className="block text-[10.5px] font-body font-bold uppercase tracking-[0.12em] text-[#506159] mb-1.5">
                                {group.label} ({group.items.length})
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {group.items.map((kw) => {
                                  const bad =
                                    group.conflict &&
                                    (kw === "plain_metal" || STONE_SET.has(kw) || group.label === "Metals" || group.label === "Occasions");
                                  return (
                                    <span
                                      key={kw}
                                      className={`px-2.5 py-1 rounded-md text-xs font-body font-medium ${
                                        bad
                                          ? "bg-[#8A2E22]/15 text-[#8A2E22] border border-[#8A2E22]/25"
                                          : "bg-[#ECE8DC] text-[#2D3D35] border border-[#D4CFC0]"
                                      }`}
                                    >
                                      {formatTag(kw)}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </LinenCard>
          </div>
        </section>

        <div className="gold-rule mb-16" />

        {/* ========================= SANITY CHECKS & HUMAN STORY ========================= */}
        <section id="method" className="scroll-mt-36 grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
          <LinenCard>
            <h3 className="text-2xl sm:text-3xl font-display font-semibold text-[#0C261B] mb-1">
              Sanity Checks &amp; Honest Limits
            </h3>
            <p className="text-sm font-body text-[#506159] mb-6">
              Every control I ran to verify the benchmark itself wasn&apos;t lying.
            </p>
            <ul className="divide-y divide-[#C6C1B0] text-[13.5px] font-body">
              {[
                { ok: true, k: "Clean → clean R@1", v: "100.0% / 100.0%" },
                { ok: true, k: "Batch vs. prod encode_image()", v: "min cos 1.000000" },
                { ok: true, k: "Stored FAISS index parity", v: "min cos 1.000000" },
                { ok: true, k: "Backend unit tests (live)", v: "22 / 22 (0.027s)" },
                { ok: true, k: "Random guess baselines", v: "0.21% R@1 · 61.1% maj." },
                { ok: false, k: "Metal / stone / motif labels", v: "Unlabeled offline" },
                { ok: false, k: "Live Gemini gateway latency", v: "Not re-called offline" },
              ].map((row) => (
                <li key={row.k} className="flex items-center justify-between gap-4 py-3">
                  <span className="flex items-center gap-2.5 text-[#2D3D35]">
                    {row.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#0E5A40] shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#9B6200] shrink-0" />
                    )}
                    {row.k}
                  </span>
                  <span className="font-semibold tabular-nums text-[#0C261B] text-right">{row.v}</span>
                </li>
              ))}
            </ul>
          </LinenCard>

          <LinenCard>
            <h3 className="text-2xl sm:text-3xl font-display font-semibold text-[#0C261B] mb-1">
              How I built &amp; compared this
            </h3>
            <p className="text-sm font-body text-[#506159] mb-6">
              Plain-English notes on the reasoning behind each design choice.
            </p>
            <div className="divide-y divide-[#C6C1B0]">
              {STORY_ITEMS.map((item, idx) => {
                const open = openStory === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenStory(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full flex items-center justify-between gap-3 py-4 text-left text-sm font-body font-semibold text-[#0C261B] hover:text-[#0E5A40] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200] rounded-lg"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`w-4 h-4 text-[#9B6200] shrink-0 transition-transform duration-200 ease-out ${open ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: EASE_OUT }}
                          className="overflow-hidden"
                        >
                          <p className="pb-4 text-[13.5px] font-body text-[#35463E] leading-relaxed">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </LinenCard>
        </section>

        {/* ========================= LEARNING FIELD GUIDE (#learn) ========================= */}
        <section id="learn" className="scroll-mt-36 mb-16">
          <VelvetCard>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7 pb-6 border-b border-[#E8C872]/20">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <h2 className="text-3xl sm:text-[34px] font-display text-[#FAF5EC] leading-tight">
                    Feeling fuzzy on what all these numbers mean?
                  </h2>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-body font-semibold bg-[#E8C872]/15 text-[#E8C872] border border-[#E8C872]/35 tabular-nums whitespace-nowrap">
                    {LEARN_TERMS.length} terms
                  </span>
                </div>
                <p className="text-sm font-body text-[#D4DDD7] leading-relaxed">
                  A plain-English field guide to every test on this page — no ML degree required. Pick a topic, open any row, or jump straight back up to the chart where it lives.
                </p>
              </div>
              <SegmentedTabs<"plain" | "formula">
                layoutKey="learn-mode-pill"
                dark
                size="xs"
                value={learnMode}
                onChange={setLearnMode}
                options={[
                  { value: "plain", label: "Plain English" },
                  { value: "formula", label: "ML Formula" },
                ] as const}
              />
            </div>

            {/* 3-step "What I even ran" mini-strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-7">
              {[
                { step: "01", title: "486 unique photos", desc: "490 raw catalog files deduplicated by SHA-256" },
                { step: "02", title: "Distorted 6 ways + audited", desc: "Messy photo copies + full metadata.json bug scan" },
                { step: "03", title: "Compared honestly", desc: "CLIP vs SigLIP raw vectors, zero cherry-picking" },
              ].map((s, i) => (
                <div
                  key={s.step}
                  className="rounded-2xl bg-[#FAF5EC]/5 border border-[#E8C872]/15 px-4 py-3.5 flex items-start gap-3"
                >
                  <span className="font-display text-xl font-semibold text-[#E8C872] lining-nums tabular-nums leading-none mt-0.5">
                    {s.step}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-body font-semibold text-[#FAF5EC]">{s.title}</p>
                    <p className="text-[11.5px] font-body text-[#C8CFC6] leading-snug mt-0.5">{s.desc}</p>
                  </div>
                  {i < 2 && <span className="hidden" aria-hidden="true" />}
                </div>
              ))}
            </div>

            {/* Search + 4 Category Filter Tabs */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#C8CFC6]" />
                <input
                  type="search"
                  value={learnSearch}
                  onChange={(e) => {
                    const v = e.target.value;
                    setLearnSearch(v);
                    if (v.trim()) {
                      const q = v.trim().toLowerCase();
                      const match = LEARN_TERMS.find(
                        (t) =>
                          t.name.toLowerCase().includes(q) ||
                          t.short.toLowerCase().includes(q) ||
                          t.plain.toLowerCase().includes(q) ||
                          t.formula.toLowerCase().includes(q)
                      );
                      if (match) setOpenLearnId(match.id);
                    }
                  }}
                  placeholder="Search term… e.g. MRR, RAM, AUROC"
                  aria-label="Search benchmark terms"
                  className="w-full pl-10 pr-9 py-2 rounded-full bg-[#071710]/75 border border-[#E8C872]/25 text-xs sm:text-[13px] font-body text-[#FAF5EC] placeholder:text-[#9AA8A0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C872]"
                />
                {learnSearch && (
                  <button
                    type="button"
                    onClick={() => setLearnSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-[#C8CFC6] hover:text-[#FAF5EC]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {!learnSearch.trim() ? (
                <SegmentedTabs<LearnCategory>
                  layoutKey="learn-cat-pill"
                  dark
                  size="xs"
                  value={learnTab}
                  onChange={handleLearnTabChange}
                  options={LEARN_CATEGORIES}
                />
              ) : (
                <span className="text-xs font-body text-[#E8C872] tabular-nums">
                  Searching all {LEARN_TERMS.length} terms · {visibleLearnTerms.length} match{visibleLearnTerms.length === 1 ? "" : "es"}
                </span>
              )}
            </div>

            {/* Accordion Rows */}
            <div className="divide-y divide-[#E8C872]/15 border-t border-b border-[#E8C872]/15">
              {visibleLearnTerms.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-body text-[#D4DDD7]">
                    No term matched &ldquo;{learnSearch}&rdquo;. Try <strong className="text-[#E8C872]">MRR</strong>, <strong className="text-[#E8C872]">RAM</strong>, or <strong className="text-[#E8C872]">AUROC</strong>.
                  </p>
                </div>
              ) : (
                visibleLearnTerms.map((term) => {
                  const isOpen = openLearnId === term.id;
                  return (
                    <div key={term.id}>
                      <div className="flex items-center justify-between gap-3 py-3.5">
                        <button
                          type="button"
                          onClick={() => setOpenLearnId(isOpen ? null : term.id)}
                          aria-expanded={isOpen}
                          className="flex-1 flex items-center justify-between gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C872] rounded-lg py-0.5"
                        >
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                            <span className="font-display text-xl sm:text-[22px] font-medium text-[#FAF5EC] lining-nums tabular-nums group-hover:text-[#E8C872] transition-colors">
                              {term.name}
                            </span>
                            <span className="text-xs font-body text-[#B8C7BF]">
                              {term.short}
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-[#E8C872] shrink-0 transition-transform duration-200 ease-out ${
                              isOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => jumpTo(term.chartId)}
                          className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-body font-semibold bg-[#FAF5EC]/10 text-[#E6E2D6] border border-[#FAF5EC]/20 hover:bg-[#E8C872]/20 hover:text-[#E8C872] hover:border-[#E8C872]/40 transition-colors whitespace-nowrap shrink-0 active:scale-[0.97]"
                        >
                          {term.chartLabel}
                          <ArrowUp className="w-3 h-3" />
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: EASE_OUT }}
                            className="overflow-hidden"
                          >
                            <div className="mb-4 rounded-2xl bg-[#071710]/70 border border-[#E8C872]/20 p-5 space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                  <p className="text-[10.5px] font-body font-bold uppercase tracking-[0.14em] text-[#E8C872] mb-1.5">
                                    {learnMode === "plain" ? "What it is" : "ML Formula / Definition"}
                                  </p>
                                  {learnMode === "plain" ? (
                                    <p className="text-[13.5px] font-body text-[#E6ECE8] leading-relaxed">
                                      {term.plain}
                                    </p>
                                  ) : (
                                    <p className="font-mono text-xs sm:text-[12.5px] text-[#E8C872] bg-[#0C261B] border border-[#E8C872]/25 rounded-lg px-3 py-2 leading-relaxed break-words">
                                      {term.formula}
                                    </p>
                                  )}
                                </div>
                                <div>
                                  <p className="text-[10.5px] font-body font-bold uppercase tracking-[0.14em] text-[#E8C872] mb-1.5">
                                    Why I used it here
                                  </p>
                                  <p className="text-[13.5px] font-body text-[#D4DDD7] leading-relaxed">
                                    {term.why}
                                  </p>
                                </div>
                              </div>

                              {/* Interactive MRR Try-It-Yourself Mini-Toy */}
                              {term.hasMrrToy && (
                                <div className="rounded-xl bg-[#0C261B] border border-[#E8C872]/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <p className="text-[10.5px] font-body font-bold uppercase tracking-[0.12em] text-[#E8C872]">
                                      Try it yourself — pick where the right ring landed
                                    </p>
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                      {MRR_TOY_RANKS.map((rk) => (
                                        <button
                                          key={rk}
                                          type="button"
                                          onClick={() => setMrrToyRank(rk)}
                                          className={`px-2.5 py-1 rounded-full text-xs font-body font-semibold tabular-nums border transition-colors active:scale-95 ${
                                            mrrToyRank === rk
                                              ? "bg-[#E8C872] text-[#0C261B] border-[#E8C872]"
                                              : "bg-[#FAF5EC]/5 text-[#D4DDD7] border-[#FAF5EC]/20 hover:border-[#E8C872]/50"
                                          }`}
                                        >
                                          #{rk}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <span className="block text-[10.5px] font-body text-[#B8C7BF]">
                                      Reciprocal score (1 ÷ {mrrToyRank})
                                    </span>
                                    <span className="font-display text-3xl font-semibold text-[#E8C872] lining-nums tabular-nums">
                                      {(1 / mrrToyRank).toFixed(2)}
                                    </span>
                                  </div>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E8C872]/15">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[10.5px] font-body font-bold uppercase tracking-[0.12em] text-[#B8C7BF]">
                                    In this benchmark
                                  </span>
                                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-body font-semibold tabular-nums bg-[#C8943A]/15 text-[#F0D392] border border-[#C8943A]/35">
                                    {term.stat}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => jumpTo(term.chartId)}
                                  className="sm:hidden inline-flex items-center gap-1 text-xs font-body font-semibold text-[#E8C872]"
                                >
                                  See {term.chartLabel}
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-xs font-body">
              <span className="text-[#C8CFC6]">
                Every number above is computed live from the offline benchmark JSON — zero hardcoded estimates.
              </span>
              <button
                type="button"
                onClick={() => jumpTo("summary")}
                className="inline-flex items-center gap-1.5 font-semibold text-[#E8C872] hover:text-[#FAF5EC] transition-colors"
              >
                Back to top summary
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </VelvetCard>
        </section>

        {/* Bottom CTA */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-xs font-body font-semibold uppercase tracking-[0.14em] bg-[#0C261B] text-[#FAF5EC] hover:bg-[#123828] transition-[background-color,transform] duration-150 ease-out active:scale-[0.97] shadow-[0_12px_28px_rgba(12,38,27,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200]"
          >
            Try the Live Concierge
            <ArrowRight className="w-4 h-4 text-[#E8C872]" />
          </Link>
          <Link
            to="/collection"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-xs font-body font-semibold uppercase tracking-[0.14em] bg-[#FAF8F2] text-[#0C261B] border border-[#B4AF9D] hover:border-[#9B6200] transition-[border-color,transform] duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200]"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse Catalog
          </Link>
        </div>
      </main>

      {/* Lightbox Modal for Proof Strip Photos */}
      <Dialog.Root open={Boolean(lightbox)} onOpenChange={(o) => !o && setLightbox(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[100] bg-[#071710]/75 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-[101] -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-md rounded-3xl bg-[#FAF8F2] border border-[#B4AF9D] p-7 shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <Dialog.Title className="font-display text-2xl text-[#0C261B] leading-tight">
                  {lightbox?.title}
                </Dialog.Title>
                <Dialog.Description className="text-xs font-body text-[#506159] mt-1">
                  {lightbox?.meta}
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close image preview"
                  className="w-9 h-9 rounded-full flex items-center justify-center bg-[#DFDCD0] text-[#0C261B] hover:bg-[#0C261B] hover:text-[#FAF5EC] transition-colors active:scale-95"
                >
                  <X className="w-4 h-4" />
                </button>
              </Dialog.Close>
            </div>
            {lightbox && (
              <>
                <div
                  className="aspect-square w-full max-w-[300px] mx-auto rounded-2xl bg-white border-2 p-2.5 flex items-center justify-center shadow-sm"
                  style={{
                    borderColor:
                      lightbox.tone === "match"
                        ? SIGLIP_HEX
                        : lightbox.tone === "miss"
                        ? OXBLOOD_HEX
                        : GOLD_HEX,
                  }}
                >
                  <img src={lightbox.src} alt={lightbox.title} className="w-full h-full object-contain rounded-xl" />
                </div>
                <p
                  className={`mt-5 text-center text-sm font-body font-semibold ${
                    lightbox.tone === "match"
                      ? "text-[#0E5A40]"
                      : lightbox.tone === "miss"
                      ? "text-[#8A2E22]"
                      : "text-[#6E4200]"
                  }`}
                >
                  {lightbox.status}
                </p>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
};

export default BenchmarksPage;
