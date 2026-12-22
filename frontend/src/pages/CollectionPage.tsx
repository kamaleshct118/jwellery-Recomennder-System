import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertCircle, RefreshCw, Sparkles, Gem, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import ResultsGallery from "@/components/ResultsGallery";
import FilterBar from "@/components/FilterBar";
import ProductModal from "@/components/ProductModal";
import { JewelleryItem } from "@/data/mockJewellery";
import {
  ApiError,
  FALLBACK_FILTERS,
  FiltersResponse,
  SearchFilters,
  getCollection,
  getFilters,
} from "@/services/api";

const DEFAULT_FILTERS: SearchFilters = {
  category: "All",
  metal: "All",
  stone: "All",
  occasion: "All",
  limit: 24,
};

const CollectionPage = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<JewelleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [filterOptions, setFilterOptions] = useState<FiltersResponse>(FALLBACK_FILTERS);
  const [selectedItem, setSelectedItem] = useState<JewelleryItem | null>(null);

  useEffect(() => {
    let mounted = true;
    getFilters()
      .then((res) => {
        if (mounted) setFilterOptions(res);
      })
      .catch(() => {
        // Keep FALLBACK_FILTERS quietly
      });
    return () => {
      mounted = false;
    };
  }, []);

  const fetchCollection = useCallback(async (activeFilters: SearchFilters) => {
    setLoading(true);
    setError(null);
    try {
      const response = await getCollection(activeFilters);
      setItems(response.items || []);
    } catch (err) {
      setItems([]);
      setError(
        err instanceof ApiError
          ? err.userMessage
          : "Unable to load the collection right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCollection(filters);
  }, [filters, fetchCollection]);

  const handleReset = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS, limit: filters.limit ?? 24 });
  }, [filters.limit]);

  const handleViewSimilar = useCallback(
    (item: JewelleryItem) => {
      setSelectedItem(null);
      const q = `Find me more pieces like the ${item.name}`;
      const categoryParam =
        item.category && item.category !== "All"
          ? `&category=${encodeURIComponent(item.category)}`
          : "";
      navigate(`/discover?q=${encodeURIComponent(q)}${categoryParam}`);
    },
    [navigate]
  );

  return (
    <div className="relative min-h-screen bg-[#DED7C7] text-[#153d39] overflow-x-hidden">
      {/* Ambient layered royal emerald & champagne gold silk glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-28 right-[-6%] w-[34rem] h-[34rem] rounded-full bg-[#153d39]/[0.08] blur-[125px]" />
        <div className="absolute top-[22%] -left-28 w-[32rem] h-[32rem] rounded-full bg-[#c99d3e]/[0.14] blur-[125px]" />
        <div className="absolute bottom-[-8%] right-[18%] w-[30rem] h-[30rem] rounded-full bg-[#c99d3e]/[0.11] blur-[120px]" />
      </div>

      <Navbar />

      <main className="relative z-10 pt-28 px-6 max-w-7xl mx-auto pb-20">
        {/* Editorial Header */}
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#153d39] border border-[#c99d3e]/45 shadow-[0_6px_18px_rgba(21,61,57,0.16)] mb-4">
                <Gem className="w-3 h-3 text-[#e8c568]" />
                <span className="text-[10px] font-body font-semibold tracking-[0.26em] uppercase text-[#faf5ec]">
                  Curated Catalog
                </span>
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-medium text-[#153d39] leading-[1.06] mb-3">
                Our Best{" "}
                <span className="gold-text italic font-medium">Collections</span>
              </h1>
              <p className="text-[#56615d] font-body text-sm md:text-[15px] max-w-2xl leading-relaxed">
                Browse pieces directly from our indexed fine jewellery catalog and refine by category, metal, gemstone, or occasion.
              </p>
            </div>

            {/* Woven Royal Emerald Concierge Accent Card */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ duration: 0.25 }}
              className="shrink-0 rounded-2xl border border-[#c99d3e]/40 bg-gradient-to-br from-[#184440] via-[#153d39] to-[#102e2b] p-1 shadow-[0_14px_34px_rgba(21,61,57,0.18)] lg:max-w-xs w-full"
            >
              <div className="rounded-xl border border-[#e8c568]/22 px-4 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-body uppercase tracking-[0.22em] text-[#e8c568] mb-0.5">
                    Personal Styling
                  </p>
                  <p className="font-display text-xl text-[#faf5ec] leading-tight">
                    Need help choosing?
                  </p>
                  <p className="text-[11px] font-body text-[#d7e2df]/85 mt-0.5">
                    {loading
                      ? "Loading indexed catalog..."
                      : `${items.length} curated pieces displayed`}
                  </p>
                </div>
                <Link
                  to="/discover"
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl skeuo-gold-btn text-[11px] font-body font-semibold uppercase tracking-[0.14em]"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </motion.div>
          </div>

          {/* Double-rule royal emerald editorial divider */}
          <div className="mt-7 flex items-center gap-3">
            <div className="flex-1 space-y-1">
              <div className="h-px bg-gradient-to-r from-[#1B4742]/55 via-[#1B4742]/30 to-transparent" />
              <div className="h-px bg-gradient-to-r from-[#1B4742]/30 via-[#1B4742]/15 to-transparent" />
            </div>
            <span className="w-2 h-2 rotate-45 bg-[#1B4742] border border-[#C99D3E]/50 shrink-0" />
            <div className="flex-1 space-y-1">
              <div className="h-px bg-gradient-to-l from-[#1B4742]/55 via-[#1B4742]/30 to-transparent" />
              <div className="h-px bg-gradient-to-l from-[#1B4742]/30 via-[#1B4742]/15 to-transparent" />
            </div>
          </div>
        </motion.header>

        {/* Filter Bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8"
        >
          <FilterBar
            filters={filters}
            options={filterOptions}
            onChange={setFilters}
            onReset={handleReset}
            limitOptions={[12, 24, 36, 48, 60]}
            totalShowing={loading ? undefined : items.length}
            disabled={loading}
          />
        </motion.div>

        {/* Error & Retry State */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 rounded-2xl border border-[#c9847c]/55 bg-[#fcf3f2]/95 p-1.5 backdrop-blur-xl shadow-[0_12px_32px_rgba(122,35,32,0.08)]"
          >
            <div className="rounded-xl border border-[#c9847c]/25 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#982a26]/10 border border-[#c9847c]/40 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-[#8d2420]" />
                </div>
                <div>
                  <p className="text-sm font-body font-semibold text-[#641c1a]">
                    Failed to load catalog
                  </p>
                  <p className="text-xs font-body text-[#7e3b38] mt-0.5 leading-relaxed">
                    {error}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fetchCollection(filters)}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#153d39]/25 bg-[#153d39] hover:bg-[#1b4e49] text-xs font-body font-semibold uppercase tracking-[0.14em] text-[#faf5ec] transition-colors shrink-0 disabled:opacity-45 shadow-sm"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#e8c568] ${loading ? "animate-spin" : ""}`} />
                Retry
              </button>
            </div>
          </motion.div>
        )}

        {/* Catalog Results Grid */}
        {!error && (
          <ResultsGallery
            results={items}
            isSearching={loading}
            hasSearched={true}
            onItemClick={setSelectedItem}
            showHeader={false}
          />
        )}
      </main>

      <ProductModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onViewSimilar={handleViewSimilar}
      />
    </div>
  );
};

export default CollectionPage;
