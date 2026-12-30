import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import * as Popover from "@radix-ui/react-popover";
import {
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
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Info,
  Layers,
  ShieldCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { API_BASE_URL } from "@/services/api";
import rawData from "@/data/benchmarkData.json";

type TsnePoint = { x: number; y: number; cat: string; id: string; name: string };
type BenchmarkPayload = typeof rawData;
const DATA = rawData as BenchmarkPayload;

const CLIP_HEX = "#6E7F78";
const SIGLIP_HEX = "#0E6347";
const GOLD_HEX = "#9B6200";
const RING_HEX = "#B47A12";
const TERRA_HEX = "#A83E30";
const GRID_HEX = "rgba(12, 38, 27, 0.14)";

const STONE_WORDS = new Set(["diamond", "ruby", "emerald", "sapphire", "pearl", "gemstone"]);

const INFO_COPY: Record<string, { title: string; body: string; note: string }> = {
  recall: {
    title: "Recall@1 / Recall@5 / MRR",
    body: "Imagine blurring or tilting a photo of a ring, then asking the model to find that exact ring inside all 486 pieces. Recall@1 counts how often it nails #1; Recall@5 checks the top row; MRR gives partial credit for near-misses (#2 = 0.5, #3 = 0.33).",
    note: "Random guessing lands at 0.21% Recall@1 — so anything big here is genuinely real.",
  },
  ci: {
    title: "Paired 95% Confidence Interval",
    body: "Instead of comparing two sloppy separate error bars, I subtracted CLIP's result from SigLIP's on every single image, then resampled those 486 differences 2,000 times.",
    note: "When the entire whisker stays right of 0, the win is unlikely to be luck.",
  },
  auroc: {
    title: "AUROC Cluster Separation",
    body: "Pick one random pair from the same folder and one mixed ring+necklace pair. AUROC is the chance the same-folder pair scores higher (50% = coin flip, 100% = perfect).",
    note: "I used AUROC instead of raw cosine because CLIP and SigLIP speak on completely different numeric scales.",
  },
  overlap: {
    title: "Top-10 Shared Items (Jaccard)",
    body: "Out of the combined unique items returned in both models' top 10, how many actually appear in both lists? 0% means completely different picks; 100% means identical.",
    note: "Both got 100% on easy ring/necklace folders, yet median overlap was only 21% — showing how differently they rank style.",
  },
  rss: {
    title: "Active RAM (Why I ignored load-time RSS)",
    body: "Hugging Face safetensors are lazy-mapped by the OS, so CLIP looks like it only uses 42 MB right after loading. That's an illusion — measuring RSS after encoding shows the real RAM held in production.",
    note: "Always compare apples-to-apples active memory, never lazy mmap numbers.",
  },
  calibration: {
    title: "Score Calibration Honesty",
    body: "Legacy v1 added 0.70 + raw × 0.45 to every cosine score, cramming all 180 results into fake 79–85% Match badges. v2 removed that inflation — and caught a second bug: pure text SigLIP scores top out at 32.6%, just under our 35% 'Strong Match' label.",
    note: "Calibrating those label thresholds per model is an easy v2.1 UX fix.",
  },
  mmr: {
    title: "Visual Variety (1 − Avg Similarity)",
    body: "Standard vector search loves clustering 4 near-identical studio shots side by side. MMR (λ = 0.80) balances 80% relevance with 20% visual freshness so the top row shows more distinct designs.",
    note: "Flipped to '1 − ILS' so higher always means better on this page.",
  },
  prefilter: {
    title: "Pre-Filter vs. Post-Filter",
    body: "Post-filtering grabs the top 10 items globally, then throws away anything that misses your dropdown filter — leaving awkward gaps like 2/10 bridal necklaces. Pre-filtering narrows the catalog before ranking.",
    note: "v2 hits 100% fill across every tested narrow query.",
  },
  overtag: {
    title: "metadata.json Over-Tagging Bug",
    body: "Our offline builder kept every tag with SigLIP sigmoid probability ≥ 0.25. Because SigLIP's sigmoids aren't calibrated for flat cutoffs, almost every piece got flooded with 15–26 tags — including 'plain_metal' AND gemstones at the same time.",
    note: "Fix: switch to top-margin gating and block 'plain_metal' whenever a stone is primary.",
  },
};

function InfoBadge({ id, dark = false }: { id: keyof typeof INFO_COPY; dark?: boolean }) {
  const entry = INFO_COPY[id];
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Explain ${entry.title}`}
          className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold transition-colors shrink-0 focus:outline-none focus:ring-2 focus:ring-[#9B6200]/60 ${
            dark
              ? "bg-[#E5C169]/20 text-[#E5C169] border border-[#E5C169]/40 hover:bg-[#E5C169]/30"
              : "bg-[#0E6347] text-[#FAF5EC] hover:bg-[#9B6200]"
          }`}
        >
          <Info className="w-3 h-3" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="center"
          sideOffset={8}
          className="z-[90] w-80 max-w-[90vw] rounded-2xl border border-[#E5C169]/40 bg-[#0C261B] p-4 text-[#FAF5EC] shadow-2xl"
        >
          <p className="font-display text-lg text-[#E5C169] leading-snug mb-1.5">
            {entry.title}
          </p>
          <p className="font-body text-xs text-[#E4EAE6] leading-relaxed mb-2">
            {entry.body}
          </p>
          <p className="font-body text-[11px] text-[#EAD085]/90 border-t border-[#E5C169]/20 pt-2">
            {entry.note}
          </p>
          <Popover.Arrow className="fill-[#0C261B]" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function DirectionBadge({ good, label }: { good: "up" | "down" | "audit"; label: string }) {
  const cls =
    good === "up"
      ? "bg-[#0E6347]/10 text-[#0E6347] border-[#0E6347]/30"
      : good === "down"
      ? "bg-[#A83E30]/10 text-[#A83E30] border-[#A83E30]/30"
      : "bg-[#9B6200]/10 text-[#7A4B00] border-[#9B6200]/30";
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full border text-[11px] font-body font-semibold tracking-wide whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

function FramedCard({
  children,
  className = "",
  innerClassName = "",
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}) {
  return (
    <div className={`rounded-3xl border border-[#A6A493] bg-[#C0BEB0] p-2 shadow-[0_14px_36px_rgba(12,38,27,0.08)] ${className}`}>
      <div className={`h-full rounded-2xl border border-[#A6A493]/70 bg-[#ECEAE0] p-5 sm:p-6 ${innerClassName}`}>
        {children}
      </div>
    </div>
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
    <div className="rounded-xl border border-[#E5C169]/40 bg-[#0C261B] px-3.5 py-2.5 text-[#FAF5EC] shadow-xl text-xs font-body max-w-[260px]">
      {label !== undefined && (
        <p className="font-semibold text-[#EAD085] mb-1.5">{label}</p>
      )}
      <div className="space-y-1">
        {payload.map((p, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#D8E1DC]">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: p.color || "#E5C169" }} />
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
    q: "Why split Model Comparison and Pipeline Performance?",
    a: "When I upgraded Aurum from v1 to v2, I changed both the brain (CLIP → FashionSigLIP) and the wiring around it (prompt ensembling, pre-filtering, honest scoring, MMR diversity). Mixing both in one chart would hide what actually helped — so Section 1 feeds raw vectors through the exact same wrapper, and Section 2 grades the pipeline separately.",
  },
  {
    q: "Why not test keyword accuracy using metadata.json?",
    a: "That would be letting FashionSigLIP grade its own homework. Worse, when I actually audited metadata.json I found 99.2% of items had contradictory tags ('plain_metal' AND a gemstone!) because our flat 0.25 sigmoid cutoff was way too loose. Never blindly trust auto-generated tags as ground truth.",
  },
  {
    q: "How did both models run identically with zero cheating?",
    a: "Both encoders went through the exact production backend/encoder.py wrapper with white-canvas letterboxing and L2 normalization, isolated in separate offline Python subprocesses (HF_HUB_OFFLINE=1, zero API calls). I verified numerical parity against single-image production encode_image() calls (min cosine = 1.000000) and against the stored jewellery_faiss.index (min cosine = 1.000000).",
  },
  {
    q: "Wait — why did CLIP beat SigLIP on AUROC (95.0% vs 90.6%)?",
    a: "I expected SigLIP to win every bar, so this surprised me too! Both models actually scored 100.0% (0 errors out of 486) separating rings from necklaces. CLIP just packed each folder into a tighter single blob (within-class std 0.051 vs SigLIP's 0.082), because SigLIP spreads rings and necklaces apart into finer style/stone/metal neighborhoods. Tighter binary blobs ≠ better jewellery taste!",
  },
  {
    q: "What did I refuse to fake here?",
    a: "I have zero human labels for fine-grained metal, stone, or motif attributes on these 486 photos — so you won't see made-up 'Rose Gold Accuracy: 96%' bars anywhere on this page. Whenever I want real gold attribute scores, I built a local blind 0/1/2 grading sheet (scratch/blind_eval.html) that hides which model returned each image.",
  },
];

const fadeUp = {
  initial: { opacity: 1, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: "some" as const },
  transition: { duration: 0.4, ease: [0.23, 1, 0.32, 1] as const },
};

const BenchmarksPage = () => {
  const [robMetric, setRobMetric] = useState<"r1" | "r5" | "mrr">("r1");
  const [tsneModel, setTsneModel] = useState<"siglip" | "clip">("siglip");
  const [tsneCat, setTsneCat] = useState<"all" | "necklace" | "ring">("all");
  const [hoveredPoint, setHoveredPoint] = useState<TsnePoint | null>(null);
  const [thumbFailed, setThumbFailed] = useState<Record<string, boolean>>({});
  const [costView, setCostView] = useState<"latency" | "memory">("latency");
  const [calMode, setCalMode] = useState<"compare" | "rawCos">("compare");
  const [mmrView, setMmrView] = useState<"summary" | "queries">("summary");
  const [selectedExample, setSelectedExample] = useState(0);
  const [openStory, setOpenStory] = useState<number | null>(0);

  const robChartData = useMemo(
    () =>
      DATA.robustness.map((row) => ({
        ...row,
        clipVal:
          robMetric === "r1" ? row.clipR1 : robMetric === "r5" ? row.clipR5 : Number((row.clipMrr * 100).toFixed(1)),
        siglipVal:
          robMetric === "r1" ? row.siglipR1 : robMetric === "r5" ? row.siglipR5 : Number((row.siglipMrr * 100).toFixed(1)),
        deltaVal:
          robMetric === "r1"
            ? row.diffR1
            : robMetric === "r5"
            ? row.diffR5
            : Number((row.diffMrr * 100).toFixed(1)),
      })),
    [robMetric]
  );

  const tsnePoints = useMemo(() => {
    const src = tsneModel === "siglip" ? DATA.tsne.siglip : DATA.tsne.clip;
    return {
      necklace: tsneCat === "ring" ? [] : src.filter((p) => p.cat === "necklace"),
      ring: tsneCat === "necklace" ? [] : src.filter((p) => p.cat === "ring"),
    };
  }, [tsneModel, tsneCat]);

  const sortedOverlap = useMemo(
    () => [...DATA.modifierQueries].sort((a, b) => a.jaccardPct - b.jaccardPct).slice(0, 12),
    []
  );

  const costData = useMemo(() => {
    if (costView === "latency") {
      return [
        { name: "Photo p50 (ms)", clip: DATA.perf.clip.single_image_p50_ms, siglip: DATA.perf.siglip.single_image_p50_ms, unit: "ms" },
        { name: "Photo p95 (ms)", clip: DATA.perf.clip.single_image_p95_ms, siglip: DATA.perf.siglip.single_image_p95_ms, unit: "ms" },
        { name: "Text p50 (ms)", clip: DATA.perf.clip.single_text_p50_ms, siglip: DATA.perf.siglip.single_text_p50_ms, unit: "ms" },
        { name: "486-img Build (s)", clip: Number((DATA.perf.clip.batch_encode_total_s).toFixed(1)), siglip: Number((DATA.perf.siglip.batch_encode_total_s).toFixed(1)), unit: "s" },
      ];
    }
    return [
      { name: "Active RSS (MB)", clip: Math.round(DATA.perf.clip.rss_end_mb), siglip: Math.round(DATA.perf.siglip.rss_end_mb), unit: "MB" },
      { name: "Load Time (s×100)", clip: Math.round(DATA.perf.clip.load_time_s * 100), siglip: Math.round(DATA.perf.siglip.load_time_s * 100), unit: "cs" },
      { name: "Params (M)", clip: DATA.perf.clip.params_millions, siglip: DATA.perf.siglip.params_millions, unit: "M" },
      { name: "FAISS Index (KB/10)", clip: Math.round(DATA.perf.clip.index_bytes / 10240), siglip: Math.round(DATA.perf.siglip.index_bytes / 10240), unit: "×10KB" },
    ];
  }, [costView]);

  const mmrChartData = useMemo(() => {
    if (mmrView === "summary") {
      return [
        {
          name: "Top-10 Average (18 queries)",
          noMmr: Number((DATA.mmr.mean_variety_no_mmr * 100).toFixed(1)),
          withMmr: Number((DATA.mmr.mean_variety_with_mmr * 100).toFixed(1)),
        },
      ];
    }
    return DATA.mmr.per_query.map((q) => ({
      name: q.query.length > 18 ? q.query.slice(0, 17) + "…" : q.query,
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
        rawCounts: `v1(10): ${r.v1_postfilter_top10}/${r.expected_max_fill} · v1(30): ${r.v1_postfilter_top30}/${r.expected_max_fill} · v2: ${r.v2_prefilter_top10}/${r.expected_max_fill}`,
      })),
    []
  );

  const activeExample = DATA.overtagging.examples[selectedExample];
  const sepActive = tsneModel === "siglip" ? DATA.separation.siglip : DATA.separation.clip;

  return (
    <div className="relative min-h-screen bg-[#CBC9BC] text-[#0C261B] overflow-x-hidden">
      {/* Subtle ambient glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-28 -left-24 w-[34rem] h-[34rem] rounded-full bg-[#0C261B]/5 blur-[120px]" />
        <div className="absolute top-[25%] -right-24 w-[32rem] h-[32rem] rounded-full bg-[#9B6200]/10 blur-[120px]" />
      </div>

      <Navbar />

      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 pt-28 sm:pt-32 pb-24">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          className="text-center max-w-3xl mx-auto mb-10"
        >
          <div className="inline-flex items-center gap-3 mb-4">
            <span className="h-px w-6 sm:w-8 bg-[#9B6200]/75" />
            <span className="text-[11px] font-body font-semibold uppercase tracking-[0.26em] text-[#9B6200]">
              Model &amp; Pipeline Lab · 100% Offline Audit
            </span>
            <span className="h-px w-6 sm:w-8 bg-[#9B6200]/75" />
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-medium text-[#0C261B] leading-[1.06] mb-4">
            Did the <span className="gold-text italic font-medium">v2 upgrade</span> actually help?
          </h1>
          <p className="text-[15px] sm:text-base font-body text-[#2C3A33] leading-relaxed">
            An honest, reproducible look at switching from <strong className="text-[#0C261B]">CLIP ViT-B/32</strong> to{" "}
            <strong className="text-[#0C261B]">Marqo-FashionSigLIP</strong> on all{" "}
            <strong className="text-[#0C261B]">{DATA.dataset.uniqueCount} unique catalog photos</strong> ({DATA.dataset.rawCount} raw,{" "}
            {DATA.dataset.duplicateCount} exact duplicates removed) — including where CLIP kept up and two real bugs I found in my own code.
          </p>
          <p className="mt-3 text-xs font-body text-[#4D5F57] inline-flex items-center gap-1.5 justify-center">
            Tap any <Info className="w-3.5 h-3.5 text-[#0E6347]" /> icon for a plain-English explanation.
          </p>
        </motion.header>

        {/* Malachite Velvet Executive Scorecard */}
        <motion.section
          {...fadeUp}
          className="relative rounded-3xl border border-[#C99D3E]/45 bg-gradient-to-br from-[#103224] via-[#0C261B] to-[#081A12] p-2 shadow-[0_22px_52px_rgba(8,26,18,0.28)] mb-12"
        >
          <div className="rounded-2xl border border-[#E5C169]/25 p-5 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
              <div>
                <p className="text-[11px] font-body font-semibold uppercase tracking-[0.24em] text-[#EAD085]">
                  30-Second Summary
                </p>
                <h2 className="text-2xl sm:text-3xl font-display text-[#FAF5EC] mt-0.5">
                  The short version, without the fluff
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-body text-[#D5E1DA]">
                <ShieldCheck className="w-4 h-4 text-[#E5C169]" />
                Zero API calls · Parity cos = 1.000
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  lbl: "Messy-Photo R@1",
                  val: `${DATA.robustnessMacro.clipR1.toFixed(1)}% → ${DATA.robustnessMacro.siglipR1.toFixed(1)}%`,
                  sub: "+20.2 pts macro avg (6/6 significant wins)",
                  info: "recall" as const,
                  accent: "text-[#9AE6C2]",
                },
                {
                  lbl: "Ring vs Necklace AUROC",
                  val: `${(DATA.separation.clip.auroc * 100).toFixed(1)}% → ${(DATA.separation.siglip.auroc * 100).toFixed(1)}%`,
                  sub: "Both hit 100% accuracy; CLIP blobs tighter",
                  info: "auroc" as const,
                  accent: "text-[#EAD085]",
                },
                {
                  lbl: "Top-10 Visual Variety",
                  val: `${(DATA.mmr.mean_variety_no_mmr * 100).toFixed(1)}% → ${(DATA.mmr.mean_variety_with_mmr * 100).toFixed(1)}%`,
                  sub: `+${DATA.mmr.variety_gain_pct_pts.toFixed(1)} pts from MMR λ=0.80 (18/18 queries)`,
                  info: "mmr" as const,
                  accent: "text-[#9AE6C2]",
                },
                {
                  lbl: "Self-Audit Bug Caught",
                  val: `${DATA.overtagging.contradictions[3].pct}%`,
                  sub: "482/486 pieces tagged plain_metal + stone",
                  info: "overtag" as const,
                  accent: "text-[#F29C8E]",
                },
              ].map((kpi) => (
                <div
                  key={kpi.lbl}
                  className="rounded-2xl border border-[#E5C169]/20 bg-[#FAF5EC]/5 p-4"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-body font-semibold uppercase tracking-[0.12em] text-[#EAD085]">
                      {kpi.lbl}
                    </span>
                    <InfoBadge id={kpi.info} dark />
                  </div>
                  <p className={`text-xl sm:text-2xl font-display font-semibold tabular-nums ${kpi.accent}`}>
                    {kpi.val}
                  </p>
                  <p className="text-[11.5px] font-body text-[#CBD6D0] mt-1 leading-snug">
                    {kpi.sub}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        <div className="gold-rule mb-12" />

        {/* ========================= SECTION 1 ========================= */}
        <section className="mb-16">
          <div className="mb-8">
            <div className="inline-flex items-center gap-2.5 mb-2">
              <span className="w-5 h-px bg-[#9B6200]" />
              <span className="text-[11px] font-body font-semibold uppercase tracking-[0.24em] text-[#9B6200]">
                Section 01 · Strict Model Swap (Raw Vectors Only)
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-display text-[#0C261B]">
              CLIP ViT-B/32 vs. Marqo-FashionSigLIP
            </h2>
            <p className="text-sm sm:text-[15px] font-body text-[#2C3A33] mt-2 max-w-3xl leading-relaxed">
              Same 486 images, same white-canvas letterboxing, zero metadata boosts, zero reranker. I kept this separate from the pipeline upgrades so you can actually tell what the model swap itself earned.
            </p>
          </div>

          {/* 1A: Robustness Interactive Chart + CI Gap */}
          <motion.div {...fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
            <FramedCard className="lg:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl sm:text-2xl font-display font-semibold text-[#0C261B]">
                      Can it still find the exact piece from a messy photo?
                    </h3>
                    <InfoBadge id="recall" />
                  </div>
                  <p className="text-xs font-body text-[#4D5F57] mt-0.5">
                    6 realistic photo degradations · clean sanity check = 100.0% · random floor = 0.21%
                  </p>
                </div>
                <DirectionBadge good="up" label="▲ Higher is better" />
              </div>

              <div className="flex flex-wrap items-center gap-2 mb-4">
                {(
                  [
                    ["r1", "Recall@1 (%)"],
                    ["r5", "Recall@5 (%)"],
                    ["mrr", "MRR (×100)"],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setRobMetric(k)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-body font-semibold border transition-colors ${
                      robMetric === k
                        ? "bg-[#0C261B] text-[#FAF5EC] border-[#C99D3E]/60"
                        : "bg-[#D5D3C7] text-[#0C261B] border-[#A6A493] hover:border-[#9B6200]"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={robChartData} margin={{ top: 10, right: 8, left: -16, bottom: 8 }} barGap={4}>
                    <CartesianGrid stroke={GRID_HEX} vertical={false} />
                    <XAxis dataKey="shortLabel" tick={{ fill: "#2C3A33", fontSize: 11 }} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: "#4D5F57", fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                    <ReferenceLine y={0.21} stroke={TERRA_HEX} strokeDasharray="4 3" />
                    <Tooltip
                      cursor={{ fill: "rgba(12, 38, 27, 0.05)" }}
                      content={
                        <DarkTooltip
                          formatter={(name, val, raw) => {
                            const suf = robMetric === "mrr" ? ` (${(val / 100).toFixed(3)})` : "%";
                            if (name.includes("SigLIP")) {
                              const d = Number(raw.deltaVal);
                              return `${val}${suf}  [${d >= 0 ? "+" : ""}${d} pts]`;
                            }
                            return `${val}${suf}`;
                          }}
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                    <Bar dataKey="clipVal" name="CLIP ViT-B/32 (v1)" fill={CLIP_HEX} radius={[5, 5, 0, 0]} animationDuration={450} />
                    <Bar dataKey="siglipVal" name="Marqo-FashionSigLIP (v2)" fill={SIGLIP_HEX} radius={[5, 5, 0, 0]} animationDuration={450} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs font-body text-[#374740] mt-3 pt-3 border-t border-[#A6A493]/50 leading-relaxed">
                <strong>What surprised me:</strong> Even stripping all color away (grayscale) or drowning a ring in yellow glare still left FashionSigLIP landing #1 over 84–90% of the time — a <strong>+31 to +36 pt</strong> jump over CLIP. On raw edge sketches both struggle (1.0% vs 11.3%), which proves why our live sketch flow still relies on Gemini&apos;s description rather than raw doodle pixels.
              </p>
            </FramedCard>

            {/* Right panel: Paired 95% CI Forest Plot */}
            <FramedCard className="lg:col-span-4">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-display font-semibold text-[#0C261B]">
                    SigLIP − CLIP Gap
                  </h3>
                  <InfoBadge id="ci" />
                </div>
                <span className="text-[10.5px] font-body font-semibold text-[#0E6347]">R@1 pts</span>
              </div>
              <p className="text-[11.5px] font-body text-[#4D5F57] mb-5">
                Paired 95% bootstrap CI · 2,000 resamples · right of 0 = SigLIP wins
              </p>

              <div className="space-y-4">
                {DATA.robustness.map((r) => {
                  const scaleMin = -10;
                  const scaleMax = 45;
                  const pct = (v: number) => `${((v - scaleMin) / (scaleMax - scaleMin)) * 100}%`;
                  return (
                    <div key={r.key}>
                      <div className="flex items-center justify-between text-[11.5px] font-body mb-1">
                        <span className="font-medium text-[#0C261B]">{r.shortLabel}</span>
                        <span className="font-semibold tabular-nums text-[#0E6347]">
                          +{r.diffR1.toFixed(1)} pts
                          <span className="text-[#4D5F57] font-normal ml-1">
                            (+{r.onlySiglipRight}/−{r.onlyClipRight})
                          </span>
                        </span>
                      </div>
                      <div className="relative h-5 rounded-full bg-[#DEDBD0] border border-[#C0BEB0]">
                        {/* Zero reference line */}
                        <div
                          className="absolute top-0 bottom-0 w-px bg-[#0C261B]/60 border-l border-dashed border-[#0C261B]/40"
                          style={{ left: pct(0) }}
                        />
                        {/* Whisker */}
                        <div
                          className="absolute top-1/2 -translate-y-1/2 h-[3px] rounded-full bg-[#0E6347]"
                          style={{
                            left: pct(r.ciLowR1),
                            width: `${((r.ciHighR1 - r.ciLowR1) / (scaleMax - scaleMin)) * 100}%`,
                          }}
                        />
                        {/* Mean dot */}
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-[#0E6347] border-2 border-[#FAF5EC] shadow-sm"
                          style={{ left: pct(r.diffR1) }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-5 rounded-xl bg-[#0C261B]/5 border border-[#A6A493]/70 p-3 text-[11px] font-body text-[#2C3A33]">
                <strong>(+wins/−losses)</strong> is McNemar&apos;s exact item count — e.g. on grayscale, SigLIP rescued <strong>180</strong> items CLIP missed and only lost <strong>4</strong>.
              </div>
            </FramedCard>
          </motion.div>

          {/* 1B: Real Visual Proof Strip (self-contained WebP — loads even if HF Space sleeps!) */}
          <motion.div {...fadeUp} className="mb-8">
            <FramedCard>
              <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-xl sm:text-2xl font-display font-semibold text-[#0C261B]">
                    See the difference with your own eyes
                  </h3>
                  <p className="text-xs font-body text-[#4D5F57] mt-0.5">
                    Auto-picked first matching example per bucket (zero cherry-picking) — bundled as local WebPs so they load instantly.
                  </p>
                </div>
                <DirectionBadge good="audit" label="Green = exact match · Red = miss" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {DATA.proofCases.map((pc) => {
                  const badgeCls =
                    pc.tone === "siglip"
                      ? "bg-[#0E6347] text-[#FAF5EC]"
                      : pc.tone === "clip"
                      ? "bg-[#6E7F78] text-[#FAF5EC]"
                      : "bg-[#A83E30] text-[#FAF5EC]";
                  return (
                    <div
                      key={pc.aug}
                      className="rounded-2xl border border-[#A6A493]/80 bg-[#F7F5EE] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-body font-bold uppercase tracking-wider ${badgeCls}`}>
                          {pc.badge}
                        </span>
                        <span className="text-[11px] font-body tabular-nums text-[#4D5F57]">
                          CLIP #{pc.clipRank} · SigLIP #{pc.siglipRank}
                        </span>
                      </div>
                      <p className="text-xs font-body text-[#2C3A33] mb-3">{pc.caption}</p>

                      <div className="flex items-start gap-3">
                        <div className="shrink-0 text-center">
                          <img
                            src={pc.queryThumb}
                            alt={`Query ${pc.title}`}
                            className="w-16 h-16 rounded-lg object-cover border-2 border-[#9B6200] bg-white"
                          />
                          <span className="block text-[9.5px] font-body font-semibold text-[#9B6200] mt-1">
                            Input
                          </span>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div>
                            <span className="block text-[9.5px] font-body font-semibold uppercase tracking-wider text-[#6E7F78] mb-1">
                              CLIP Top 3
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {pc.clipTop3.map((item, idx) => (
                                <img
                                  key={idx}
                                  src={item.thumb}
                                  alt=""
                                  className={`w-full aspect-square rounded-md object-cover border-2 bg-white ${
                                    item.match ? "border-[#0E6347]" : "border-[#A83E30]/75"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          <div>
                            <span className="block text-[9.5px] font-body font-semibold uppercase tracking-wider text-[#0E6347] mb-1">
                              FashionSigLIP Top 3
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {pc.siglipTop3.map((item, idx) => (
                                <img
                                  key={idx}
                                  src={item.thumb}
                                  alt=""
                                  className={`w-full aspect-square rounded-md object-cover border-2 bg-white ${
                                    item.match ? "border-[#0E6347]" : "border-[#A83E30]/75"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </FramedCard>
          </motion.div>

          {/* 1C: Interactive t-SNE Cluster Explorer + Modifier-Query Overlap */}
          <motion.div {...fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
            <FramedCard className="lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-display font-semibold text-[#0C261B]">
                      Interactive 2D Cluster Map (t-SNE)
                    </h3>
                    <InfoBadge id="auroc" />
                  </div>
                  <p className="text-xs font-body text-[#4D5F57] mt-0.5">
                    Hover any dot to inspect its filename &amp; photo · AUROC {(sepActive.auroc * 100).toFixed(1)}% · Cohen&apos;s d = {sepActive.cohens_d.toFixed(2)} · intra-std = {sepActive.intra_std.toFixed(3)}
                  </p>
                </div>
                <DirectionBadge good="up" label="Both hit 100% accuracy" />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5">
                  {(["siglip", "clip"] as const).map((mk) => (
                    <button
                      key={mk}
                      type="button"
                      onClick={() => setTsneModel(mk)}
                      className={`px-3 py-1 rounded-full text-xs font-body font-semibold border transition-colors ${
                        tsneModel === mk
                          ? "bg-[#0C261B] text-[#FAF5EC] border-[#C99D3E]/60"
                          : "bg-[#D5D3C7] text-[#0C261B] border-[#A6A493] hover:border-[#9B6200]"
                      }`}
                    >
                      {mk === "siglip" ? "FashionSigLIP (v2)" : "CLIP ViT-B/32 (v1)"}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  {(["all", "necklace", "ring"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setTsneCat(c)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-body font-medium border transition-colors capitalize ${
                        tsneCat === c
                          ? "bg-[#9B6200] text-[#FAF5EC] border-[#9B6200]"
                          : "bg-transparent text-[#2C3A33] border-[#A6A493] hover:border-[#9B6200]"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative h-[300px] w-full rounded-xl bg-[#F7F5EE] border border-[#A6A493]/70 p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 12, bottom: 10, left: 0 }}>
                    <CartesianGrid stroke={GRID_HEX} />
                    <XAxis type="number" dataKey="x" hide domain={["auto", "auto"]} />
                    <YAxis type="number" dataKey="y" hide domain={["auto", "auto"]} />
                    <ZAxis range={[28, 28]} />
                    <Tooltip
                      cursor={{ strokeDasharray: "3 3", stroke: GOLD_HEX }}
                      content={() => null}
                    />
                    <Scatter
                      name={`Necklace (${DATA.dataset.necklaceCount})`}
                      data={tsnePoints.necklace}
                      fill={SIGLIP_HEX}
                      fillOpacity={0.78}
                      onMouseEnter={(pt) => setHoveredPoint(pt?.payload as TsnePoint)}
                    />
                    <Scatter
                      name={`Ring (${DATA.dataset.ringCount})`}
                      data={tsnePoints.ring}
                      fill={RING_HEX}
                      fillOpacity={0.82}
                      onMouseEnter={(pt) => setHoveredPoint(pt?.payload as TsnePoint)}
                    />
                    <Legend wrapperStyle={{ fontSize: 11.5 }} />
                  </ScatterChart>
                </ResponsiveContainer>

                {/* Hover card pinned cleanly inside corner */}
                <AnimatePresence>
                  {hoveredPoint && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="pointer-events-none absolute top-3 right-3 flex items-center gap-2.5 rounded-xl border border-[#E5C169]/45 bg-[#0C261B]/95 p-2.5 text-[#FAF5EC] shadow-xl max-w-[235px]"
                    >
                      {!thumbFailed[hoveredPoint.id] ? (
                        <img
                          src={`${API_BASE_URL}/${hoveredPoint.id}`}
                          alt={hoveredPoint.name}
                          onError={() => setThumbFailed((prev) => ({ ...prev, [hoveredPoint.id]: true }))}
                          className="w-11 h-11 rounded-md object-cover bg-white shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-md bg-[#103224] border border-[#E5C169]/30 flex items-center justify-center text-[10px] text-[#EAD085] shrink-0 uppercase">
                          {hoveredPoint.cat.slice(0, 4)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold truncate text-[#EAD085]">{hoveredPoint.name}</p>
                        <p className="text-[10px] capitalize text-[#D5E1DA]">
                          Folder: {hoveredPoint.cat}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <p className="text-xs font-body text-[#374740] mt-3 leading-relaxed">
                Notice how CLIP crushes each folder tighter (<strong>std 0.051</strong>) while FashionSigLIP fans necklaces and rings into richer sub-clusters (<strong>std 0.082</strong>). Both hit <strong>0 errors / 486</strong> on simple &amp; ensemble prompts — binary category is saturated here.
              </p>
            </FramedCard>

            <FramedCard className="lg:col-span-5">
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-display font-semibold text-[#0C261B]">
                    Same Folder, Different Picks
                  </h3>
                  <InfoBadge id="overlap" />
                </div>
              </div>
              <p className="text-xs font-body text-[#4D5F57] mb-3">
                All 16 modifier queries hit 100% ring/necklace purity — here are the 12 lowest top-10 overlaps (Jaccard %).
              </p>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={sortedOverlap}
                    layout="vertical"
                    margin={{ top: 4, right: 18, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid stroke={GRID_HEX} horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: "#4D5F57", fontSize: 10 }} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                    <YAxis type="category" dataKey="query" width={128} tick={{ fill: "#0C261B", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(12, 38, 27, 0.05)" }}
                      content={<DarkTooltip formatter={(_, val) => `${val}% shared in top 10`} />}
                    />
                    <Bar dataKey="jaccardPct" name="Overlap" fill={SIGLIP_HEX} radius={[0, 4, 4, 0]} barSize={12}>
                      {sortedOverlap.map((entry, idx) => (
                        <Cell key={idx} fill={entry.jaccardPct <= 11 ? GOLD_HEX : SIGLIP_HEX} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs font-body text-[#374740] mt-3 leading-relaxed">
                <strong>Median overlap is just 21%.</strong> For &ldquo;ring&rdquo; they shared literally <strong>0%</strong> of the top 10 — proving this swap genuinely re-ranked the catalog rather than cosmetically reshuffling it.
              </p>
            </FramedCard>
          </motion.div>

          {/* 1D: Honest CPU Cost Tradeoff */}
          <motion.div {...fadeUp}>
            <FramedCard>
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl sm:text-2xl font-display font-semibold text-[#0C261B]">
                      What did the upgrade cost on CPU &amp; RAM?
                    </h3>
                    <InfoBadge id="rss" />
                  </div>
                  <p className="text-xs font-body text-[#4D5F57] mt-0.5">
                    Measured in isolated offline subprocesses ({DATA.perf.clip.num_threads} PyTorch CPU threads) · FAISS lookup itself = {DATA.perf.faissQueryP50Ms} ms p50
                  </p>
                </div>
                <DirectionBadge good="down" label="▼ Lower is better (cost)" />
              </div>

              <div className="flex items-center gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setCostView("latency")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-body font-semibold border transition-colors ${
                    costView === "latency"
                      ? "bg-[#0C261B] text-[#FAF5EC] border-[#C99D3E]/60"
                      : "bg-[#D5D3C7] text-[#0C261B] border-[#A6A493] hover:border-[#9B6200]"
                  }`}
                >
                  Latency &amp; Build Time
                </button>
                <button
                  type="button"
                  onClick={() => setCostView("memory")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-body font-semibold border transition-colors ${
                    costView === "memory"
                      ? "bg-[#0C261B] text-[#FAF5EC] border-[#C99D3E]/60"
                      : "bg-[#D5D3C7] text-[#0C261B] border-[#A6A493] hover:border-[#9B6200]"
                  }`}
                >
                  Memory, Size &amp; Params
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costData} margin={{ top: 8, right: 10, left: -8, bottom: 4 }}>
                      <CartesianGrid stroke={GRID_HEX} vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: "#2C3A33", fontSize: 11 }} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                      <YAxis tick={{ fill: "#4D5F57", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ fill: "rgba(12, 38, 27, 0.05)" }}
                        content={
                          <DarkTooltip
                            formatter={(_, val, raw) => `${val} ${String(raw.unit || "")}`}
                          />
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="clip" name="CLIP ViT-B/32" fill={CLIP_HEX} radius={[5, 5, 0, 0]} />
                      <Bar dataKey="siglip" name="Marqo-FashionSigLIP" fill={SIGLIP_HEX} radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="lg:col-span-4 rounded-2xl border border-[#A6A493]/70 bg-[#F7F5EE] p-4 space-y-2.5 text-xs font-body">
                  <div className="flex justify-between">
                    <span className="text-[#4D5F57]">Visual Patches</span>
                    <span className="font-semibold tabular-nums">49 (7×7) → 196 (14×14)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#4D5F57]">Vector Dim</span>
                    <span className="font-semibold tabular-nums">512-D → 768-D</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#4D5F57]">Batch Throughput</span>
                    <span className="font-semibold tabular-nums">{DATA.perf.clip.batch_images_per_sec} → {DATA.perf.siglip.batch_images_per_sec} img/s</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#4D5F57]">FAISS Index (486 items)</span>
                    <span className="font-semibold tabular-nums">{DATA.perf.clip.index_mb.toFixed(2)} → {DATA.perf.siglip.index_mb.toFixed(2)} MB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#4D5F57]">FAISS Search p50 / p95</span>
                    <span className="font-semibold tabular-nums text-[#0E6347]">{DATA.perf.faissQueryP50Ms} / {DATA.perf.faissQueryP95Ms} ms</span>
                  </div>
                  <p className="pt-2 border-t border-[#A6A493]/50 text-[#374740] leading-relaxed">
                    Honest tradeoff: CLIP is <strong>3.5× faster</strong> per photo and <strong>4.8× faster</strong> per text query on CPU. Still under 0.25s per upload, so the +20.2 pt robustness win easily pays for itself.
                  </p>
                </div>
              </div>
            </FramedCard>
          </motion.div>
        </section>

        <div className="gold-rule mb-12" />

        {/* ========================= SECTION 2 ========================= */}
        <section className="mb-16">
          <div className="mb-8">
            <div className="inline-flex items-center gap-2.5 mb-2">
              <span className="w-5 h-px bg-[#9B6200]" />
              <span className="text-[11px] font-body font-semibold uppercase tracking-[0.24em] text-[#9B6200]">
                Section 02 · Full Pipeline &amp; Honest Self-Audit
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-display text-[#0C261B]">
              How the surrounding system behaved
            </h2>
            <p className="text-sm sm:text-[15px] font-body text-[#2C3A33] mt-2 max-w-3xl leading-relaxed">
              Separate from the backbone swap: did our reranker stop lying about scores, did MMR cut down look-alikes, did pre-filtering fix empty rows — and what real bugs did auditing my own catalog expose?
            </p>
          </div>

          {/* 4 Pipeline Hygiene Micro-Cards */}
          <motion.div {...fadeUp} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              { lbl: "Deduplication", val: `${DATA.hygiene.raw_images} → ${DATA.hygiene.unique_images}`, sub: `${DATA.hygiene.duplicates_removed} SHA-256 dupes dropped` },
              { lbl: "metadata.json", val: `${(DATA.hygiene.legacy_metadata_kb / 1024).toFixed(2)} → ${(DATA.hygiene.v2_metadata_kb / 1024).toFixed(2)} MB`, sub: "55% smaller than v1 README" },
              { lbl: "RAM Saved", val: `−${(DATA.hygiene.npy_ram_saved_kb / 1024).toFixed(2)} MB`, sub: "Dropped redundant .npy load" },
              { lbl: "Unit Tests", val: "0 → 22 / 22", sub: DATA.hygiene.unit_tests.summary_line.split("·")[0].trim() },
            ].map((c) => (
              <div key={c.lbl} className="rounded-2xl border border-[#A6A493] bg-[#ECEAE0] p-4 shadow-sm">
                <p className="text-[10px] font-body font-bold uppercase tracking-[0.2em] text-[#9B6200]">{c.lbl}</p>
                <p className="text-2xl font-display font-semibold text-[#0C261B] tabular-nums mt-1">{c.val}</p>
                <p className="text-[11px] font-body text-[#4D5F57] mt-0.5">{c.sub}</p>
              </div>
            ))}
          </motion.div>

          {/* 2A & 2B: Score Honesty + MMR Visual Variety */}
          <motion.div {...fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
            <FramedCard className="lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-display font-semibold text-[#0C261B]">
                      Fake score inflation vs. honest scores
                    </h3>
                    <InfoBadge id="calibration" />
                  </div>
                  <p className="text-xs font-body text-[#4D5F57] mt-0.5">
                    18 queries × top 10 ({DATA.scoreSummary.nScores} scores)
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCalMode("compare")}
                    className={`px-3 py-1 rounded-full text-[11px] font-body font-semibold border ${
                      calMode === "compare" ? "bg-[#0C261B] text-[#FAF5EC] border-[#C99D3E]/60" : "bg-[#D5D3C7] text-[#0C261B] border-[#A6A493]"
                    }`}
                  >
                    v1 vs v2
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalMode("rawCos")}
                    className={`px-3 py-1 rounded-full text-[11px] font-body font-semibold border ${
                      calMode === "rawCos" ? "bg-[#0C261B] text-[#FAF5EC] border-[#C99D3E]/60" : "bg-[#D5D3C7] text-[#0C261B] border-[#A6A493]"
                    }`}
                  >
                    Raw SigLIP cos
                  </button>
                </div>
              </div>

              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={DATA.scoreSummary.histogram} margin={{ top: 8, right: 6, left: -18, bottom: 2 }} barGap={-14}>
                    <CartesianGrid stroke={GRID_HEX} vertical={false} />
                    <XAxis dataKey="binLabel" tick={{ fill: "#4D5F57", fontSize: 9 }} interval={3} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                    <YAxis tick={{ fill: "#4D5F57", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(12, 38, 27, 0.05)" }}
                      content={<DarkTooltip formatter={(_, val) => `${val} results`} />}
                    />
                    <Legend wrapperStyle={{ fontSize: 11.5 }} />
                    {calMode === "compare" ? (
                      <>
                        <Bar dataKey="v1Inflated" name="v1 inflated (79–85%)" fill={TERRA_HEX} fillOpacity={0.78} radius={[3, 3, 0, 0]} />
                        <Bar dataKey="v2Honest" name="v2 honest (6–33%)" fill={SIGLIP_HEX} fillOpacity={0.85} radius={[3, 3, 0, 0]} />
                        <ReferenceLine x="35–40%" stroke={GOLD_HEX} strokeDasharray="3 3" label={{ value: "Strong ≥35%", fill: GOLD_HEX, fontSize: 9.5, position: "insideTopRight" }} />
                      </>
                    ) : (
                      <Bar dataKey="v2RawCos" name="Raw SigLIP text-image cosine" fill={GOLD_HEX} radius={[3, 3, 0, 0]} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs font-body text-[#374740] mt-3 leading-relaxed">
                <strong>2nd bug caught:</strong> v1 crammed everything into 79–85% (std 1.4%). v2 spread it <strong>5.2× wider</strong> (6–33%, std 7.1%) — <em>but</em> pure text SigLIP scores top out at <strong>32.6%</strong>, so our <code>Strong Match ≥ 35%</code> label never fires on text-only searches. Easy v2.1 fix!
              </p>
            </FramedCard>

            <FramedCard className="lg:col-span-5">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-display font-semibold text-[#0C261B]">
                      MMR Visual Variety
                    </h3>
                    <InfoBadge id="mmr" />
                  </div>
                  <p className="text-xs font-body text-[#4D5F57] mt-0.5">
                    1 − ILS · 18/18 queries improved (+8.9 pts, CI [+7.2, +10.7])
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(["summary", "queries"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMmrView(m)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-body font-semibold border capitalize ${
                        mmrView === m ? "bg-[#0C261B] text-[#FAF5EC] border-[#C99D3E]/60" : "bg-[#D5D3C7] text-[#0C261B] border-[#A6A493]"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mmrChartData} margin={{ top: 10, right: 6, left: -18, bottom: mmrView === "queries" ? 36 : 4 }}>
                    <CartesianGrid stroke={GRID_HEX} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#2C3A33", fontSize: mmrView === "queries" ? 9 : 11 }}
                      angle={mmrView === "queries" ? -35 : 0}
                      textAnchor={mmrView === "queries" ? "end" : "middle"}
                      interval={mmrView === "queries" ? 1 : 0}
                      axisLine={{ stroke: "#A6A493" }}
                      tickLine={false}
                    />
                    <YAxis unit="%" domain={[0, 50]} tick={{ fill: "#4D5F57", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(12, 38, 27, 0.05)" }}
                      content={<DarkTooltip formatter={(_, val) => `${val}% visual variety`} />}
                    />
                    <Legend wrapperStyle={{ fontSize: 11.5 }} />
                    <Bar dataKey="noMmr" name="Without MMR" fill={CLIP_HEX} radius={[5, 5, 0, 0]} />
                    <Bar dataKey="withMmr" name="With MMR (λ=0.80)" fill={SIGLIP_HEX} radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs font-body text-[#374740] mt-3 leading-relaxed">
                Every single one of the 18 queries became less repetitive when MMR was switched on — zero cherry-picking required.
              </p>
            </FramedCard>
          </motion.div>

          {/* 2C & 2D: Pre-Filter Fill + Interactive Over-Tagging Audit */}
          <motion.div {...fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <FramedCard className="lg:col-span-6">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-display font-semibold text-[#0C261B]">
                      Narrow Filter Fill Rate
                    </h3>
                    <InfoBadge id="prefilter" />
                  </div>
                  <p className="text-xs font-body text-[#4D5F57] mt-0.5">
                    Avg fill: v1 post-10 = {DATA.prefilter.avg_v1_post10_fill_pct}% · v1 post-30 = {DATA.prefilter.avg_v1_post30_fill_pct}% · v2 pre = {DATA.prefilter.avg_v2_prefilter_fill_pct}%
                  </p>
                </div>
                <DirectionBadge good="up" label="▲ 100% fill" />
              </div>

              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={prefilterChartData} layout="vertical" margin={{ top: 4, right: 16, left: 6, bottom: 4 }} barGap={2}>
                    <CartesianGrid stroke={GRID_HEX} horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: "#4D5F57", fontSize: 10 }} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                    <YAxis type="category" dataKey="name" width={140} tick={{ fill: "#0C261B", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(12, 38, 27, 0.05)" }}
                      content={
                        <DarkTooltip
                          formatter={(_, val, raw) => `${val}% (${String(raw.rawCounts)})`}
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="post10" name="v1 post-filter (10)" fill={CLIP_HEX} radius={[0, 3, 3, 0]} barSize={7} />
                    <Bar dataKey="pre" name="v2 pre-filter" fill={SIGLIP_HEX} radius={[0, 3, 3, 0]} barSize={7} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs font-body text-[#374740] mt-3 leading-relaxed">
                On narrow combos like <strong>Necklace · Bridal</strong>, v1 dropped 8 of 10 valid pieces (2/10 filled). Pre-filtering returns every eligible match cleanly.
              </p>
            </FramedCard>

            {/* Interactive Over-Tagging Audit + Real Item Inspector */}
            <FramedCard className="lg:col-span-6 border-[#A83E30]/40">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-display font-semibold text-[#A83E30]">
                      Audit Bug: metadata.json Over-Tagging
                    </h3>
                    <InfoBadge id="overtag" />
                  </div>
                  <p className="text-xs font-body text-[#4D5F57] mt-0.5">
                    Mean {DATA.overtagging.mean} tags/item (min {DATA.overtagging.min}, max {DATA.overtagging.max}) · caused by <code>KEYWORD_MIN_CONFIDENCE=0.25</code>
                  </p>
                </div>
                <DirectionBadge good="down" label="Live bug to fix in v2.1" />
              </div>

              {/* Contradiction bars */}
              <div className="space-y-2.5 mb-4">
                {DATA.overtagging.contradictions.map((c) => (
                  <div key={c.label}>
                    <div className="flex justify-between text-xs font-body mb-0.5">
                      <span className="font-medium text-[#0C261B]">{c.label}</span>
                      <span className="font-bold tabular-nums text-[#A83E30]">
                        {c.pct}% ({c.count}/{DATA.overtagging.totalItems})
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#DEDBD0] overflow-hidden">
                      <div className="h-full rounded-full bg-[#A83E30]" style={{ width: `${c.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Keyword count histogram */}
              <div className="h-[92px] w-full mb-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={DATA.overtagging.histogram} margin={{ top: 2, right: 2, left: -28, bottom: 0 }}>
                    <XAxis dataKey="count" tick={{ fill: "#4D5F57", fontSize: 9 }} axisLine={{ stroke: "#A6A493" }} tickLine={false} />
                    <YAxis tick={{ fill: "#4D5F57", fontSize: 9 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<DarkTooltip formatter={(_, val) => `${val} catalog items`} />} />
                    <Bar dataKey="items" name="Items" fill={GOLD_HEX} radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Clickable real contradictory items */}
              <div className="rounded-xl border border-[#A83E30]/30 bg-[#FAF2F0] p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10.5px] font-body font-bold uppercase tracking-wider text-[#A83E30] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Real example from disk
                  </span>
                  <div className="flex gap-1">
                    {DATA.overtagging.examples.map((ex, idx) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setSelectedExample(idx)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-body font-semibold border transition-colors ${
                          selectedExample === idx
                            ? "bg-[#A83E30] text-[#FAF5EC] border-[#A83E30]"
                            : "bg-white/70 text-[#6E2319] border-[#E0B2AB] hover:border-[#A83E30]"
                        }`}
                      >
                        #{idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
                {activeExample && (
                  <div className="flex gap-3 items-start">
                    <img
                      src={activeExample.thumb}
                      alt={activeExample.name}
                      className="w-16 h-16 rounded-lg object-cover border border-[#E0B2AB] bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-body font-semibold text-[#0C261B] truncate">
                        {activeExample.name} · <span className="text-[#A83E30]">{activeExample.keywordCount} tags!</span>
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {activeExample.keywords.slice(0, 14).map((kw) => {
                          const conflict = kw === "plain_metal" || STONE_WORDS.has(kw);
                          return (
                            <span
                              key={kw}
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-body font-medium ${
                                conflict
                                  ? "bg-[#A83E30] text-[#FAF5EC]"
                                  : "bg-white/80 text-[#374740] border border-[#D6D2C4]"
                              }`}
                            >
                              {kw}
                            </span>
                          );
                        })}
                        {activeExample.keywords.length > 14 && (
                          <span className="px-1.5 py-0.5 text-[9.5px] font-body font-semibold text-[#A83E30]">
                            +{activeExample.keywords.length - 14} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </FramedCard>
          </motion.div>
        </section>

        <div className="gold-rule mb-12" />

        {/* ========================= SELF-CHECKS & HUMAN STORY ========================= */}
        <motion.section {...fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-14">
          <FramedCard className="lg:col-span-5">
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-4 h-4 text-[#9B6200]" />
              <h3 className="text-xl font-display font-semibold text-[#0C261B]">
                Sanity Checks &amp; Limits
              </h3>
            </div>
            <ul className="space-y-2.5 text-xs font-body">
              {[
                { ok: true, k: "Clean → clean R@1", v: "100.0% / 100.0%" },
                { ok: true, k: "Batch vs prod encode_image()", v: "min cos 1.000000" },
                { ok: true, k: "Stored FAISS index parity", v: "min cos 1.000000" },
                { ok: true, k: "Backend unit tests (live)", v: "22 / 22 in 0.027s" },
                { ok: true, k: "Random guess floors", v: "0.21% R@1 · 61.1% maj." },
                { ok: false, k: "Metal / stone / motif labels", v: "Not labeled offline" },
                { ok: false, k: "Live Gemini gateway latency", v: "Not re-called offline" },
              ].map((row) => (
                <li
                  key={row.k}
                  className="flex items-center justify-between gap-2 pb-2 border-b border-[#A6A493]/40 last:border-0 last:pb-0"
                >
                  <span className="flex items-center gap-1.5 text-[#2C3A33]">
                    {row.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0E6347] shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#9B6200] shrink-0" />
                    )}
                    {row.k}
                  </span>
                  <span className="font-semibold tabular-nums text-[#0C261B] text-right">{row.v}</span>
                </li>
              ))}
            </ul>
          </FramedCard>

          <FramedCard className="lg:col-span-7">
            <h3 className="text-xl sm:text-2xl font-display font-semibold text-[#0C261B] mb-1">
              How I built &amp; compared this (plain English)
            </h3>
            <p className="text-xs font-body text-[#4D5F57] mb-4">
              Click any question below to read the thinking behind the tests.
            </p>
            <div className="space-y-2">
              {STORY_ITEMS.map((item, idx) => {
                const open = openStory === idx;
                return (
                  <div key={item.q} className="rounded-xl border border-[#A6A493]/70 bg-[#F7F5EE] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenStory(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-[13px] font-body font-semibold text-[#0C261B] hover:bg-[#ECEAE0] transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`w-4 h-4 text-[#9B6200] shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                          className="overflow-hidden"
                        >
                          <p className="px-4 pb-3.5 text-xs font-body text-[#374740] leading-relaxed">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </FramedCard>
        </motion.section>

        {/* Bottom CTA */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-body font-semibold uppercase tracking-[0.14em] bg-[#0C261B] text-[#FAF5EC] border border-[#C99D3E]/55 hover:bg-[#103224] transition-colors shadow-[0_8px_22px_rgba(12,38,27,0.2)]"
          >
            Try the Live Concierge
            <ArrowRight className="w-4 h-4 text-[#E5C169]" />
          </Link>
          <Link
            to="/collection"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-body font-semibold uppercase tracking-[0.14em] bg-[#D5D3C7] text-[#0C261B] border border-[#A6A493] hover:border-[#9B6200] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse Catalog
          </Link>
        </div>
      </main>
    </div>
  );
};

export default BenchmarksPage;
