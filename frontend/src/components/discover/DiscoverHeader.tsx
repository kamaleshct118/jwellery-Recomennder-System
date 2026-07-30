import { motion } from "framer-motion";
import { Gem, ArrowLeft, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";

interface DiscoverHeaderProps {
  limit?: number;
  onLimitChange?: (limit: number) => void;
}

const DiscoverHeader = ({
  limit = 10,
  onLimitChange,
}: DiscoverHeaderProps) => (
  <motion.header
    className="fixed top-0 left-0 right-0 z-50 px-6 py-3 flex items-center justify-between backdrop-blur-xl bg-background/85 border-b border-white/10 shadow-2xl"
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
  >
    <div className="flex items-center gap-4">
      <Link
        to="/"
        className="flex items-center gap-1.5 text-muted-foreground hover:text-gold-light transition-colors text-sm font-body"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="hidden sm:inline">Home</span>
      </Link>
      <div className="w-px h-5 bg-border/30" />
      <div className="flex items-center gap-2">
        <Gem className="w-5 h-5 text-gold" />
        <span className="font-display text-xl text-ivory tracking-wide">Aurum</span>
      </div>
    </div>

    {/* Right Controls: Count Selector */}
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-xl border border-white/10 text-xs shadow-md">
        <SlidersHorizontal className="w-3.5 h-3.5 text-gold" />
        <span className="text-muted-foreground font-medium hidden sm:inline">Show:</span>
        <select
          value={limit}
          onChange={(e) => onLimitChange && onLimitChange(Number(e.target.value))}
          className="bg-transparent text-gold font-bold outline-none cursor-pointer text-xs"
        >
          {[5, 10, 15, 20, 30, 40, 50].map((num) => (
            <option key={num} value={num} className="bg-neutral-900 text-white">
              {num} items
            </option>
          ))}
        </select>
      </div>
    </div>
  </motion.header>
);

export default DiscoverHeader;
