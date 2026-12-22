import { JewelleryItem } from "@/data/mockJewellery";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Sparkles } from "lucide-react";

interface ResultsGalleryProps {
  results: JewelleryItem[];
  isSearching: boolean;
  hasSearched: boolean;
  onItemClick: (item: JewelleryItem) => void;
  showHeader?: boolean;
}

const SkeletonCard = ({ index }: { index: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.1, duration: 0.5 }}
    className="luxury-card"
  >
    <div className="aspect-square shimmer" />
    <div className="p-4 space-y-2">
      <div className="h-3 w-16 shimmer rounded" />
      <div className="h-5 w-3/4 shimmer rounded" />
      <div className="h-3 w-20 shimmer rounded" />
    </div>
  </motion.div>
);

const ResultsGallery = ({ results, isSearching, hasSearched, onItemClick, showHeader = true }: ResultsGalleryProps) => {
  if (!hasSearched) return null;

  return (
    <section className="py-20 px-6">
      <div className="max-w-7xl mx-auto">
        {showHeader && (
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="text-xs tracking-[0.3em] uppercase text-gold-light mb-3 font-body">
              {isSearching ? "Searching..." : `${results.length} Results Found`}
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-light text-ivory">
              Search <span className="gold-text italic font-medium">Results</span>
            </h2>
          </motion.div>
        )}

        {/* Skeleton loading */}
        {isSearching && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} index={i} />
            ))}
          </div>
        )}

        {/* Results */}
        {!isSearching && results.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence>
              {results.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="luxury-card cursor-pointer group"
                  onClick={() => onItemClick(item)}
                >
                  <div className="relative aspect-square overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-xs text-gold font-body tracking-wider uppercase">{item.category}</p>
                      <p className="text-ivory font-display text-xl mt-1">{item.name}</p>
                    </div>
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <span className="text-gold font-body font-medium">{item.price}</span>
                    <span className="text-xs text-muted-foreground font-body">{item.material}</span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* No results */}
        {!isSearching && results.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20"
          >
            <div className="w-16 h-16 rounded-full border border-border flex items-center justify-center mx-auto mb-6">
              <Search className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="font-display text-2xl text-ivory mb-2">No pieces found</p>
            <p className="text-muted-foreground font-body text-sm">Try a different search term or upload an image</p>
          </motion.div>
        )}
      </div>
    </section>
  );
};

export default ResultsGallery;
