import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

const TypingIndicator = () => (
  <motion.div
    className="flex justify-start"
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -5 }}
    transition={{ duration: 0.4 }}
  >
    <div className="max-w-[70%]">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-6 h-6 rounded-full flex items-center justify-center animate-pulse-gold" style={{ backgroundImage: "var(--gradient-gold)" }}>
          <Sparkles className="w-3 h-3 text-primary-foreground" />
        </div>
        <span className="text-xs font-body text-muted-foreground tracking-wide uppercase">Aurum AI</span>
      </div>
      <div className="flex items-center gap-1.5 px-5 py-4">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-gold/60"
            animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }}
            transition={{ repeat: Infinity, duration: 1.4, delay: i * 0.2 }}
          />
        ))}
      </div>
    </div>
  </motion.div>
);

export default TypingIndicator;
