import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Gem, ShieldCheck, Compass, Quote, ArrowRight } from "lucide-react";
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
    icon: Compass,
  },
];

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.5, ease: [0.23, 1, 0.32, 1] as const },
};

const AboutPage = () => {
  return (
    <div className="relative min-h-screen bg-[#CBC9BC] text-[#0C261B] overflow-x-hidden">
      {/* Ambient malachite & royal amber glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-28 -left-24 w-[34rem] h-[34rem] rounded-full bg-[#0C261B]/[0.07] blur-[125px]" />
        <div className="absolute top-[28%] -right-24 w-[32rem] h-[32rem] rounded-full bg-[#9B6200]/[0.09] blur-[125px]" />
        <div className="absolute bottom-[-8%] left-[22%] w-[28rem] h-[28rem] rounded-full bg-[#0C261B]/[0.06] blur-[120px]" />
      </div>

      <Navbar />

      <main className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 lg:px-12 pt-28 sm:pt-32 pb-20 sm:pb-24">
        {/* Editorial Hero */}
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          className="text-center max-w-3xl mx-auto mb-10 sm:mb-12"
        >
          <div className="inline-flex items-center gap-3 mb-4">
            <span className="h-px w-6 sm:w-8 bg-[#9B6200]/75" />
            <span className="text-[11px] font-body font-semibold uppercase tracking-[0.28em] text-[#9B6200]">
              Our Story &amp; Heritage
            </span>
            <span className="h-px w-6 sm:w-8 bg-[#9B6200]/75" />
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-medium text-[#0C261B] leading-[1.05] mb-5 sm:mb-6">
            About <span className="gold-text italic font-medium">Aurum</span>
          </h1>
          <p className="text-[15px] sm:text-base md:text-lg font-body text-[#2C3A33] leading-relaxed">
            Aurum is a house of fine jewellery built on timeless proportion and modern discovery — crafting pieces that carry meaning, heritage, and lasting brilliance.
          </p>
        </motion.header>

        {/* Idea A Divider */}
        <div className="mb-12 sm:mb-14 gold-rule" />

        {/* Deep Malachite Velvet Quote Band */}
        <motion.section
          {...fadeUp}
          className="relative mb-14 sm:mb-16 rounded-3xl border border-[#C99D3E]/45 bg-gradient-to-br from-[#103224] via-[#0C261B] to-[#081A12] p-2 shadow-[0_22px_52px_rgba(8,26,18,0.28)] overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#E8C568]/[0.14] blur-[90px]"
          />
          <div className="relative rounded-2xl border border-[#E8C568]/25 px-6 py-9 sm:px-10 md:px-14 md:py-12 text-center">
            <span className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t border-l border-[#E8C568]/50" />
            <span className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t border-r border-[#E8C568]/50" />
            <span className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b border-l border-[#E8C568]/50" />
            <span className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[#E8C568]/50" />

            <Quote className="w-6 h-6 sm:w-7 sm:h-7 text-[#E8C568] mx-auto mb-4 sm:mb-5 opacity-90" />
            <blockquote className="text-xl sm:text-2xl md:text-3xl font-display italic font-normal text-[#FAF5EC] leading-snug max-w-2xl mx-auto">
              &ldquo;True luxury lies in the details. It is the silent language of craftsmanship that speaks to the soul.&rdquo;
            </blockquote>
            <p className="mt-5 text-[11px] font-body uppercase tracking-[0.28em] text-[#E8C568]">
              The Aurum Philosophy
            </p>
          </div>
        </motion.section>

        {/* Heritage & Experience Editorial Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 mb-14 sm:mb-16">
          <motion.article
            {...fadeUp}
            className="rounded-3xl border border-[#A6A493] bg-[#C0BEB0] p-2 shadow-[0_14px_36px_rgba(12,38,27,0.08)]"
          >
            <div className="h-full rounded-2xl border border-[#A6A493]/70 bg-[#D5D3C7] p-6 sm:p-7 md:p-8">
              <div className="inline-flex items-center gap-2 mb-3">
                <span className="w-4 h-px bg-[#9B6200]" />
                <span className="text-[10px] font-body font-semibold uppercase tracking-[0.26em] text-[#9B6200]">
                  Tradition &amp; Integrity
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-medium text-[#0C261B] mb-4">
                Our Heritage
              </h2>
              <p className="text-sm sm:text-[15px] font-body text-[#2C3A33] leading-relaxed mb-4">
                Our journey began with a simple vision: to create jewellery that transcends fleeting trends and becomes a cherished part of your legacy. Each piece reflects the patience and precision of master artisans.
              </p>
              <p className="text-sm sm:text-[15px] font-body text-[#2C3A33] leading-relaxed">
                Rooted in tradition yet embracing modern sensibilities, Aurum sources only fine ethical gemstones and precious metals so every creation is as responsible as it is radiant.
              </p>
            </div>
          </motion.article>

          <motion.article
            {...fadeUp}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.23, 1, 0.32, 1] }}
            className="rounded-3xl border border-[#A6A493] bg-[#C0BEB0] p-2 shadow-[0_14px_36px_rgba(12,38,27,0.08)]"
          >
            <div className="h-full rounded-2xl border border-[#A6A493]/70 bg-[#D5D3C7] p-6 sm:p-7 md:p-8">
              <div className="inline-flex items-center gap-2 mb-3">
                <span className="w-4 h-px bg-[#9B6200]" />
                <span className="text-[10px] font-body font-semibold uppercase tracking-[0.26em] text-[#9B6200]">
                  Modern Concierge
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-medium text-[#0C261B] mb-4">
                The Aurum Experience
              </h2>
              <p className="text-sm sm:text-[15px] font-body text-[#2C3A33] leading-relaxed mb-4">
                We believe choosing jewellery should feel intimate, unhurried, and deeply personal — whether marking a milestone, celebrating love, or discovering an everyday heirloom.
              </p>
              <p className="text-sm sm:text-[15px] font-body text-[#2C3A33] leading-relaxed">
                Our AI-powered discovery platform brings that private salon sensibility online, pairing visual and conversational search to guide you toward designs aligned with your unique style.
              </p>
            </div>
          </motion.article>
        </section>

        {/* Three Pillars */}
        <section className="mb-14 sm:mb-16">
          <motion.div {...fadeUp} className="text-center mb-8 sm:mb-10">
            <p className="text-[11px] font-body font-semibold uppercase tracking-[0.28em] text-[#9B6200] mb-2">
              Signature Standards
            </p>
            <h2 className="text-3xl md:text-4xl font-display font-medium text-[#0C261B]">
              What Defines <span className="gold-text italic font-medium">Every Piece</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PILLARS.map((pillar, i) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.number}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: i * 0.06,
                    ease: [0.23, 1, 0.32, 1],
                  }}
                  className="h-full"
                >
                  <div className="group h-full relative rounded-2xl border border-[#A6A493] hover:border-[#9B6200] bg-[#D5D3C7] p-6 shadow-[0_10px_28px_rgba(12,38,27,0.08)] hover:shadow-[0_20px_42px_rgba(12,38,27,0.14)] transition-[border-color,box-shadow,transform] duration-300 ease-out hover:-translate-y-1">
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#103224] to-[#081A12] border border-[#C99D3E]/50 shadow-[0_8px_18px_rgba(12,38,27,0.2)] flex items-center justify-center transition-transform duration-200 ease-out group-hover:scale-105">
                        <Icon className="w-5 h-5 text-[#E8C568]" />
                      </div>
                      <span className="font-display text-2xl font-medium text-[#9B6200]/75">
                        {pillar.number}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-medium text-[#0C261B] mb-2">
                      {pillar.title}
                    </h3>
                    <div className="h-px w-16 origin-left scale-x-[0.62] bg-[#9B6200]/70 mb-3 group-hover:scale-x-100 transition-transform duration-300 ease-out" />
                    <p className="text-sm font-body text-[#2C3A33] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Closing CTA Band */}
        <motion.section
          {...fadeUp}
          className="rounded-3xl border border-[#A6A493] bg-[#C0BEB0] p-2 shadow-[0_14px_38px_rgba(12,38,27,0.09)]"
        >
          <div className="rounded-2xl border border-[#A6A493]/70 bg-[#D5D3C7] px-6 py-8 sm:px-8 md:px-10 md:py-9 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <p className="text-[10px] font-body font-semibold uppercase tracking-[0.28em] text-[#9B6200] mb-1">
                Begin Your Discovery
              </p>
              <h3 className="text-2xl md:text-3xl font-display font-medium text-[#0C261B]">
                Explore the collection or consult our Concierge.
              </h3>
            </div>
            <div className="flex flex-col sm:flex-row w-full sm:w-auto items-stretch sm:items-center justify-center gap-3 shrink-0">
              <Link
                to="/collection"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full border border-[#0C261B] bg-[#0C261B] hover:bg-[#103224] text-[#FAF5EC] text-xs font-body font-semibold uppercase tracking-[0.16em] transition-[background-color,transform] duration-200 ease-out active:scale-[0.97] shadow-sm whitespace-nowrap"
              >
                Browse Collection
              </Link>
              <Link
                to="/discover"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full skeuo-gold-btn text-xs font-body font-semibold uppercase tracking-[0.16em] whitespace-nowrap"
              >
                Open Concierge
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
