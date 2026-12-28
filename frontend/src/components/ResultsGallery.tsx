import { JewelleryItem } from "@/data/mockJewellery";
import { formatCategoryLabel, getMatchBadgeLabel } from "@/services/api";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Eye } from "lucide-react";

interface ResultsGalleryProps {
  results: JewelleryItem[];
  isSearching: boolean;
  hasSearched: boolean;
  onItemClick: (item: JewelleryItem) => void;
  showHeader?: boolean;
}

const SkeletonCard = ({ index }: { index: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: Math.min(index * 0.04, 0.28), duration: 0.35 }}
    className="rounded-2xl overflow-hidden bg-[#D5D3C7] border border-[#A6A493] shadow-[0_8px_24px_rgba(12,38,27,0.06)]"
  >
    <div className="aspect-square shimmer" />
    <div className="p-4 bg-[#D5D3C7] border-t border-[#A6A493]/70 space-y-2.5">
      <div className="h-2.5 w-16 shimmer rounded-full" />
      <div className="h-5 w-4/5 shimmer rounded-md" />
      <div className="pt-2 border-t border-[#A6A493]/55 flex items-center justify-between gap-2">
        <div className="h-3.5 w-20 shimmer rounded-full" />
        <div className="h-3 w-16 shimmer rounded-full" />
      </div>
    </div>
  </motion.div>
);

const ResultsGallery = ({
  results,
  isSearching,
  hasSearched,
  onItemClick,
  showHeader = true,
}: ResultsGalleryProps) => {
  if (!hasSearched) return null;

  return (
    <section className={showHeader ? "py-14 sm:py-16 px-4 sm:px-6" : "py-2"}>
      <div className={showHeader ? "max-w-7xl mx-auto" : "w-full"}>
        {showHeader && (
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="inline-flex items-center gap-3 mb-3">
              <span className="h-px w-8 bg-[#9B6200]/65" />
              <p className="text-[11px] font-semibold tracking-[0.28em] uppercase text-[#9B6200] font-body">
                {isSearching ? "Curating Pieces..." : `${results.length} Pieces Found`}
              </p>
              <span className="h-px w-8 bg-[#9B6200]/65" />
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#0C261B]">
              Search <span className="gold-text italic font-medium">Results</span>
            </h2>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {isSearching && (
            <motion.div
              key="loading-grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} index={i} />
              ))}
            </motion.div>
          )}

          {!isSearching && results.length > 0 && (
            <motion.div
              key="results-grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6"
            >
              {results.map((item, i) => {
                const badgeLabel = getMatchBadgeLabel(item);
                return (
                  <motion.button
                    type="button"
                    key={item.id}
                    initial={{ opacity: 0, y: 14, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{
                      delay: Math.min(i * 0.03, 0.2),
                      duration: 0.28,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    className="group relative flex flex-col text-left w-full rounded-2xl overflow-hidden bg-[#D5D3C7] border border-[#A6A493] hover:border-[#9B6200] shadow-[0_10px_28px_rgba(12,38,27,0.08)] hover:shadow-[0_22px_44px_rgba(12,38,27,0.16),0_0_20px_rgba(155,98,0,0.14)] transition-[border-color,box-shadow] duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200] focus-visible:ring-offset-2 focus-visible:ring-offset-[#CBC9BC]"
                    onClick={() => onItemClick(item)}
                  >
                    {/* Subtle royal-amber hairline sheen on hover */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#0C261B] via-[#9B6200] to-[#0C261B] opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10"
                    />

                    {/* Zero-crop seamless pedestal photo stage */}
                    <div className="relative aspect-square w-full overflow-hidden jewel-pedestal p-4 flex items-center justify-center">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.src.endsWith("/placeholder.svg")) {
                            target.src = "/placeholder.svg";
                          }
                        }}
                        style={{ transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
                        className="w-full h-full object-contain jewel-photo transition-transform duration-300 ease-out group-hover:scale-105"
                      />

                      {badgeLabel && (
                        <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0C261B]/95 border border-[#C99D3E]/55 shadow-[0_6px_16px_rgba(12,38,27,0.24)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#E8C568]" />
                          <span className="text-[10px] font-body font-medium text-[#FAF5EC] tracking-wide">
                            {badgeLabel}
                          </span>
                        </div>
                      )}

                      {/* Delicate view cue pill on hover */}
                      <div
                        style={{ transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
                        className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D5D3C7]/95 border border-[#A6A493] text-[#0C261B] shadow-sm opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-[opacity,transform] duration-200 ease-out"
                      >
                        <Eye className="w-3 h-3 text-[#9B6200]" />
                        <span className="text-[10px] font-body font-medium uppercase tracking-[0.14em]">
                          Inspect
                        </span>
                      </div>
                    </div>

                    {/* Soft Oatmeal Sage editorial footer */}
                    <div className="flex-1 w-full p-4 bg-[#D5D3C7] border-t border-[#A6A493]/75 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-px bg-[#9B6200]/75 shrink-0" />
                        <p className="text-[10px] text-[#9B6200] font-body font-semibold tracking-[0.22em] uppercase truncate">
                          {formatCategoryLabel(item.category)}
                        </p>
                      </div>
                      <p className="text-[#0C261B] font-display font-medium text-[19px] leading-snug line-clamp-1 group-hover:text-[#9B6200] transition-colors mt-0.5">
                        {item.name}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-auto pt-2.5 border-t border-[#A6A493]/55">
                        <span className="text-[#9B6200] font-body font-semibold text-sm tabular-nums">
                          {item.price}
                        </span>
                        <span className="text-[11px] text-[#3B4842] font-body truncate">
                          {item.material}
                        </span>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </motion.div>
          )}

          {!isSearching && results.length === 0 && (
            <motion.div
              key="empty-state"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="rounded-3xl border border-[#A6A493] bg-[#C0BEB0] p-2 shadow-[0_14px_38px_rgba(12,38,27,0.08)]"
            >
              <div className="rounded-2xl border border-[#A6A493]/70 bg-[#D5D3C7] text-center py-20 px-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#103224] to-[#081A12] border border-[#C99D3E]/55 shadow-[0_10px_24px_rgba(12,38,27,0.22)] flex items-center justify-center mx-auto mb-5">
                  <Search className="w-5 h-5 text-[#E8C568]" />
                </div>
                <p className="font-display text-3xl text-[#0C261B] mb-2">
                  No pieces found
                </p>
                <p className="text-[#3B4842] font-body text-sm max-w-md mx-auto">
                  Try adjusting your filters or exploring with broader keywords to uncover matching designs.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};

export default ResultsGallery;
