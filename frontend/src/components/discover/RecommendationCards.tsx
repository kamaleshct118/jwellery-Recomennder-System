import { motion } from "framer-motion";
import { JewelleryItem } from "@/data/mockJewellery";

interface RecommendationCardsProps {
  items: JewelleryItem[];
}

const RecommendationCards = ({ items }: RecommendationCardsProps) => (
  <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
    {items.map((item, i) => (
      <motion.div
        key={item.id}
        className="flex-shrink-0 w-44 group cursor-pointer"
        initial={{ opacity: 0, y: 15, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.15 * i, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="relative rounded-xl overflow-hidden glass-card transition-all duration-500 group-hover:border-gold/60 group-hover:shadow-gold/20 shadow-lg">
          <div className="aspect-square overflow-hidden bg-black/40">
            <img
              src={item.image}
              alt={item.name}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              loading="lazy"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <p className="font-display text-sm text-ivory leading-tight line-clamp-1 group-hover:text-gold transition-colors">{item.name}</p>
            <p className="text-xs text-gold font-body font-semibold mt-1">{item.price}</p>
          </div>
        </div>
      </motion.div>
    ))}
  </div>
);

export default RecommendationCards;
