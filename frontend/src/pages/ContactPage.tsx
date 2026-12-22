import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, Crown, Send, CheckCircle2, MessageSquare } from "lucide-react";
import Navbar from "@/components/Navbar";

const SUPPORTING_LEADERS = [
  {
    name: "KRISHNAPRASTH",
    summary: "Combined Worth > 7 Trillion",
    phone: "+91 91234 56789",
  },
  {
    name: "PRAVEEN",
    summary: "Combined Worth > 7 Trillion",
    phone: "+91 99887 76655",
  },
];

const ContactPage = () => {
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3500);
    setFormData({ name: "", email: "", message: "" });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="relative min-h-screen bg-[#DED7C7] text-[#153d39] overflow-x-hidden">
      {/* Ambient emerald & champagne-gold silk glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-24 right-[-5%] w-[32rem] h-[32rem] rounded-full bg-[#153d39]/[0.09] blur-[125px]" />
        <div className="absolute top-[30%] -left-24 w-[30rem] h-[30rem] rounded-full bg-[#c99d3e]/[0.15] blur-[125px]" />
        <div className="absolute bottom-[-8%] right-[24%] w-[28rem] h-[28rem] rounded-full bg-[#c99d3e]/[0.12] blur-[120px]" />
      </div>

      <Navbar />

      <main className="relative z-10 max-w-5xl mx-auto px-6 pt-32 pb-24">
        {/* Editorial Header */}
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mb-12"
        >
          <div className="inline-flex items-center gap-3 mb-3">
            <span className="h-px w-8 bg-[#c99d3e]/75" />
            <span className="text-[11px] font-body font-semibold uppercase tracking-[0.3em] text-[#7A5312]">
              Private Concierge
            </span>
          </div>
          <h1 className="text-5xl md:text-6xl font-display font-medium text-[#153d39] leading-[1.06] mb-3">
            Contact <span className="gold-text italic font-medium">Us</span>
          </h1>
          <p className="text-sm md:text-[15px] font-body text-[#56615d] max-w-xl leading-relaxed">
            Reach our leadership desk directly or leave a private inquiry below for bespoke guidance and curated appointments.
          </p>

          {/* Double-rule antique gold & emerald editorial divider */}
          <div className="mt-7 flex items-center gap-3">
            <div className="flex-1 space-y-1">
              <div className="h-px bg-gradient-to-r from-[#c99d3e]/70 via-[#d6c7ac] to-transparent" />
              <div className="h-px bg-gradient-to-r from-[#153d39]/25 via-[#d6c7ac]/60 to-transparent" />
            </div>
            <span className="w-2 h-2 rotate-45 bg-[#c99d3e] border border-[#153d39]/30 shrink-0" />
            <div className="flex-1 space-y-1">
              <div className="h-px bg-gradient-to-l from-[#c99d3e]/70 via-[#d6c7ac] to-transparent" />
              <div className="h-px bg-gradient-to-l from-[#153d39]/25 via-[#d6c7ac]/60 to-transparent" />
            </div>
          </div>
        </motion.header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Leadership Column */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 space-y-6"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-4 h-px bg-[#a87a24]" />
              <h2 className="text-2xl font-display font-medium text-[#153d39]">
                Our Leadership
              </h2>
            </div>

            {/* Featured Royal Emerald Velvet Card */}
            <div className="relative rounded-3xl border border-[#c99d3e]/45 bg-gradient-to-br from-[#184440] via-[#153d39] to-[#102e2b] p-1.5 shadow-[0_20px_46px_rgba(21,61,57,0.2)] overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#e8c568]/[0.16] blur-3xl"
              />
              <div className="relative rounded-2xl border border-[#e8c568]/25 p-6">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="text-2xl font-display font-medium text-[#faf5ec] tracking-wide">
                      KAMALESH
                    </h3>
                    <p className="text-[11px] text-[#e8c568] uppercase tracking-[0.22em] font-body mt-0.5">
                      Owner &amp; Visionary
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-[#e8c568]/15 border border-[#e8c568]/40 flex items-center justify-center shrink-0">
                    <Crown className="w-4 h-4 text-[#e8c568]" />
                  </div>
                </div>

                <div className="h-px bg-gradient-to-r from-[#e8c568]/45 to-transparent my-4" />

                <p className="text-sm text-[#e4ece9]/90 leading-relaxed mb-5 font-body">
                  5 Trillion Worth Properties.
                  <br />
                  20 Years of Gold Business Excellence.
                </p>

                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#faf5ec]/10 border border-[#e8c568]/35 text-[#f6dfa0] font-mono text-xs tracking-wide">
                  <Phone className="w-3.5 h-3.5 text-[#e8c568]" />
                  <span>+91 98765 43210</span>
                </div>
              </div>
            </div>

            {/* Supporting Partners */}
            <div className="space-y-4 pt-1">
              <p className="text-[11px] text-[#7A5312] font-body font-semibold uppercase tracking-[0.24em]">
                Accompanied &amp; Supported By
              </p>

              {SUPPORTING_LEADERS.map((leader, idx) => (
                <motion.div
                  key={leader.name}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: 0.16 + idx * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -2 }}
                  className="rounded-2xl border border-[#d6c7ac] border-l-[3px] border-l-[#184440] bg-gradient-to-b from-[#fffdf9]/92 to-[#f6efe3]/88 p-5 shadow-[0_10px_26px_rgba(21,61,57,0.06)] hover:border-[#b38728]/75 hover:border-l-[#153d39] transition-all duration-300 backdrop-blur-xl"
                >
                  <h3 className="text-xl font-display font-medium text-[#153d39] tracking-wide mb-1">
                    {leader.name}
                  </h3>
                  <p className="text-sm text-[#56615d] mb-3.5 font-body">
                    {leader.summary}
                  </p>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f3eadc] border border-[#d6c7ac] text-[#7A5312] font-mono text-xs">
                    <Phone className="w-3 h-3 text-[#7A5312]" />
                    <span>{leader.phone}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Inquiry Form Column */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 rounded-3xl border border-[#d6c7ac] bg-[#faf6ef]/90 p-2 shadow-[0_18px_46px_rgba(21,61,57,0.08)] backdrop-blur-2xl"
          >
            <div className="relative rounded-2xl border border-[#c99d3e]/25 bg-gradient-to-b from-[#fffdf9]/95 to-[#f5ede0]/80 p-7 md:p-9">
              {/* Decorative corner ticks */}
              <span className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t border-l border-[#a87a24]/50" />
              <span className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t border-r border-[#a87a24]/50" />
              <span className="pointer-events-none absolute bottom-3 left-3 w-3.5 h-3.5 border-b border-l border-[#a87a24]/50" />
              <span className="pointer-events-none absolute bottom-3 right-3 w-3.5 h-3.5 border-b border-r border-[#a87a24]/50" />

              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-[10px] font-body font-semibold uppercase tracking-[0.26em] text-[#7A5312] mb-1">
                    Direct Inquiry
                  </p>
                  <h2 className="text-3xl font-display font-medium text-[#153d39]">
                    Get in Touch
                  </h2>
                </div>
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#184440] to-[#123330] border border-[#c99d3e]/45 flex items-center justify-center shrink-0 shadow-[0_8px_18px_rgba(21,61,57,0.16)]">
                  <MessageSquare className="w-5 h-5 text-[#e8c568]" />
                </div>
              </div>

              <div className="h-px bg-gradient-to-r from-[#c99d3e]/50 via-[#d6c7ac] to-transparent mb-6" />

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="name"
                    className="block text-[11px] font-body font-semibold text-[#153d39] mb-2 uppercase tracking-[0.18em]"
                  >
                    Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    id="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full bg-[#EFE8D8] border border-[#d6c7ac] rounded-xl px-4 py-3 text-sm font-body text-[#153d39] placeholder:text-[#8e8270] shadow-[inset_0_1px_3px_rgba(21,61,57,0.04)] focus:outline-none focus:border-[#184440] focus:ring-2 focus:ring-[#c99d3e]/25 transition-all"
                    placeholder="Your full name"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-[11px] font-body font-semibold text-[#153d39] mb-2 uppercase tracking-[0.18em]"
                  >
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    id="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full bg-[#EFE8D8] border border-[#d6c7ac] rounded-xl px-4 py-3 text-sm font-body text-[#153d39] placeholder:text-[#8e8270] shadow-[inset_0_1px_3px_rgba(21,61,57,0.04)] focus:outline-none focus:border-[#184440] focus:ring-2 focus:ring-[#c99d3e]/25 transition-all"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="message"
                    className="block text-[11px] font-body font-semibold text-[#153d39] mb-2 uppercase tracking-[0.18em]"
                  >
                    Message
                  </label>
                  <textarea
                    name="message"
                    id="message"
                    rows={5}
                    value={formData.message}
                    onChange={handleChange}
                    required
                    className="w-full bg-[#EFE8D8] border border-[#d6c7ac] rounded-xl px-4 py-3 text-sm font-body text-[#153d39] placeholder:text-[#8e8270] shadow-[inset_0_1px_3px_rgba(21,61,57,0.04)] focus:outline-none focus:border-[#184440] focus:ring-2 focus:ring-[#c99d3e]/25 transition-all resize-none"
                    placeholder="Share the occasion, preferred metal, or piece you are looking for..."
                  />
                </div>

                <AnimatePresence>
                  {submitted && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#153d39]/[0.08] border border-[#153d39]/25 text-[#153d39] text-xs font-body font-medium"
                      role="status"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#184440] shrink-0" />
                      <span>
                        Thank you — your message has been noted by our concierge desk.
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  type="submit"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  className="w-full py-3.5 rounded-xl skeuo-gold-btn inline-flex items-center justify-center gap-2 text-xs font-body font-semibold uppercase tracking-[0.2em]"
                >
                  {submitted ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Message Sent</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Message</span>
                    </>
                  )}
                </motion.button>
              </form>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
};

export default ContactPage;
