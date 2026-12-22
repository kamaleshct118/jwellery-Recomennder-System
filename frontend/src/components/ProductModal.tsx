import { JewelleryItem } from "@/data/mockJewellery";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, Sparkles } from "lucide-react";

interface ProductModalProps {
  item: JewelleryItem | null;
  onClose: () => void;
  onViewSimilar: (item: JewelleryItem) => void;
}

const ProductModal = ({ item, onClose, onViewSimilar }: ProductModalProps) => {
  return (
    <AnimatePresence>
      {item && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-background/90 backdrop-blur-md"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Modal */}
          <motion.div
            className="relative z-10 w-full max-w-6xl max-h-[90vh] overflow-auto rounded-2xl border border-border bg-card scrollbar-hide"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/50 backdrop-blur flex items-center justify-center hover:bg-black/70 transition-colors text-white border border-white/10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2">
              {/* Image Section */}
              <div className="relative h-full min-h-[400px] md:min-h-[600px] bg-black/5">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-contain p-4 transition-transform duration-500 hover:scale-110"
                />
                {/* Confidence Badge Overlay */}
                {item.confidence && (
                  <div className="absolute bottom-6 left-6 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-gold/30 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-gold" />
                    <span className="text-sm font-medium text-white">
                      AI Confidence: <span className="text-gold">{(item.confidence * 100).toFixed(1)}%</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Details Section */}
              <div className="p-8 md:p-12 flex flex-col h-full overflow-y-auto">
                <div className="mb-auto">
                  <p className="text-xs tracking-[0.3em] uppercase text-gold font-body mb-3 font-semibold">{item.category}</p>
                  <h2 className="font-display text-4xl md:text-5xl text-ivory font-light mb-6 leading-tight">{item.name}</h2>

                  <div className="flex items-baseline gap-4 mb-8">
                    <span className="text-3xl text-gold font-body font-medium">{item.price}</span>
                    {item.confidence && (
                      <span className="text-sm text-muted-foreground">Match Score: {Math.round(item.confidence * 100)}/100</span>
                    )}
                  </div>

                  <p className="text-muted-foreground font-body text-base leading-relaxed mb-8 border-l-2 border-gold/30 pl-4">
                    {item.description}
                  </p>

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 gap-x-8 gap-y-6 mb-10">
                    <div>
                      <span className="block text-xs uppercase tracking-wide text-muted-foreground mb-1">Material</span>
                      <span className="text-foreground font-body">{item.material}</span>
                    </div>
                    {item.gemstone && (
                      <div>
                        <span className="block text-xs uppercase tracking-wide text-muted-foreground mb-1">Gemstone</span>
                        <span className="text-foreground font-body">{item.gemstone}</span>
                      </div>
                    )}

                    {/* Dynamic Metadata Extraction */}
                    {item.metadata && Object.entries(item.metadata).map(([key, value]: [string, any]) => {
                      if (key === 'jewellery_type' || key === 'metal_finish' || key === 'stone_presence') return null; // Already shown
                      const displayKey = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                      const displayValue = value.primary || (Array.isArray(value) ? value.join(", ") : value);
                      if (!displayValue || displayValue === 'None') return null;

                      return (
                        <div key={key}>
                          <span className="block text-xs uppercase tracking-wide text-muted-foreground mb-1">{displayKey}</span>
                          <span className="text-foreground font-body">{displayValue}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-4 mt-8 pt-8 border-t border-border/50">
                  <button
                    onClick={() => onViewSimilar(item)}
                    className="flex-1 h-14 rounded-xl font-body text-sm font-semibold tracking-wide uppercase flex items-center justify-center gap-2 text-primary-foreground transition-all hover:brightness-110 shadow-lg hover:shadow-gold/20"
                    style={{ backgroundImage: "var(--gradient-gold)" }}
                  >
                    <Search className="w-4 h-4" /> Find Similar Pieces
                  </button>
                  <button
                    onClick={onClose}
                    className="flex-1 h-14 rounded-xl font-body text-sm font-semibold tracking-wide uppercase flex items-center justify-center gap-2 border border-border text-foreground hover:bg-secondary transition-colors"
                  >
                    Close View
                  </button>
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
