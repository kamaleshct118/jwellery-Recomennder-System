import { motion } from "framer-motion";
import { JewelleryItem } from "@/data/mockJewellery";
import { formatCategoryLabel, getMatchBadgeLabel } from "@/services/api";

interface RecommendationCardsProps {
  items: JewelleryItem[];
  onSelect?: (item: JewelleryItem) => void;
}

const RecommendationCards = ({ items, onSelect }: RecommendationCardsProps) => (
  <div className="flex gap-3.5 overflow-x-auto pb-2.5 scrollbar-hide -mx-1 px-1">
    {items.map((item, i) => {
      const badgeLabel = getMatchBadgeLabel(item);
      return (
        <motion.button
          type="button"
          key={item.id || i}
          onClick={() => onSelect?.(item)}
          className="flex-shrink-0 w-44 group text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C99D3E]/60 rounded-2xl"
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          whileHover={{ y: -4 }}
          whileTap={{ scale: 0.985 }}
          transition={{
            delay: Math.min(0.06 * i, 0.36),
            duration: 0.38,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          <div className="flex flex-col h-full rounded-2xl overflow-hidden bg-[#fffdf9]/95 border border-[#d6c7ac] group-hover:border-[#b38728] shadow-[0_8px_22px_rgba(21,61,57,0.07)] group-hover:shadow-[0_16px_32px_rgba(21,61,57,0.13)] transition-[border-color,box-shadow] duration-300">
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
                className="w-full h-full object-contain jewel-photo transition-transform duration-500 ease-out group-hover:scale-105"
                loading="lazy"
                decoding="async"
              />
              {badgeLabel && (
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#153D39]/95 border border-[#C99D3E]/45 text-[9px] text-[#E5C169] font-medium font-body tracking-wide shadow-sm">
                  {badgeLabel}
                </span>
              )}
            </div>
            <div className="p-3 bg-[#FAF6EE]/90 border-t border-[#e2d6c1] flex flex-col gap-0.5">
              <span className="text-[9px] uppercase tracking-[0.2em] text-[#7A5312] font-body font-semibold">
                {formatCategoryLabel(item.category)}
              </span>
              <p className="font-display text-[15px] text-[#153D39] leading-snug line-clamp-1 group-hover:text-[#7A5312] transition-colors">
                {item.name}
              </p>
              <p className="text-xs text-[#7A5312] font-body font-semibold mt-0.5">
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
