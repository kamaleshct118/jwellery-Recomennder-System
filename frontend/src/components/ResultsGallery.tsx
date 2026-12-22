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
    className="rounded-2xl overflow-hidden bg-[#fffdf9]/90 border border-[#d6c7ac] shadow-[0_8px_24px_rgba(21,61,57,0.05)]"
  >
    <div className="aspect-square shimmer" />
    <div className="p-4 bg-[#faf6ef]/90 border-t border-[#e5d9c3] space-y-2.5">
      <div className="h-2.5 w-16 shimmer rounded-full" />
      <div className="h-5 w-4/5 shimmer rounded-md" />
      <div className="pt-2 border-t border-[#ece2d0] flex items-center justify-between gap-2">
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
    <section className={showHeader ? "py-16 px-6" : "py-2"}>
      <div className={showHeader ? "max-w-7xl mx-auto" : "w-full"}>
        {showHeader && (
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="inline-flex items-center gap-3 mb-3">
              <span className="h-px w-8 bg-[#c99d3e]/65" />
              <p className="text-[11px] font-semibold tracking-[0.28em] uppercase text-[#a87a24] font-body">
                {isSearching ? "Curating Pieces..." : `${results.length} Pieces Found`}
              </p>
              <span className="h-px w-8 bg-[#c99d3e]/65" />
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#153d39]">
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
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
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
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {results.map((item, i) => {
                const badgeLabel = getMatchBadgeLabel(item);
                return (
                  <motion.button
                    type="button"
                    key={item.id}
                    initial={{ opacity: 0, y: 18, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{
                      delay: Math.min(i * 0.03, 0.24),
                      duration: 0.38,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group relative flex flex-col text-left w-full rounded-2xl overflow-hidden bg-gradient-to-b from-[#fffdf9]/95 to-[#f6efe3]/90 backdrop-blur-xl border border-[#d6c7ac] hover:border-[#b38728]/80 shadow-[0_10px_28px_rgba(21,61,57,0.06),inset_0_1px_0_rgba(255,255,255,0.95)] hover:shadow-[0_22px_44px_rgba(21,61,57,0.13),0_0_22px_rgba(201,157,62,0.16)] transition-[border-color,box-shadow] duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c99d3e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4ede1]"
                    onClick={() => onItemClick(item)}
                  >
                    {/* Subtle antique-gold hairline sheen on hover */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#c99d3e]/75 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"
                    />

                    {/* Zero-crop seamless pedestal photo stage */}
                    <div className="relative aspect-square w-full overflow-hidden jewel-pedestal p-5 flex items-center justify-center">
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
                        className="w-full h-full object-contain jewel-photo transition-transform duration-500 ease-out group-hover:scale-105"
                      />

                      {badgeLabel && (
                        <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#153d39]/90 border border-[#c99d3e]/50 backdrop-blur-md shadow-[0_6px_16px_rgba(21,61,57,0.22)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#e8c568]" />
                          <span className="text-[10px] font-body font-medium text-[#faf5ec] tracking-wide">
                            {badgeLabel}
                          </span>
                        </div>
                      )}

                      {/* Delicate view cue pill on hover */}
                      <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#faf6ef]/95 border border-[#d6c7ac] text-[#153d39] shadow-sm opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                        <Eye className="w-3 h-3 text-[#a87a24]" />
                        <span className="text-[10px] font-body font-medium uppercase tracking-[0.14em]">
                          Inspect
                        </span>
                      </div>
                    </div>

                    {/* Frosted pearl-cream editorial footer */}
                    <div className="flex-1 w-full p-4 bg-gradient-to-b from-[#fffdf9]/95 to-[#f5ede0]/92 backdrop-blur-xl border-t border-[#e2d5be] flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-px bg-[#c99d3e]/70 shrink-0" />
                        <p className="text-[10px] text-[#a87a24] font-body font-semibold tracking-[0.22em] uppercase truncate">
                          {formatCategoryLabel(item.category)}
                        </p>
                      </div>
                      <p className="text-[#153d39] font-display font-medium text-[19px] leading-snug line-clamp-1 group-hover:text-[#1c524c] transition-colors mt-0.5">
                        {item.name}
                      </p>
                      <div className="flex items-center justify-between gap-2 mt-auto pt-2.5 border-t border-[#e6dac4]">
                        <span className="text-[#966817] font-body font-semibold text-sm tabular-nums">
                          {item.price}
                        </span>
                        <span className="text-[11px] text-[#5c6662] font-body truncate">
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
              className="rounded-3xl border border-[#d6c7ac] bg-[#faf6ef]/85 p-2 shadow-[0_14px_38px_rgba(21,61,57,0.06)] backdrop-blur-xl"
            >
              <div className="rounded-2xl border border-[#c99d3e]/25 bg-gradient-to-b from-[#fffdf9]/90 to-[#f4ece0]/80 text-center py-20 px-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#184440] to-[#123330] border border-[#c99d3e]/45 shadow-[0_10px_24px_rgba(21,61,57,0.18)] flex items-center justify-center mx-auto mb-5">
                  <Search className="w-5 h-5 text-[#e8c568]" />
                </div>
                <p className="font-display text-3xl text-[#153d39] mb-2">
                  No pieces found
                </p>
                <p className="text-[#5c6662] font-body text-sm max-w-md mx-auto">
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
