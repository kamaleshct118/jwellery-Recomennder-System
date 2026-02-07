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
        <div className="relative rounded-xl overflow-hidden border border-border/40 transition-all duration-500 group-hover:border-gold/50 group-hover:gold-glow">
          <div className="aspect-square overflow-hidden">
            <img
              src={item.image}
              alt={item.name}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <p className="font-display text-sm text-ivory leading-tight">{item.name}</p>
            <p className="text-xs text-gold-light font-body mt-0.5">{item.price}</p>
          </div>
        </div>
      </motion.div>
    ))}
  </div>
);

export default RecommendationCards;
