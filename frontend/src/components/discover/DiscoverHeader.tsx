import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Gem,
  ArrowLeft,
  SlidersHorizontal,
  ChevronDown,
  Check,
  Grid2X2,
  Filter,
} from "lucide-react";
import { Link } from "react-router-dom";
import BackendStatusPill from "@/components/BackendStatusPill";

interface DiscoverHeaderProps {
  limit?: number;
  onLimitChange?: (limit: number) => void;
  activeFilterCount?: number;
}

const LIMIT_OPTIONS = [5, 10, 15, 20, 30];

const DiscoverHeader = ({
  limit = 10,
  onLimitChange,
  activeFilterCount = 0,
}: DiscoverHeaderProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
      className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 h-16 flex items-center justify-between backdrop-blur-2xl bg-[#faf5ec]/85 border-b border-[#d6c7ac] shadow-[0_6px_24px_rgba(21,61,57,0.07)]"
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Subtle emerald frosted wash + antique gold bottom hairline */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#153D39]/[0.05] via-transparent to-[#153D39]/[0.04]" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#C99D3E]/60 to-transparent" />

      <div className="relative flex items-center gap-3 sm:gap-4 min-w-0">
        <Link
          to="/"
          className="flex items-center gap-1.5 text-[#153D39]/75 hover:text-[#153D39] transition-colors text-xs font-medium uppercase tracking-[0.16em] group shrink-0"
        >
          <ArrowLeft className="w-4 h-4 text-[#7A5312] transition-transform duration-200 group-hover:-translate-x-0.5" />
          <span className="hidden sm:inline font-body">Home</span>
        </Link>

        <div className="w-px h-5 bg-[#d6c7ac] shrink-0" />

        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-8 h-8 rounded-lg bg-[#153D39] border border-[#C99D3E]/55 flex items-center justify-center shadow-[0_4px_14px_rgba(21,61,57,0.22),inset_0_1px_0_rgba(229,193,105,0.28)] transition-transform duration-200 group-hover:scale-105">
            <Gem className="w-4 h-4 text-[#E5C169]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-xl sm:text-[22px] font-semibold tracking-[0.16em] uppercase text-[#153D39]">
              Aurum
            </span>
            <span className="hidden sm:inline-block text-[9px] font-body font-medium uppercase tracking-[0.24em] text-[#7A5312] border-l border-[#d6c7ac] pl-2">
              Concierge
            </span>
          </div>
        </Link>

        <BackendStatusPill className="hidden md:inline-flex" />
      </div>

      <div className="relative flex items-center gap-2 sm:gap-2.5 shrink-0">
        <AnimatePresence>
          {activeFilterCount > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, x: 6 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9, x: 6 }}
              transition={{ duration: 0.2 }}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#153D39] border border-[#C99D3E]/50 text-[#FCF7EE] text-[11px] font-body font-medium shadow-[0_4px_12px_rgba(21,61,57,0.18)]"
            >
              <Filter className="w-3 h-3 text-[#E5C169]" />
              <span>{activeFilterCount}</span>
              <span className="text-[#FCF7EE]/80 hidden md:inline">
                {activeFilterCount === 1 ? "filter" : "filters"}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <Link
          to="/collection"
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#d6c7ac] bg-[#fffdf9]/85 hover:border-[#b38728] hover:bg-[#153D39]/[0.06] hover:text-[#153D39] text-xs text-[#153D39]/80 font-body transition-all shadow-[0_2px_8px_rgba(21,61,57,0.04)]"
        >
          <Grid2X2 className="w-3.5 h-3.5 text-[#7A5312]" />
          <span>Collections</span>
        </Link>

        {/* Limit Selector */}
        <div className="relative" ref={dropdownRef}>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            className={`
              flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all duration-200 text-xs font-medium cursor-pointer
              ${
                isOpen
                  ? "bg-[#153D39] border-[#C99D3E]/60 text-[#FCF7EE] shadow-[0_6px_16px_rgba(21,61,57,0.22)]"
                  : "bg-[#fffdf9]/85 hover:bg-[#fffdf9] border-[#d6c7ac] text-[#153D39] hover:border-[#b38728] shadow-[0_2px_8px_rgba(21,61,57,0.05)]"
              }
            `}
          >
            <SlidersHorizontal
              className={`w-3.5 h-3.5 transition-colors ${
                isOpen ? "text-[#E5C169]" : "text-[#7A5312]"
              }`}
            />
            <span
              className={`font-body hidden sm:inline transition-colors ${
                isOpen ? "text-[#FCF7EE]/80" : "text-[#6F6254]"
              }`}
            >
              Show:
            </span>
            <span
              className={`font-semibold font-body transition-colors ${
                isOpen ? "text-[#E5C169]" : "text-[#153D39]"
              }`}
            >
              {limit}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                isOpen ? "rotate-180 text-[#E5C169]" : "text-[#7A5312]"
              }`}
            />
          </motion.button>

          <AnimatePresence>
            {isOpen && (
              <motion.div
                role="listbox"
                aria-label="Display limit"
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 mt-2 w-40 rounded-2xl bg-[#fffdf9]/95 backdrop-blur-2xl border border-[#d6c7ac] shadow-[0_18px_40px_rgba(21,61,57,0.16)] p-1.5 z-50"
              >
                <div className="px-2.5 py-1.5 text-[10px] uppercase font-body font-medium tracking-[0.2em] text-[#7A5312] border-b border-[#e8decb] mb-1">
                  Display Limit
                </div>
                <div className="space-y-0.5">
                  {LIMIT_OPTIONS.map((num) => {
                    const isSelected = num === limit;
                    return (
                      <motion.button
                        key={num}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSelect(num)}
                        className={`
                          w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer text-left font-body
                          ${
                            isSelected
                              ? "bg-[#153D39] text-[#FCF7EE] font-medium border border-[#C99D3E]/45 shadow-sm"
                              : "text-[#172625] hover:bg-[#153D39]/[0.07]"
                          }
                        `}
                      >
                        <span>{num} pieces</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#E5C169]" />}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.header>
  );
};

export default DiscoverHeader;
