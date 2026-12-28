import { useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PenTool, Layers, Gem, ArrowUpRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import HeroSearch from "@/components/HeroSearch";
import JewelleryMarquee from "@/components/JewelleryMarquee";

const STEPS = [
  {
    index: "01",
    icon: PenTool,
    title: "Describe or Sketch",
    description:
      "Search naturally by occasion, metal, or gemstone — or drop a reference photo or rough hand-drawn sketch.",
  },
  {
    index: "02",
    icon: Layers,
    title: "Multimodal AI Fusion",
    description:
      "Intent parsing captures style and modality while visual vector search ranks design and semantic similarity.",
  },
  {
    index: "03",
    icon: Gem,
    title: "Curated Luxury Matches",
    description:
      "Refine live by category, metal, stone, and occasion with honest match tiers and side-by-side detail views.",
  },
];

const FOOTER_LINKS = [
  { to: "/discover", label: "Discover" },
  { to: "/collection", label: "Collections" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

const Index = () => {
  const navigate = useNavigate();

  const handleSearch = useCallback(
    (query: string, _image?: File | null) => {
      const trimmed = query.trim();
      navigate(trimmed ? `/discover?q=${encodeURIComponent(trimmed)}` : "/discover");
    },
    [navigate]
  );

  return (
    <div className="min-h-screen bg-[#CBC9BC] text-[#0C261B] relative overflow-x-hidden">
      <Navbar />
      <HeroSearch onSearch={handleSearch} isSearching={false} />
      <JewelleryMarquee />

      {/* How Aurum Works — Oatmeal Sage + Malachite -3 + Royal Amber Gold */}
      <section className="relative py-20 sm:py-24 px-5 sm:px-8 lg:px-12 bg-[#C0BEB0] border-t border-[#A6A493]">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[480px] h-[260px] bg-[#0C261B]/[0.05] rounded-full blur-[120px]" />
          <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[480px] h-[260px] bg-[#9B6200]/[0.08] rounded-full blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div
            className="text-center mb-12 sm:mb-14"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
          >
            <p className="text-[11px] tracking-[0.3em] uppercase text-[#9B6200] mb-2.5 font-body font-semibold">
              Intelligent Craft
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-normal text-[#0C261B]">
              How <span className="gold-text italic font-medium">Aurum</span> Works
            </h2>
            <div className="gold-rule max-w-[180px] mx-auto mt-5" />
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.index}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    delay: i * 0.06,
                    duration: 0.5,
                    ease: [0.23, 1, 0.32, 1],
                  }}
                  className="h-full"
                >
                  {/* Separate inner .glass-card from motion wrapper so hover transform never fights Framer Motion */}
                  <div className="glass-card h-full rounded-2xl p-6 lg:p-7 flex flex-col justify-between relative overflow-hidden group">
                    <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#0C261B] via-[#9B6200] to-[#0C261B] opacity-75 group-hover:opacity-100 transition-opacity duration-200" />
                    <div>
                      <div className="flex items-center justify-between mb-5 lg:mb-6">
                        <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl bg-[#0C261B] border border-[#C99D3E]/55 flex items-center justify-center shadow-sm transition-transform duration-200 ease-out group-hover:scale-105">
                          <Icon className="w-5 h-5 text-[#E5C169]" />
                        </div>
                        <span className="font-display text-3xl lg:text-4xl text-[#9B6200]/65 group-hover:text-[#9B6200] transition-colors duration-200">
                          {step.index}
                        </span>
                      </div>
                      <h3 className="font-display text-[22px] lg:text-2xl text-[#0C261B] font-medium mb-2.5 leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-sm text-[#0C261B]/80 font-body font-normal leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Full-Width Deep Malachite Footer */}
      <footer className="relative w-full bg-gradient-to-b from-[#0F2E20] to-[#081A12] border-t border-[#D9B664]/35">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 md:gap-8">
            <Link to="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-xl bg-[#F5EFE2]/15 border border-[#E2C273]/40 flex items-center justify-center transition-transform duration-200 ease-out group-hover:scale-105">
                <Gem className="w-4 h-4 text-[#E8C978]" />
              </div>
              <span className="font-display text-2xl text-[#F5EFE2] tracking-[0.12em]">
                Aurum
              </span>
            </Link>

            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center justify-center gap-x-6 sm:gap-x-8 gap-y-2 text-xs font-body uppercase tracking-[0.2em] text-[#EFE7D8]/80"
            >
              {FOOTER_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="py-1.5 hover:text-[#E8C978] transition-colors duration-200 whitespace-nowrap"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <Link
              to="/discover"
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[42px] rounded-full text-xs font-body font-semibold uppercase tracking-[0.16em] whitespace-nowrap skeuo-gold-btn shrink-0"
            >
              Start Searching
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-8 pt-5 border-t border-[#E2C273]/20 text-center">
            <p className="text-[11px] text-[#E6DEC9]/60 font-body tracking-[0.14em] uppercase">
              Aurum &middot; Fine Jewellery Discovery
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
