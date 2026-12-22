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
    <section className="py-20 sm:py-24 overflow-hidden relative bg-[#DED7C7]">
      {/* Subtle ambient glow woven into cream canvas */}
      <div className="max-w-7xl mx-auto px-5 sm:px-6 mb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-[11px] tracking-[0.3em] uppercase text-[#7A5312] mb-2 font-body font-medium">
              {isLiveCatalog ? "From Our Indexed Catalog" : "Curated Showcase"}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-light text-[#153D39] leading-tight">
              Pieces of{" "}
              <span className="gold-text italic font-medium">Distinction</span>
            </h2>
          </motion.div>

          <button
            type="button"
            onClick={() => navigate("/collection")}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto px-4 py-2 rounded-full border border-[#D6C7AC] bg-[#FFFDF9]/80 hover:bg-[#153D39] hover:border-[#C99D3E] text-xs font-body uppercase tracking-[0.18em] text-[#153D39] hover:text-[#FAF5EC] transition-all group"
          >
            View Full Catalog
            <ArrowUpRight className="w-3.5 h-3.5 text-[#7A5312] group-hover:text-[#E5C169] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>

        <div className="gold-rule" />
      </div>

      {/* Subtle Edge Fade Masks (only kiss viewport edges, never cover cards/prices) */}
      <div className="relative">
        <div className="absolute left-0 top-0 bottom-0 w-5 sm:w-10 bg-gradient-to-r from-[#DED7C7] to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-5 sm:w-10 bg-gradient-to-l from-[#DED7C7] to-transparent z-10 pointer-events-none" />

        <div className="marquee-track py-3">
          {items.map((item, i) => (
            <button
              key={`${item.id}-${i}`}
              type="button"
              onClick={() => handleExplore(item)}
              className="flex-shrink-0 w-64 sm:w-72 mx-3 text-left group focus:outline-none"
            >
              <div className="glass-card rounded-2xl overflow-hidden">
                {/* Media frame with subtle antique-gold inset rule */}
                <div
                  className={`relative aspect-[4/5] overflow-hidden ${
                    isLiveCatalog ? "jewel-pedestal p-4" : "bg-[#153D39]"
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
                    className={`w-full h-full transition-transform duration-700 ease-out group-hover:scale-105 ${
                      isLiveCatalog
                        ? "object-contain jewel-photo"
                        : "object-cover"
                    }`}
                  />

                  {!isLiveCatalog && (
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0F2D2A]/55 via-transparent to-transparent" />
                  )}

                  {/* Emerald-Gold Hover Badge */}
                  <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#153D39]/90 border border-[#E5C169]/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-md">
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#E5C169]" />
                  </div>
                </div>

                {/* Pearl-Cream Caption Footer */}
                <div className="px-4 py-3.5 border-t border-[#D6C7AC]/75 bg-[#FFFDF9]/95 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#7A5312] font-body font-medium">
                      {formatCategoryLabel(item.category)}
                    </p>
                    <p className="text-[#153D39] font-display text-lg font-medium leading-snug truncate mt-0.5">
                      {item.name}
                    </p>
                  </div>
                  <span className="text-xs font-body font-semibold text-[#7A5312] shrink-0">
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
