import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Gem, ShieldCheck, Sparkles, Quote, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";

const PILLARS = [
  {
    number: "01",
    title: "Ethical Provenance",
    description:
      "We source responsibly mined gemstones and certified precious metals, ensuring every creation honours both craft and conscience.",
    icon: ShieldCheck,
  },
  {
    number: "02",
    title: "Master Artisans",
    description:
      "Generational goldsmiths unite heritage techniques with contemporary proportions so each silhouette remains luminous for decades.",
    icon: Gem,
  },
  {
    number: "03",
    title: "Intelligent Discovery",
    description:
      "Our AI-assisted concierge pairs visual similarity and natural-language guidance to match pieces with your occasion and personal taste.",
    icon: Sparkles,
  },
];

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const },
};

const AboutPage = () => {
  return (
    <div className="relative min-h-screen bg-[#DED7C7] text-[#153d39] overflow-x-hidden">
      {/* Ambient emerald & champagne-gold silk glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-28 -left-24 w-[34rem] h-[34rem] rounded-full bg-[#153d39]/[0.09] blur-[125px]" />
        <div className="absolute top-[28%] -right-24 w-[32rem] h-[32rem] rounded-full bg-[#c99d3e]/[0.15] blur-[125px]" />
        <div className="absolute bottom-[-8%] left-[22%] w-[28rem] h-[28rem] rounded-full bg-[#153d39]/[0.07] blur-[120px]" />
      </div>

      <Navbar />

      <main className="relative z-10 max-w-5xl mx-auto px-6 pt-32 pb-24">
        {/* Editorial Hero */}
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-3xl mx-auto mb-14"
        >
          <div className="inline-flex items-center gap-3 mb-4">
            <span className="h-px w-8 bg-[#c99d3e]/75" />
            <span className="text-[11px] font-body font-semibold uppercase tracking-[0.3em] text-[#7A5312]">
              Our Story & Heritage
            </span>
            <span className="h-px w-8 bg-[#c99d3e]/75" />
          </div>
          <h1 className="text-5xl md:text-6xl font-display font-medium text-[#153d39] leading-[1.05] mb-6">
            About <span className="gold-text italic font-medium">Aurum</span>
          </h1>
          <p className="text-base md:text-lg font-body text-[#4f5c58] leading-relaxed">
            Aurum is more than a fine jewellery house; it is a celebration of timeless elegance and modern discovery. For over two decades, we have crafted pieces that carry meaning, heritage, and lasting brilliance.
          </p>
        </motion.header>

        {/* Double-rule antique gold editorial divider */}
        <div className="mb-14 flex items-center gap-3">
          <div className="flex-1 space-y-1">
            <div className="h-px bg-gradient-to-r from-transparent via-[#c99d3e]/65 to-[#d6c7ac]" />
            <div className="h-px bg-gradient-to-r from-transparent via-[#153d39]/25 to-[#d6c7ac]/70" />
          </div>
          <span className="w-2.5 h-2.5 rotate-45 bg-[#153d39] border border-[#c99d3e]" />
          <div className="flex-1 space-y-1">
            <div className="h-px bg-gradient-to-l from-transparent via-[#c99d3e]/65 to-[#d6c7ac]" />
            <div className="h-px bg-gradient-to-l from-transparent via-[#153d39]/25 to-[#d6c7ac]/70" />
          </div>
        </div>

        {/* Royal Emerald Velvet Quote Band */}
        <motion.section
          {...fadeUp}
          className="relative mb-16 rounded-3xl border border-[#c99d3e]/45 bg-gradient-to-br from-[#184440] via-[#153d39] to-[#102e2b] p-2 shadow-[0_22px_52px_rgba(21,61,57,0.2)] overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#e8c568]/[0.14] blur-[90px]"
          />
          <div className="relative rounded-2xl border border-[#e8c568]/25 px-7 py-10 md:px-14 md:py-12 text-center">
            <span className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t border-l border-[#e8c568]/50" />
            <span className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t border-r border-[#e8c568]/50" />
            <span className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b border-l border-[#e8c568]/50" />
            <span className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[#e8c568]/50" />

            <Quote className="w-7 h-7 text-[#e8c568] mx-auto mb-5 opacity-90" />
            <blockquote className="text-2xl md:text-3xl font-display italic font-light text-[#faf5ec] leading-snug max-w-2xl mx-auto">
              &ldquo;True luxury lies in the details. It is the silent language of craftsmanship that speaks to the soul.&rdquo;
            </blockquote>
            <p className="mt-5 text-[11px] font-body uppercase tracking-[0.28em] text-[#e8c568]">
              The Aurum Philosophy
            </p>
          </div>
        </motion.section>

        {/* Heritage & Experience Editorial Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          <motion.article
            {...fadeUp}
            className="rounded-3xl border border-[#d6c7ac] bg-[#faf6ef]/90 p-2 shadow-[0_14px_36px_rgba(21,61,57,0.06)] backdrop-blur-xl"
          >
            <div className="h-full rounded-2xl border border-[#c99d3e]/22 bg-gradient-to-b from-[#fffdf9]/95 to-[#f5ede0]/75 p-7 md:p-8">
              <div className="inline-flex items-center gap-2 mb-3">
                <span className="w-4 h-px bg-[#a87a24]" />
                <span className="text-[10px] font-body font-semibold uppercase tracking-[0.26em] text-[#7A5312]">
                  Tradition & Integrity
                </span>
              </div>
              <h2 className="text-3xl font-display font-medium text-[#153d39] mb-4">
                Our Heritage
              </h2>
              <p className="text-[15px] font-body text-[#515e5a] leading-relaxed mb-4">
                Our journey began with a simple vision: to create jewellery that transcends fleeting trends and becomes a cherished part of your legacy. Each piece reflects the patience and precision of master artisans.
              </p>
              <p className="text-[15px] font-body text-[#515e5a] leading-relaxed">
                Rooted in tradition yet embracing modern sensibilities, Aurum sources only fine ethical gemstones and precious metals so every creation is as responsible as it is radiant.
              </p>
            </div>
          </motion.article>

          <motion.article
            {...fadeUp}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-3xl border border-[#d6c7ac] bg-[#faf6ef]/90 p-2 shadow-[0_14px_36px_rgba(21,61,57,0.06)] backdrop-blur-xl"
          >
            <div className="h-full rounded-2xl border border-[#c99d3e]/22 bg-gradient-to-b from-[#fffdf9]/95 to-[#f5ede0]/75 p-7 md:p-8">
              <div className="inline-flex items-center gap-2 mb-3">
                <span className="w-4 h-px bg-[#a87a24]" />
                <span className="text-[10px] font-body font-semibold uppercase tracking-[0.26em] text-[#7A5312]">
                  Modern Concierge
                </span>
              </div>
              <h2 className="text-3xl font-display font-medium text-[#153d39] mb-4">
                The Aurum Experience
              </h2>
              <p className="text-[15px] font-body text-[#515e5a] leading-relaxed mb-4">
                We believe choosing jewellery should feel intimate, unhurried, and deeply personal—whether marking a milestone, celebrating love, or discovering an everyday heirloom.
              </p>
              <p className="text-[15px] font-body text-[#515e5a] leading-relaxed">
                Our AI-powered discovery platform brings that private salon sensibility online, pairing visual and conversational search to guide you toward designs aligned with your unique style.
              </p>
            </div>
          </motion.article>
        </section>

        {/* Three Pillars */}
        <section className="mb-16">
          <motion.div {...fadeUp} className="text-center mb-10">
            <p className="text-[11px] font-body font-semibold uppercase tracking-[0.28em] text-[#7A5312] mb-2">
              Signature Standards
            </p>
            <h2 className="text-3xl md:text-4xl font-display font-medium text-[#153d39]">
              What Defines <span className="gold-text italic font-medium">Every Piece</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PILLARS.map((pillar, i) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.number}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: i * 0.07,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -4 }}
                  className="group relative rounded-2xl border border-[#d6c7ac] hover:border-[#b38728]/75 bg-gradient-to-b from-[#fffdf9]/95 to-[#f5ede0]/88 p-6 shadow-[0_10px_28px_rgba(21,61,57,0.06)] hover:shadow-[0_20px_42px_rgba(21,61,57,0.12)] transition-[border-color,box-shadow] duration-300 backdrop-blur-xl"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#184440] to-[#123330] border border-[#c99d3e]/45 shadow-[0_8px_18px_rgba(21,61,57,0.16)] flex items-center justify-center">
                      <Icon className="w-5 h-5 text-[#e8c568]" />
                    </div>
                    <span className="font-display text-2xl font-medium text-[#7A5312]/70">
                      {pillar.number}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-medium text-[#153d39] mb-2">
                    {pillar.title}
                  </h3>
                  <div className="h-px w-10 bg-[#c99d3e]/60 mb-3 group-hover:w-16 transition-all duration-300" />
                  <p className="text-sm font-body text-[#56615d] leading-relaxed">
                    {pillar.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Closing CTA Band */}
        <motion.section
          {...fadeUp}
          className="rounded-3xl border border-[#d6c7ac] bg-[#faf6ef]/90 p-2 shadow-[0_14px_38px_rgba(21,61,57,0.07)] backdrop-blur-xl"
        >
          <div className="rounded-2xl border border-[#c99d3e]/25 bg-gradient-to-r from-[#f6efe2] via-[#fffdf9] to-[#f4ece0] px-7 py-9 md:px-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <p className="text-[10px] font-body font-semibold uppercase tracking-[0.28em] text-[#7A5312] mb-1">
                Begin Your Discovery
              </p>
              <h3 className="text-2xl md:text-3xl font-display font-medium text-[#153d39]">
                Explore the collection or speak with our AI Concierge.
              </h3>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <Link
                to="/collection"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#153d39]/28 bg-[#153d39] hover:bg-[#1c524c] text-[#faf5ec] text-xs font-body font-semibold uppercase tracking-[0.16em] transition-colors shadow-sm"
              >
                Browse Collection
              </Link>
              <Link
                to="/discover"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl skeuo-gold-btn text-xs font-body font-semibold uppercase tracking-[0.16em]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI Concierge
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </motion.section>
      </main>
    </div>
  );
};

export default AboutPage;
