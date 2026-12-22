import { useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PenTool, Sparkles, Gem, ArrowUpRight } from "lucide-react";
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
    icon: Sparkles,
    title: "Multimodal AI Fusion",
    description:
      "A Gemini intent gateway parses modality and style while our CLIP/FAISS vector index ranks visual and semantic similarity.",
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
    <div className="min-h-screen bg-[#DED7C7] text-[#153D39] relative overflow-x-hidden">
      <Navbar />
      <HeroSearch onSearch={handleSearch} isSearching={false} />
      <JewelleryMarquee />

      {/* How Aurum Works — woven muted cream + Emerald + Gold bento strip */}
      <section className="relative py-20 sm:py-24 px-5 sm:px-6 bg-[#D6CEBC] border-t border-[#C4B9A2]">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[480px] h-[260px] bg-[#153D39]/[0.06] rounded-full blur-[120px]" />
          <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[480px] h-[260px] bg-[#C99D3E]/[0.11] rounded-full blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div
            className="text-center mb-14"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <p className="text-[11px] tracking-[0.3em] uppercase text-[#7A5312] mb-2.5 font-body font-medium">
              Intelligent Craft
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-light text-[#153D39]">
              How <span className="gold-text italic font-medium">Aurum</span> Works
            </h2>
            <div className="gold-rule max-w-[140px] mx-auto mt-5" />
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    delay: i * 0.1,
                    duration: 0.65,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="glass-card rounded-2xl p-7 flex flex-col justify-between relative overflow-hidden group"
                >
                  <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#153D39] via-[#C99D3E] to-[#153D39] opacity-65 group-hover:opacity-100 transition-opacity" />
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-12 h-12 rounded-xl bg-[#153D39] border border-[#C99D3E]/50 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                        <Icon className="w-5 h-5 text-[#E5C169]" />
                      </div>
                      <span className="font-display text-4xl text-[#C99D3E]/45 group-hover:text-[#7A5312] transition-colors">
                        {step.index}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl text-[#153D39] font-medium mb-2.5">
                      {step.title}
                    </h3>
                    <p className="text-sm text-[#153D39]/72 font-body font-light leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Full-Width Balanced Emerald-Sage Footer (no card container) */}
      <footer className="relative w-full bg-gradient-to-b from-[#234C47] to-[#1A3D39] border-t border-[#D9B664]/35">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-7">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F5EFE2]/12 border border-[#E2C273]/40 flex items-center justify-center">
                <Gem className="w-4 h-4 text-[#E8C978]" />
              </div>
              <span className="font-display text-2xl text-[#F5EFE2] tracking-[0.12em]">
                Aurum
              </span>
            </Link>

            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-xs font-body uppercase tracking-[0.2em] text-[#EFE7D8]/80">
              {FOOTER_LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="hover:text-[#E8C978] transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-body font-semibold uppercase tracking-[0.18em] skeuo-gold-btn"
            >
              Start Searching
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-8 pt-5 border-t border-[#E2C273]/20 text-center">
            <p className="text-[11px] text-[#E6DEC9]/65 font-body tracking-wide">
              Multimodal Jewellery Recommender — Powered by FashionSigLIP &amp; Gemini
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
