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
            className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-auto rounded-2xl border border-border bg-card"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-secondary/80 backdrop-blur flex items-center justify-center hover:bg-secondary transition-colors"
            >
              <X className="w-5 h-5 text-foreground" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2">
              {/* Image */}
              <div className="relative aspect-square">
                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent to-card/30 hidden md:block" />
              </div>

              {/* Details */}
              <div className="p-8 md:p-10 flex flex-col justify-center">
                <p className="text-xs tracking-[0.3em] uppercase text-gold font-body mb-2">{item.category}</p>
                <h2 className="font-display text-3xl md:text-4xl text-ivory font-light mb-4">{item.name}</h2>
                <p className="text-muted-foreground font-body text-sm leading-relaxed mb-6">{item.description}</p>

                <div className="space-y-3 mb-8">
                  <div className="flex justify-between border-b border-border/50 pb-2">
                    <span className="text-muted-foreground text-sm font-body">Material</span>
                    <span className="text-foreground text-sm font-body">{item.material}</span>
                  </div>
                  {item.gemstone && (
                    <div className="flex justify-between border-b border-border/50 pb-2">
                      <span className="text-muted-foreground text-sm font-body">Gemstone</span>
                      <span className="text-foreground text-sm font-body">{item.gemstone}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground text-sm font-body">Price</span>
                    <span className="text-gold font-body font-semibold text-lg">{item.price}</span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => onViewSimilar(item)}
                    className="flex-1 h-12 rounded-xl font-body text-sm font-medium flex items-center justify-center gap-2 text-primary-foreground transition-all hover:brightness-110"
                    style={{ backgroundImage: "var(--gradient-gold)" }}
                  >
                    <Search className="w-4 h-4" /> View Similar
                  </button>
                  <button
                    onClick={onClose}
                    className="flex-1 h-12 rounded-xl font-body text-sm font-medium flex items-center justify-center gap-2 border border-border text-foreground hover:bg-secondary transition-colors"
                  >
                    <Sparkles className="w-4 h-4" /> Refine Search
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
