import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Gem, ArrowLeft, SlidersHorizontal, ChevronDown, Check } from "lucide-react";
import { Link } from "react-router-dom";

interface DiscoverHeaderProps {
  limit?: number;
  onLimitChange?: (limit: number) => void;
}

const LIMIT_OPTIONS = [5, 10, 15, 20, 30, 40];

const DiscoverHeader = ({
  limit = 10,
  onLimitChange,
}: DiscoverHeaderProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (num: number) => {
    setIsOpen(false);
    if (onLimitChange && num !== limit) {
      onLimitChange(num);
    }
  };

  return (
    <motion.header
      className="fixed top-0 left-0 right-0 z-50 px-6 py-3.5 flex items-center justify-between backdrop-blur-2xl bg-background/80 border-b border-white/10 shadow-2xl"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-center gap-4">
        <Link
          to="/"
          className="flex items-center gap-2 text-muted-foreground hover:text-gold transition-colors text-xs font-medium uppercase tracking-wider group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span className="hidden sm:inline font-mono">Home</span>
        </Link>
        <div className="w-px h-5 bg-white/10" />
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gold/10 border border-gold/30 flex items-center justify-center shadow-inner">
            <Gem className="w-4.5 h-4.5 text-gold animate-pulse" />
          </div>
          <span className="font-display text-xl text-ivory tracking-widest uppercase bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
            Aurum
          </span>
        </div>
      </div>

      {/* Custom Luxury Count Selector */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`
            flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border transition-all duration-300 text-xs font-medium cursor-pointer shadow-lg
            ${
              isOpen
                ? "bg-amber-500/15 border-gold/60 text-gold shadow-gold/10"
                : "bg-black/50 hover:bg-black/70 border-white/15 text-zinc-300 hover:border-gold/40 hover:text-gold"
            }
          `}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-gold" />
          <span className="text-zinc-400 font-mono hidden sm:inline">Show:</span>
          <span className="text-gold font-bold font-mono">{limit} items</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-gold/80 transition-transform duration-300 ${
              isOpen ? "rotate-180 text-gold" : ""
            }`}
          />
        </button>

        {/* Custom Glassmorphism Dropdown Menu */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="absolute right-0 mt-2 w-40 rounded-2xl bg-zinc-950/90 backdrop-blur-2xl border border-gold/30 shadow-2xl p-1.5 z-50 overflow-hidden"
              style={{ boxShadow: "0 15px 35px -5px rgba(0, 0, 0, 0.7), 0 0 15px rgba(212, 175, 55, 0.15)" }}
            >
              <div className="px-2.5 py-1.5 text-[10px] uppercase font-mono tracking-widest text-zinc-500 border-b border-white/5 mb-1">
                Display Limit
              </div>
              <div className="space-y-0.5">
                {LIMIT_OPTIONS.map((num) => {
                  const isSelected = num === limit;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleSelect(num)}
                      className={`
                        w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all duration-200 cursor-pointer text-left font-mono
                        ${
                          isSelected
                            ? "bg-amber-500/20 text-gold font-bold border border-gold/30"
                            : "text-zinc-300 hover:bg-white/10 hover:text-white"
                        }
                      `}
                    >
                      <span>{num} items</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-gold" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
};

export default DiscoverHeader;
