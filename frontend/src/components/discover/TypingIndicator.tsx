import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

const DOTS = [
  { color: "bg-[#153D39]", delay: 0 },
  { color: "bg-[#B38728]", delay: 0.16 },
  { color: "bg-[#184440]", delay: 0.32 },
  { color: "bg-[#C99D3E]", delay: 0.48 },
];

const TypingIndicator = () => (
  <motion.div
    className="flex justify-start"
    initial={{ opacity: 0, y: 12, scale: 0.97 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -6, scale: 0.97 }}
    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
  >
    <div className="max-w-[80%]">
      <div className="flex items-center gap-2 mb-1.5">
        <div className="relative w-6 h-6 rounded-full bg-gradient-to-br from-[#153D39] via-[#1c4d48] to-[#133633] border border-[#C99D3E]/55 flex items-center justify-center shadow-[0_4px_14px_rgba(21,61,57,0.22)]">
          <motion.span
            className="absolute inset-0 rounded-full border border-[#E5C169]/60"
            animate={{ scale: [1, 1.38, 1], opacity: [0.65, 0, 0.65] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          />
          <Sparkles className="w-3 h-3 text-[#E5C169]" />
        </div>
        <span className="text-[11px] font-body font-semibold text-[#153D39] tracking-[0.18em] uppercase">
          Aurum AI
        </span>
      </div>

      <div className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#fffdf9]/90 backdrop-blur-xl border border-[#d6c7ac] border-l-[3px] border-l-[#153D39] shadow-[0_8px_22px_rgba(21,61,57,0.07),inset_0_1px_0_rgba(255,255,255,0.95)]">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {DOTS.map((dot, idx) => (
            <motion.span
              key={idx}
              className={`w-2 h-2 rounded-full ${dot.color}`}
              animate={{
                y: [0, -4.5, 0],
                scale: [0.85, 1.12, 0.85],
                opacity: [0.45, 1, 0.45],
              }}
              transition={{
                repeat: Infinity,
                duration: 1.25,
                delay: dot.delay,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
        <span className="text-[11px] font-body text-[#153D39]/70 tracking-wide">
          Curating pieces…
        </span>
      </div>
    </div>
  </motion.div>
);

export default TypingIndicator;
