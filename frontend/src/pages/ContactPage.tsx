import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  Send,
  CheckCircle2,
  MessageSquare,
  Compass,
  Grid2X2,
  ChevronDown,
  Copy,
  Check,
  ArrowUpRight,
  Clock,
  ShieldCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";

const INQUIRY_TOPICS = [
  "Bridal Styling",
  "Gift Recommendation",
  "Catalog Question",
  "Technical Feedback",
  "Collaboration",
];

const QUICK_FAQS = [
  {
    q: "How does image & sketch search work?",
    a: "Upload or paste any jewellery photo or rough sketch in the Discover page. Our FashionSigLIP vision encoder + Gemini intent gateway matches silhouettes, motifs, metals, and stones against the catalog.",
  },
  {
    q: "Can I filter by metal, stone, and occasion together?",
    a: "Yes — open Refine Selection in Discover or Collections to combine category, metal, stone, and occasion filters. If a combination is too strict, Aurum gracefully broadens the least critical filter.",
  },
  {
    q: "Does this form actually email a backend?",
    a: "This is an interactive prototype concierge desk — submitting saves a formatted confirmation brief right here so you can copy and email it directly to the project owner with one click.",
  },
];

const CONTACT_EMAIL = "vkamalesh2006@gmail.com";

const ContactPage = () => {
  const [topic, setTopic] = useState(INQUIRY_TOPICS[0]);
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [submittedBrief, setSubmittedBrief] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formData.name.trim();
    const cleanEmail = formData.email.trim();
    const cleanMsg = formData.message.trim();
    if (!cleanName || !cleanEmail || !cleanMsg) return;
    const brief = [
      `Subject: [Aurum — ${topic}] from ${cleanName}`,
      `Reply-to: ${cleanEmail}`,
      "",
      cleanMsg,
    ].join("\n");
    setSubmittedBrief(brief);
    setCopiedBrief(false);
  };

  const handleReset = () => {
    setSubmittedBrief(null);
    setFormData({ name: "", email: "", message: "" });
    setTopic(INQUIRY_TOPICS[0]);
  };

  const handleCopy = async (text: string, type: "email" | "brief") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "email") {
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 2000);
      } else {
        setCopiedBrief(true);
        setTimeout(() => setCopiedBrief(false), 2000);
      }
    } catch {
      // Clipboard may be unavailable in insecure contexts
    }
  };

  return (
    <div className="relative min-h-screen bg-[#CBC9BC] text-[#0C261B] overflow-x-hidden">
      {/* Subtle ambient washes */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-24 right-[-5%] w-[32rem] h-[32rem] rounded-full bg-[#0C261B]/[0.07] blur-[125px]" />
        <div className="absolute top-[30%] -left-24 w-[30rem] h-[30rem] rounded-full bg-[#9B6200]/[0.09] blur-[125px]" />
      </div>

      <Navbar />

      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 pt-24 sm:pt-32 pb-20 sm:pb-24">
        {/* Editorial Header */}
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          className="mb-10"
        >
          <div className="inline-flex items-center gap-3 mb-3">
            <span className="h-px w-6 sm:w-8 bg-[#9B6200]" />
            <span className="text-[11px] font-body font-semibold uppercase tracking-[0.28em] text-[#9B6200]">
              Support Desk
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-medium text-[#0C261B] leading-[1.06] mb-3">
            Get in <span className="gold-text italic font-medium">Touch</span>
          </h1>
          <p className="text-sm md:text-[15px] font-body text-[#2C3A33] max-w-2xl leading-relaxed">
            Need help finding a piece, have feedback on the matcher, or want to collaborate? Pick a topic to draft an inquiry brief or open the live concierge.
          </p>
          <div className="mt-7 gold-rule" />
        </motion.header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
          {/* Left Column: Direct Actions + Email Card + FAQ */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.23, 1, 0.32, 1] }}
            className="lg:col-span-5 space-y-6 min-w-0"
          >
            {/* Malachite Direct Contact Card */}
            <div className="relative rounded-3xl border border-[#C99D3E]/45 bg-gradient-to-br from-[#103224] via-[#0C261B] to-[#081A12] p-1.5 shadow-[0_20px_46px_rgba(8,26,18,0.28)] overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#E8C568]/[0.15] blur-3xl"
              />
              <div className="relative rounded-2xl border border-[#E8C568]/25 p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] text-[#E8C568] uppercase tracking-[0.26em] font-body font-semibold mb-1">
                      Project Owner
                    </p>
                    <h2 className="text-2xl font-display font-medium text-[#FAF5EC] tracking-wide">
                      Kamalesh V
                    </h2>
                    <p className="text-xs text-[#D7E2DC]/80 font-body mt-0.5">
                      AI Systems &amp; Full-Stack Builder
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#E8C568]/15 border border-[#E8C568]/40 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4 text-[#E8C568]" />
                  </div>
                </div>

                <div className="h-px bg-gradient-to-r from-[#E8C568]/45 to-transparent" />

                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF5EC]/10 border border-[#E8C568]/30 min-w-0">
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-xs font-mono text-[#F6DFA0] hover:underline truncate min-w-0"
                  >
                    {CONTACT_EMAIL}
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy(CONTACT_EMAIL, "email")}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded-lg bg-[#E8C568]/15 hover:bg-[#E8C568]/25 text-[10px] font-body font-semibold uppercase tracking-wider text-[#F6DFA0] transition-[background-color,transform] duration-150 ease-out active:scale-95"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3 h-3" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 pt-1 text-[11px] font-body text-[#D7E2DC]/85">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#E8C568] shrink-0" />
                    <span>Replies within 24h</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#E8C568] shrink-0" />
                    <span>Direct inbox</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Navigation Shortcuts */}
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
              <Link
                to="/discover"
                className="group rounded-2xl border border-[#A6A493] bg-[#D5D3C7] hover:border-[#9B6200] p-4 transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-[#0C261B] flex items-center justify-center">
                    <Compass className="w-4 h-4 text-[#E5C169]" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#9B6200] transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <div>
                  <p className="font-display text-lg font-medium text-[#0C261B] leading-tight">
                    AI Concierge
                  </p>
                  <p className="text-[11px] font-body text-[#3B4842] mt-0.5">
                    Search by text or photo
                  </p>
                </div>
              </Link>

              <Link
                to="/collection"
                className="group rounded-2xl border border-[#A6A493] bg-[#D5D3C7] hover:border-[#9B6200] p-4 transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-[#0C261B] flex items-center justify-center">
                    <Grid2X2 className="w-4 h-4 text-[#E5C169]" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#9B6200] transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <div>
                  <p className="font-display text-lg font-medium text-[#0C261B] leading-tight">
                    Collections
                  </p>
                  <p className="text-[11px] font-body text-[#3B4842] mt-0.5">
                    Browse curated catalog
                  </p>
                </div>
              </Link>
            </div>

            {/* Compact FAQ Accordion */}
            <div className="rounded-2xl border border-[#A6A493] bg-[#D5D3C7] overflow-hidden shadow-sm">
              <div className="px-5 py-3 border-b border-[#A6A493]/75 bg-[#C0BEB0]">
                <p className="text-[11px] font-body font-semibold uppercase tracking-[0.22em] text-[#0C261B]">
                  Quick Answers
                </p>
              </div>
              <div className="divide-y divide-[#A6A493]/60">
                {QUICK_FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full px-5 py-3.5 min-h-[44px] flex items-center justify-between gap-3 text-left hover:bg-[#C0BEB0]/50 transition-colors duration-150"
                      >
                        <span className="text-xs font-body font-semibold text-[#0C261B]">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#9B6200] shrink-0 transition-transform duration-200 ease-out ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="px-5 pb-4 text-xs font-body text-[#2C3A33] leading-relaxed">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.section>

          {/* Right Column: Interactive Inquiry Builder */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
            className="lg:col-span-7 min-w-0 rounded-3xl border border-[#A6A493] bg-[#C0BEB0] p-2 shadow-[0_18px_46px_rgba(12,38,27,0.1)]"
          >
            <div className="relative rounded-2xl border border-[#A6A493]/75 bg-[#D5D3C7] p-5 sm:p-8">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <p className="text-[10px] font-body font-semibold uppercase tracking-[0.26em] text-[#9B6200] mb-1">
                    Structured Brief
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-display font-medium text-[#0C261B]">
                    Send an Inquiry
                  </h2>
                </div>
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#103224] to-[#081A12] border border-[#C99D3E]/50 flex items-center justify-center shrink-0 shadow-sm">
                  <MessageSquare className="w-5 h-5 text-[#E8C568]" />
                </div>
              </div>

              <div className="gold-rule mb-6" />

              {submittedBrief ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                  className="space-y-4"
                >
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-[#0C261B] text-[#FAF5EC] border border-[#C99D3E]/50">
                    <CheckCircle2 className="w-5 h-5 text-[#E8C568] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-body font-semibold">
                        Inquiry brief ready
                      </p>
                      <p className="text-xs font-body text-[#D7E2DC]/85 mt-0.5 break-words">
                        Copy the brief below or open your mail client directly to send it to {CONTACT_EMAIL}.
                      </p>
                    </div>
                  </div>

                  <pre className="whitespace-pre-wrap break-words rounded-xl bg-[#C0BEB0] border border-[#A6A493] p-4 text-xs font-mono text-[#0C261B] leading-relaxed">
                    {submittedBrief}
                  </pre>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <a
                      href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
                        `[Aurum — ${topic}] from ${formData.name.trim()}`
                      )}&body=${encodeURIComponent(formData.message.trim())}`}
                      className="flex-1 py-3 min-h-[44px] rounded-full skeuo-gold-btn inline-flex items-center justify-center gap-2 text-xs font-body font-semibold uppercase tracking-[0.16em]"
                    >
                      <Mail className="w-4 h-4" />
                      Open Email Client
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(submittedBrief, "brief")}
                      className="flex-1 py-3 min-h-[44px] rounded-full border border-[#0C261B] bg-[#0C261B] hover:bg-[#103224] text-[#FAF5EC] inline-flex items-center justify-center gap-2 text-xs font-body font-semibold uppercase tracking-[0.16em] transition-[background-color,transform] duration-200 ease-out active:scale-[0.97]"
                    >
                      {copiedBrief ? (
                        <>
                          <Check className="w-4 h-4 text-[#E8C568]" /> Copied Brief
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 text-[#E8C568]" /> Copy Brief
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full py-2.5 min-h-[40px] text-xs font-body font-medium text-[#0C261B]/75 hover:text-[#9B6200] transition-colors"
                  >
                    Draft another message
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Topic Selector Pills */}
                  <div>
                    <span className="block text-[11px] font-body font-semibold text-[#0C261B] mb-2.5 uppercase tracking-[0.18em]">
                      Topic
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {INQUIRY_TOPICS.map((t) => {
                        const active = topic === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTopic(t)}
                            className={`px-3.5 py-2 min-h-[36px] rounded-full text-xs font-body font-medium border transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] ${
                              active
                                ? "bg-[#0C261B] text-[#FAF5EC] border-[#C99D3E]/60 shadow-sm"
                                : "bg-[#C0BEB0] text-[#0C261B] border-[#A6A493] hover:border-[#9B6200]"
                            }`}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="name"
                        className="block text-[11px] font-body font-semibold text-[#0C261B] mb-2 uppercase tracking-[0.18em]"
                      >
                        Name
                      </label>
                      <input
                        type="text"
                        name="name"
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                        maxLength={80}
                        className="w-full bg-[#C0BEB0] border border-[#A6A493] rounded-xl px-4 py-3 text-base sm:text-sm font-body text-[#0C261B] placeholder:text-[#424C46]/80 focus:outline-none focus:border-[#0C261B] focus:ring-2 focus:ring-[#9B6200]/25 transition-[border-color,box-shadow] duration-150"
                        placeholder="Your full name"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="block text-[11px] font-body font-semibold text-[#0C261B] mb-2 uppercase tracking-[0.18em]"
                      >
                        Email
                      </label>
                      <input
                        type="email"
                        name="email"
                        id="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                        maxLength={120}
                        className="w-full bg-[#C0BEB0] border border-[#A6A493] rounded-xl px-4 py-3 text-base sm:text-sm font-body text-[#0C261B] placeholder:text-[#424C46]/80 focus:outline-none focus:border-[#0C261B] focus:ring-2 focus:ring-[#9B6200]/25 transition-[border-color,box-shadow] duration-150"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="message"
                      className="block text-[11px] font-body font-semibold text-[#0C261B] mb-2 uppercase tracking-[0.18em]"
                    >
                      Message
                    </label>
                    <textarea
                      name="message"
                      id="message"
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      required
                      maxLength={1500}
                      className="w-full bg-[#C0BEB0] border border-[#A6A493] rounded-xl px-4 py-3 text-base sm:text-sm font-body text-[#0C261B] placeholder:text-[#424C46]/80 focus:outline-none focus:border-[#0C261B] focus:ring-2 focus:ring-[#9B6200]/25 transition-[border-color,box-shadow] duration-150 resize-none"
                      placeholder="Share your occasion, preferred metal or stone, or question about Aurum..."
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 min-h-[46px] rounded-full skeuo-gold-btn inline-flex items-center justify-center gap-2 text-xs font-body font-semibold uppercase tracking-[0.2em]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Prepare Inquiry Brief</span>
                  </button>
                </form>
              )}
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
};

export default ContactPage;
