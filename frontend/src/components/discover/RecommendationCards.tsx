import { motion } from "framer-motion";
import { JewelleryItem } from "@/data/mockJewellery";
import { formatCategoryLabel, getMatchBadgeLabel } from "@/services/api";

interface RecommendationCardsProps {
  items: JewelleryItem[];
  onSelect?: (item: JewelleryItem) => void;
}

const RecommendationCards = ({ items, onSelect }: RecommendationCardsProps) => (
  <div className="flex gap-3 sm:gap-3.5 overflow-x-auto pb-2.5 scrollbar-hide snap-x snap-mandatory -mx-1 px-1">
    {items.map((item, i) => {
      const badgeLabel = getMatchBadgeLabel(item);
      return (
        <motion.button
          type="button"
          key={item.id || i}
          onClick={() => onSelect?.(item)}
          className="flex-shrink-0 w-40 sm:w-44 snap-start group text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C99D3E]/60 rounded-2xl"
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          whileHover={{ y: -4 }}
          whileTap={{ scale: 0.98 }}
          transition={{
            delay: Math.min(0.04 * i, 0.24),
            duration: 0.26,
            ease: [0.23, 1, 0.32, 1],
          }}
        >
          <div className="flex flex-col h-full rounded-2xl overflow-hidden bg-[#D5D3C7] border border-[#A6A493] group-hover:border-[#9B6200] shadow-[0_8px_22px_rgba(12,38,27,0.08)] group-hover:shadow-[0_16px_32px_rgba(12,38,27,0.14)] transition-[border-color,box-shadow] duration-200">
            <div className="relative aspect-square overflow-hidden jewel-pedestal p-3 flex items-center justify-center">
              <img
                src={item.image}
                alt={item.name}
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.endsWith("/placeholder.svg")) {
                    target.src = "/placeholder.svg";
                  }
                }}
                style={{ transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
                className="w-full h-full object-contain jewel-photo transition-transform duration-300 ease-out group-hover:scale-105"
                loading="lazy"
                decoding="async"
              />
              {badgeLabel && (
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#0C261B]/95 border border-[#C99D3E]/50 text-[9px] text-[#E5C169] font-medium font-body tracking-wide shadow-sm">
                  {badgeLabel}
                </span>
              )}
            </div>
            <div className="p-3 bg-[#D5D3C7] border-t border-[#A6A493]/75 flex flex-col gap-0.5">
              <span className="text-[9px] uppercase tracking-[0.2em] text-[#9B6200] font-body font-semibold">
                {formatCategoryLabel(item.category)}
              </span>
              <p className="font-display text-[15px] text-[#0C261B] font-medium leading-snug line-clamp-1 group-hover:text-[#9B6200] transition-colors">
                {item.name}
              </p>
              <p className="text-xs text-[#9B6200] font-body font-semibold mt-0.5">
                {item.price}
              </p>
            </div>
          </div>
        </motion.button>
      );
    })}
  </div>
);

export default RecommendationCards;
