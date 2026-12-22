import { useEffect } from "react";
import { JewelleryItem } from "@/data/mockJewellery";
import { getMatchBadgeLabel, formatCategoryLabel } from "@/services/api";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";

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
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
        >
          {/* Royal emerald tinted frosted backdrop */}
          <motion.div
            className="absolute inset-0 bg-[#0F2623]/48 backdrop-blur-md"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={item.name}
            className="relative z-10 w-full max-w-5xl max-h-[90vh] overflow-auto rounded-2xl border border-[#d6c7ac] bg-[#fffdf9] shadow-[0_30px_80px_rgba(15,38,35,0.28),0_0_0_1px_rgba(201,157,62,0.18)] scrollbar-luxury"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          >
            {onNavigate && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate("prev")}
                  aria-label="Previous piece"
                  className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#fffdf9]/90 backdrop-blur items-center justify-center hover:bg-[#153D39] hover:text-[#E5C169] hover:border-[#C99D3E]/60 transition-all text-[#153D39] border border-[#d6c7ac] shadow-md"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("next")}
                  aria-label="Next piece"
                  className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#fffdf9]/90 backdrop-blur items-center justify-center hover:bg-[#153D39] hover:text-[#E5C169] hover:border-[#C99D3E]/60 transition-all text-[#153D39] border border-[#d6c7ac] shadow-md"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-[#fffdf9]/90 backdrop-blur flex items-center justify-center hover:bg-[#153D39] hover:text-[#E5C169] hover:border-[#C99D3E]/60 transition-all text-[#153D39] border border-[#d6c7ac] shadow-md"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2">
              {/* Image Section */}
              <div className="relative min-h-[340px] md:min-h-[540px] jewel-pedestal flex items-center justify-center p-6 border-b md:border-b-0 md:border-r border-[#e4d9c4]">
                <img
                  src={item.image}
                  alt={item.name}
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (!target.src.endsWith("/placeholder.svg")) {
                      target.src = "/placeholder.svg";
                    }
                  }}
                  className="w-full h-full max-h-[480px] object-contain jewel-photo"
                />
                {badgeLabel && (
                  <div className="absolute bottom-5 left-5 bg-[#1B4742] border border-[#C99D3E]/60 px-3.5 py-1.5 rounded-full flex items-center gap-2 shadow-[0_8px_20px_rgba(21,61,57,0.25)]">
                    <Sparkles className="w-3.5 h-3.5 text-[#E8C978]" />
                    <span className="text-xs font-medium font-body text-[#F6F0E3] tracking-wide">
                      {badgeLabel}
                    </span>
                  </div>
                )}
              </div>

              {/* Details Section */}
              <div className="p-7 md:p-10 flex flex-col bg-[#EFE8D8]">
                <div className="mb-auto">
                  <p className="text-xs tracking-[0.28em] uppercase text-[#7A5312] font-body mb-2.5 font-semibold">
                    {formatCategoryLabel(item.category)}
                  </p>
                  <h2 className="font-display text-3xl md:text-4xl text-[#153D39] font-medium mb-4 leading-tight">
                    {item.name}
                  </h2>

                  <div className="flex flex-wrap items-baseline gap-4 mb-6 pb-5 border-b border-[#1B4742]/20">
                    <span className="text-2xl text-[#7A5312] font-body font-semibold tracking-wide">
                      {item.price}
                    </span>
                    {typeof item.raw_score === "number" && item.raw_score > 0 && (
                      <span className="text-[11px] text-[#153D39]/75 font-body px-2.5 py-0.5 rounded-full bg-[#153D39]/[0.06] border border-[#153D39]/15">
                        Similarity: {item.raw_score.toFixed(3)}
                      </span>
                    )}
                  </div>

                  <p className="text-[#2D3836] font-body text-sm leading-relaxed mb-8 border-l-2 border-[#1B4742]/60 pl-4">
                    {item.description}
                  </p>

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-5 mb-8">
                    <div className="pb-2.5 border-b border-[#eae0cf]">
                      <span className="block text-[10px] uppercase tracking-[0.2em] text-[#7A5312] font-medium mb-1">
                        Material
                      </span>
                      <span className="text-sm text-[#153D39] font-body font-medium">
                        {item.material || "Fine Metal"}
                      </span>
                    </div>
                    {item.gemstone && (
                      <div className="pb-2.5 border-b border-[#eae0cf]">
                        <span className="block text-[10px] uppercase tracking-[0.2em] text-[#7A5312] font-medium mb-1">
                          Gemstone
                        </span>
                        <span className="text-sm text-[#153D39] font-body font-medium">
                          {item.gemstone}
                        </span>
                      </div>
                    )}
                    {item.occasion && (
                      <div className="pb-2.5 border-b border-[#eae0cf]">
                        <span className="block text-[10px] uppercase tracking-[0.2em] text-[#7A5312] font-medium mb-1">
                          Occasion
                        </span>
                        <span className="text-sm text-[#153D39] font-body font-medium">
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
                          <div key={key} className="pb-2.5 border-b border-[#eae0cf]">
                            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#7A5312] font-medium mb-1">
                              {displayKey}
                            </span>
                            <span className="text-sm text-[#153D39] font-body font-medium">
                              {displayValue}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 mt-6 pt-6 border-t border-[#e5dac6]">
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onViewSimilar(item)}
                    className="flex-1 h-12 rounded-xl font-body text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 bg-[#153D39] hover:bg-[#184440] text-[#FCF7EE] border border-[#C99D3E]/55 shadow-[0_8px_22px_rgba(21,61,57,0.22),inset_0_1px_0_rgba(229,193,105,0.22)] transition-colors"
                  >
                    <Search className="w-4 h-4 text-[#E5C169]" /> Find Similar Pieces
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onClose}
                    className="flex-1 h-12 rounded-xl font-body text-xs font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 border border-[#d6c7ac] bg-[#fffdf9] text-[#153D39] hover:border-[#b38728] hover:bg-[#FAF5EC] transition-colors"
                  >
                    Close
                  </motion.button>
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
