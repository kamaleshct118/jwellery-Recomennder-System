import { motion } from "framer-motion";
import { Gem } from "lucide-react";

const DOTS = [
  { color: "bg-[#0C261B]", delay: 0 },
  { color: "bg-[#9B6200]", delay: 0.16 },
  { color: "bg-[#103224]", delay: 0.32 },
  { color: "bg-[#B8760A]", delay: 0.48 },
];

const TypingIndicator = () => (
  <motion.div
    className="flex justify-start"
    initial={{ opacity: 0, y: 10, scale: 0.97 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -6, scale: 0.97 }}
    transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
  >
    <div className="max-w-[85%]">
      <div className="flex items-center gap-2 mb-1.5">
        <div className="relative w-6 h-6 rounded-full bg-gradient-to-br from-[#0C261B] via-[#103224] to-[#081A12] border border-[#C99D3E]/55 flex items-center justify-center shadow-[0_4px_14px_rgba(12,38,27,0.24)]">
          <motion.span
            className="absolute inset-0 rounded-full border border-[#E5C169]/60"
            animate={{
              transform: ["scale(1)", "scale(1.36)", "scale(1)"],
              opacity: [0.65, 0, 0.65],
            }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          />
          <Gem className="w-3 h-3 text-[#E5C169]" />
        </div>
        <span className="text-[11px] font-body font-semibold text-[#0C261B] tracking-[0.18em] uppercase">
          Aurum AI
        </span>
      </div>

      <div className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#D5D3C7] border border-[#A6A493] border-l-[3px] border-l-[#0C261B] shadow-[0_8px_22px_rgba(12,38,27,0.08)]">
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
        <span className="text-[11px] font-body text-[#0C261B]/80 tracking-wide">
          Curating pieces…
        </span>
      </div>
    </div>
  </motion.div>
);

export default TypingIndicator;
