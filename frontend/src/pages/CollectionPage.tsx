import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertCircle, RefreshCw, ArrowRight } from "lucide-react";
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
    <div className="relative min-h-screen bg-[#CBC9BC] text-[#0C261B] overflow-x-hidden">
      {/* Ambient layered malachite & royal amber glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-28 right-[-6%] w-[34rem] h-[34rem] rounded-full bg-[#0C261B]/[0.07] blur-[125px]" />
        <div className="absolute top-[22%] -left-28 w-[32rem] h-[32rem] rounded-full bg-[#9B6200]/[0.09] blur-[125px]" />
        <div className="absolute bottom-[-8%] right-[18%] w-[30rem] h-[30rem] rounded-full bg-[#9B6200]/[0.08] blur-[120px]" />
      </div>

      <Navbar />

      <main className="relative z-10 pt-24 sm:pt-28 px-5 sm:px-8 lg:px-12 max-w-7xl mx-auto pb-20">
        {/* Editorial Header */}
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          className="mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-[11px] font-body font-semibold tracking-[0.28em] uppercase text-[#9B6200] mb-3">
                Curated Catalog
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-medium text-[#0C261B] leading-[1.06] mb-3">
                Our Best{" "}
                <span className="gold-text italic font-medium">Collections</span>
              </h1>
              <p className="text-[#34423B] font-body text-sm md:text-[15px] max-w-2xl leading-relaxed">
                Browse pieces directly from our indexed fine jewellery catalog and refine by category, metal, gemstone, or occasion.
              </p>
            </div>

            {/* Deep Malachite Concierge Accent Card */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="shrink-0 rounded-2xl border border-[#C99D3E]/45 bg-gradient-to-br from-[#103224] via-[#0C261B] to-[#081A12] p-1 shadow-[0_14px_34px_rgba(8,26,18,0.24)] lg:max-w-sm w-full"
            >
              <div className="rounded-xl border border-[#E8C568]/25 px-4 sm:px-5 py-3.5 sm:py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 sm:gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-body uppercase tracking-[0.22em] text-[#E8C568] mb-0.5">
                    Personal Styling
                  </p>
                  <p className="font-display text-xl text-[#FAF5EC] leading-tight">
                    Need help choosing?
                  </p>
                  <p className="text-[11px] font-body text-[#D7E2DC]/85 mt-0.5">
                    {loading
                      ? "Loading indexed catalog..."
                      : `${items.length} curated pieces displayed`}
                  </p>
                </div>
                <Link
                  to="/discover"
                  className="shrink-0 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-full skeuo-gold-btn text-[11px] font-body font-semibold uppercase tracking-[0.14em] whitespace-nowrap"
                >
                  <span>Ask AI</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          </div>

          {/* Idea A: Solid hairline + centered royal amber signet diamond */}
          <div className="mt-7 gold-rule" />
        </motion.header>

        {/* Filter Bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.06, ease: [0.23, 1, 0.32, 1] }}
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
            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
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
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl border border-[#0C261B] bg-[#0C261B] hover:bg-[#103224] text-xs font-body font-semibold uppercase tracking-[0.14em] text-[#FAF5EC] transition-[background-color,transform] duration-200 ease-out active:scale-[0.97] shrink-0 disabled:opacity-45 shadow-sm"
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
