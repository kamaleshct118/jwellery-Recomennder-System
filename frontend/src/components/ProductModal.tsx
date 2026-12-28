import { useEffect } from "react";
import { JewelleryItem } from "@/data/mockJewellery";
import { getMatchBadgeLabel, formatCategoryLabel } from "@/services/api";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, ChevronLeft, ChevronRight } from "lucide-react";

interface ProductModalProps {
  item: JewelleryItem | null;
  onClose: () => void;
  onViewSimilar: (item: JewelleryItem) => void;
  onNavigate?: (direction: "prev" | "next") => void;
}

const HIDDEN_METADATA_KEYS = new Set([
  "jewellery_type",
  "metal_finish",
  "stone_presence",
  "occasion",
  "source",
  "embedding_model",
]);

const formatMetadataValue = (raw: string): string =>
  raw.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());

const ProductModal = ({ item, onClose, onViewSimilar, onNavigate }: ProductModalProps) => {
  const badgeLabel = item ? getMatchBadgeLabel(item) : null;

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && onNavigate) {
        onNavigate("prev");
      } else if (e.key === "ArrowRight" && onNavigate) {
        onNavigate("next");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [item, onClose, onNavigate]);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 lg:px-16"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
        >
          {/* Malachite tinted frosted backdrop */}
          <motion.div
            className="absolute inset-0 bg-[#081A12]/60 backdrop-blur-md"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          />

          {/* Outer positioning wrapper so desktop arrows never cover modal image or text */}
          <motion.div
            className="relative z-10 w-full max-w-4xl"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.16, ease: "easeOut" } }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          >
            {onNavigate && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate("prev")}
                  aria-label="Previous piece"
                  className="hidden lg:flex absolute -left-12 xl:-left-14 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#D5D3C7]/95 backdrop-blur items-center justify-center hover:bg-[#0C261B] hover:text-[#E5C169] hover:border-[#C99D3E]/60 active:scale-[0.94] transition-[background-color,color,border-color,transform] duration-150 text-[#0C261B] border border-[#A6A493] shadow-lg"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("next")}
                  aria-label="Next piece"
                  className="hidden lg:flex absolute -right-12 xl:-right-14 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#D5D3C7]/95 backdrop-blur items-center justify-center hover:bg-[#0C261B] hover:text-[#E5C169] hover:border-[#C99D3E]/60 active:scale-[0.94] transition-[background-color,color,border-color,transform] duration-150 text-[#0C261B] border border-[#A6A493] shadow-lg"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Modal */}
            <div
              role="dialog"
              aria-modal="true"
              aria-label={item.name}
              className="relative w-full max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border border-[#A6A493] bg-[#CBC9BC] shadow-[0_30px_80px_rgba(8,26,18,0.36),0_0_0_1px_rgba(155,98,0,0.22)] scrollbar-luxury"
            >
              <button
                type="button"
                onClick={onClose}
                aria-label="Close product details"
                className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 w-10 h-10 rounded-full bg-[#D5D3C7]/95 backdrop-blur flex items-center justify-center hover:bg-[#0C261B] hover:text-[#E5C169] hover:border-[#C99D3E]/60 active:scale-[0.94] transition-[background-color,color,border-color,transform] duration-150 text-[#0C261B] border border-[#A6A493] shadow-md"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-2">
                {/* Image Section — crisp mat frame near native 262x262 to prevent upscaling blur */}
                <div className="relative min-h-[280px] sm:min-h-[320px] md:min-h-[440px] jewel-pedestal flex items-center justify-center p-6 sm:p-8 md:p-10 border-b md:border-b-0 md:border-r border-[#A6A493]">
                  <div className="w-full max-w-[290px] aspect-square rounded-2xl border border-[#A6A493]/70 bg-[#FAF8F3]/75 flex items-center justify-center p-3 shadow-[0_8px_24px_rgba(12,38,27,0.06)]">
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.src.endsWith("/placeholder.svg")) {
                          target.src = "/placeholder.svg";
                        }
                      }}
                      className="w-full h-full object-contain jewel-photo"
                    />
                  </div>
                  {badgeLabel && (
                    <div className="absolute bottom-4 left-4 sm:bottom-5 sm:left-5 bg-[#0C261B] border border-[#C99D3E]/60 px-3.5 py-1.5 rounded-full flex items-center gap-2 shadow-[0_8px_20px_rgba(12,38,27,0.28)]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E8C978] shrink-0" />
                      <span className="text-xs font-medium font-body text-[#F6F0E3] tracking-wide">
                        {badgeLabel}
                      </span>
                    </div>
                  )}
                </div>

                {/* Details Section */}
                <div className="p-5 sm:p-7 md:p-9 flex flex-col bg-[#CBC9BC]">
                  <div className="mb-auto">
                    <p className="text-xs tracking-[0.28em] uppercase text-[#9B6200] font-body mb-2 font-semibold pr-10 md:pr-8">
                      {formatCategoryLabel(item.category)}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl md:text-4xl text-[#0C261B] font-medium mb-4 leading-tight">
                      {item.name}
                    </h2>

                  <div className="flex flex-wrap items-baseline gap-4 mb-6 pb-5 border-b border-[#0C261B]/25">
                    <span className="text-2xl text-[#9B6200] font-body font-semibold tracking-wide">
                      {item.price}
                    </span>
                    {typeof item.raw_score === "number" && item.raw_score > 0 && (
                      <span className="text-[11px] text-[#0C261B]/85 font-body px-2.5 py-0.5 rounded-full bg-[#0C261B]/[0.07] border border-[#0C261B]/20">
                        Similarity: {item.raw_score.toFixed(3)}
                      </span>
                    )}
                  </div>

                  <p className="text-[#172620] font-body text-sm leading-relaxed mb-7 border-l-2 border-[#0C261B]/65 pl-4">
                    {item.description}
                  </p>

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4 mb-6">
                    <div className="pb-2.5 border-b border-[#A6A493]/75">
                      <span className="block text-[10px] uppercase tracking-[0.2em] text-[#9B6200] font-semibold mb-1">
                        Material
                      </span>
                      <span className="text-sm text-[#0C261B] font-body font-medium">
                        {item.material || "Fine Metal"}
                      </span>
                    </div>
                    {item.gemstone && (
                      <div className="pb-2.5 border-b border-[#A6A493]/75">
                        <span className="block text-[10px] uppercase tracking-[0.2em] text-[#9B6200] font-semibold mb-1">
                          Gemstone
                        </span>
                        <span className="text-sm text-[#0C261B] font-body font-medium">
                          {item.gemstone}
                        </span>
                      </div>
                    )}
                    {item.occasion && (
                      <div className="pb-2.5 border-b border-[#A6A493]/75">
                        <span className="block text-[10px] uppercase tracking-[0.2em] text-[#9B6200] font-semibold mb-1">
                          Occasion
                        </span>
                        <span className="text-sm text-[#0C261B] font-body font-medium">
                          {item.occasion}
                        </span>
                      </div>
                    )}

                    {item.metadata &&
                      Object.entries(item.metadata).map(([key, value]: [string, any]) => {
                        if (!value || HIDDEN_METADATA_KEYS.has(key)) {
                          return null;
                        }
                        const displayKey = formatMetadataValue(key);
                        const rawValue =
                          typeof value === "object" && value !== null && "primary" in value
                            ? String(value.primary ?? "")
                            : Array.isArray(value)
                              ? value.join(", ")
                              : String(value);
                        if (!rawValue || rawValue === "None") return null;
                        const displayValue = formatMetadataValue(rawValue);

                        return (
                          <div key={key} className="pb-2.5 border-b border-[#A6A493]/75">
                            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#9B6200] font-semibold mb-1">
                              {displayKey}
                            </span>
                            <span className="text-sm text-[#0C261B] font-body font-medium">
                              {displayValue}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>

                <div className="space-y-3 mt-6 pt-5 border-t border-[#A6A493]/75">
                  {onNavigate && (
                    <div className="flex lg:hidden items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onNavigate("prev")}
                        aria-label="Previous piece"
                        className="flex-1 h-11 rounded-xl border border-[#A6A493] bg-[#D5D3C7] text-[#0C261B] hover:border-[#9B6200] hover:bg-[#C0BEB0] active:scale-[0.97] transition-[background-color,border-color,transform] duration-150 flex items-center justify-center gap-1.5 text-xs font-body font-semibold uppercase tracking-[0.14em]"
                      >
                        <ChevronLeft className="w-4 h-4 text-[#9B6200]" />
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate("next")}
                        aria-label="Next piece"
                        className="flex-1 h-11 rounded-xl border border-[#A6A493] bg-[#D5D3C7] text-[#0C261B] hover:border-[#9B6200] hover:bg-[#C0BEB0] active:scale-[0.97] transition-[background-color,border-color,transform] duration-150 flex items-center justify-center gap-1.5 text-xs font-body font-semibold uppercase tracking-[0.14em]"
                      >
                        Next
                        <ChevronRight className="w-4 h-4 text-[#9B6200]" />
                      </button>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
                      onClick={() => onViewSimilar(item)}
                      className="flex-1 h-12 rounded-xl font-body text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 bg-[#0C261B] hover:bg-[#081A12] text-[#FCF7EE] border border-[#C99D3E]/55 shadow-[0_8px_22px_rgba(12,38,27,0.24),inset_0_1px_0_rgba(229,193,105,0.22)] transition-colors duration-150"
                    >
                      <Search className="w-4 h-4 text-[#E5C169]" /> Find Similar Pieces
                    </motion.button>
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
                      onClick={onClose}
                      className="flex-1 h-12 rounded-xl font-body text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 border border-[#A6A493] bg-[#D5D3C7] text-[#0C261B] hover:border-[#9B6200] hover:bg-[#C0BEB0] transition-[background-color,border-color] duration-150"
                    >
                      Close
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ProductModal;
