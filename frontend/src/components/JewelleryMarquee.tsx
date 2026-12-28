import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { JewelleryItem, jewelleryItems } from "@/data/mockJewellery";
import { formatCategoryLabel, getCollection } from "@/services/api";

const JewelleryMarquee = () => {
  const navigate = useNavigate();
  const [liveItems, setLiveItems] = useState<JewelleryItem[] | null>(null);

  useEffect(() => {
    let mounted = true;
    getCollection({ limit: 10 })
      .then((res) => {
        if (mounted && res.items && res.items.length >= 4) {
          setLiveItems(res.items);
        }
      })
      .catch(() => {
        // Keep dark-studio local showcase when backend is offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isLiveCatalog = Boolean(liveItems && liveItems.length > 0);
  const sourceItems = isLiveCatalog ? liveItems! : jewelleryItems;
  const items = [...sourceItems, ...sourceItems];

  const handleExplore = (item: JewelleryItem) => {
    const q = item.name || item.category || "jewellery";
    const categoryParam =
      item.category && item.category !== "All"
        ? `&category=${encodeURIComponent(item.category)}`
        : "";
    navigate(`/discover?q=${encodeURIComponent(q)}${categoryParam}`);
  };

  return (
    <section className="py-16 sm:py-20 overflow-hidden relative bg-[#CBC9BC]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 mb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
          >
            <p className="text-[11px] tracking-[0.3em] uppercase text-[#9B6200] mb-2 font-body font-semibold">
              {isLiveCatalog ? "Indexed Catalog" : "Curated Showcase"}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-normal text-[#0C261B] leading-tight">
              Pieces of{" "}
              <span className="gold-text italic font-medium">Distinction</span>
            </h2>
          </motion.div>

          <button
            type="button"
            onClick={() => navigate("/collection")}
            className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto px-5 py-2.5 min-h-[42px] rounded-full border border-[#A6A493] bg-[#D5D3C7] hover:bg-[#0C261B] hover:border-[#C99D3E] text-xs font-body font-medium uppercase tracking-[0.16em] text-[#0C261B] hover:text-[#FAF5EC] transition-[background-color,border-color,color,transform] duration-200 ease-out active:scale-[0.97] group"
          >
            View Full Catalog
            <ArrowUpRight className="w-3.5 h-3.5 text-[#9B6200] group-hover:text-[#E5C169] transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>

        <div className="gold-rule" />
      </div>

      {/* Subtle Edge Fade Masks matching Oatmeal Sage */}
      <div className="relative">
        <div className="absolute left-0 top-0 bottom-0 w-5 sm:w-12 bg-gradient-to-r from-[#CBC9BC] to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-5 sm:w-12 bg-gradient-to-l from-[#CBC9BC] to-transparent z-10 pointer-events-none" />

        <div className="marquee-track py-3 hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:animate-none motion-reduce:overflow-x-auto">
          {items.map((item, i) => (
            <button
              key={`${item.id}-${i}`}
              type="button"
              onClick={() => handleExplore(item)}
              className="flex-shrink-0 w-44 sm:w-52 mx-2 sm:mx-2.5 text-left group rounded-2xl transition-transform duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B6200] focus-visible:ring-offset-2 focus-visible:ring-offset-[#CBC9BC]"
            >
              <div className="glass-card rounded-2xl overflow-hidden">
                {/* Compact square frame sized near native 262x262 resolution */}
                <div
                  className={`relative aspect-square overflow-hidden ${
                    isLiveCatalog ? "jewel-pedestal p-3" : "bg-[#0C261B]"
                  }`}
                >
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
                    className={`w-full h-full transition-transform duration-500 ease-out group-hover:scale-105 ${
                      isLiveCatalog ? "object-contain jewel-photo" : "object-cover"
                    }`}
                  />

                  {!isLiveCatalog && (
                    <div className="absolute inset-0 bg-gradient-to-t from-[#081A12]/55 via-transparent to-transparent" />
                  )}

                  {/* Malachite-Gold Hover Badge */}
                  <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#0C261B]/90 border border-[#E5C169]/60 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 shadow-md">
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#E5C169]" />
                  </div>
                </div>

                {/* Soft Sage Caption Footer */}
                <div className="px-3 py-2.5 border-t border-[#A6A493]/75 bg-[#D5D3C7] flex flex-col gap-0.5">
                  <p className="text-[9px] uppercase tracking-[0.2em] text-[#9B6200] font-body font-semibold">
                    {formatCategoryLabel(item.category)}
                  </p>
                  <p className="text-[#0C261B] font-display text-base font-medium leading-snug truncate">
                    {item.name}
                  </p>
                  <span className="text-xs font-body font-semibold text-[#9B6200] mt-0.5">
                    {item.price}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default JewelleryMarquee;
