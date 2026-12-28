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
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSelect = (num: number) => {
    setIsOpen(false);
    if (onLimitChange && num !== limit) {
      onLimitChange(num);
    }
  };

  return (
    <motion.header
      className="fixed top-0 left-0 right-0 z-50 px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 backdrop-blur-2xl bg-[#C0BEB0]/95 border-b border-[#0C261B]/25 shadow-[0_6px_24px_rgba(12,38,27,0.1)]"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
    >
      {/* Subtle amber-gold top & bottom accent hairlines */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-[#0C261B]/35 via-[#9B6200]/75 to-[#0C261B]/35" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#9B6200]/55 to-transparent" />

      <div className="relative flex items-center gap-2.5 sm:gap-4 min-w-0">
        <Link
          to="/"
          aria-label="Back to home"
          className="flex items-center justify-center sm:justify-start gap-1.5 min-w-[36px] min-h-[36px] text-[#0C261B]/75 hover:text-[#0C261B] transition-[color,transform] duration-150 ease-out active:scale-95 text-xs font-medium uppercase tracking-[0.16em] group shrink-0"
        >
          <ArrowLeft className="w-4 h-4 text-[#9B6200] transition-transform duration-200 ease-out group-hover:-translate-x-0.5" />
          <span className="hidden sm:inline font-body">Home</span>
        </Link>

        <div className="w-px h-5 bg-[#0C261B]/25 shrink-0" />

        <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 group">
          <div className="w-8 h-8 rounded-lg bg-[#0C261B] border border-[#C99D3E]/55 flex items-center justify-center shadow-[0_4px_14px_rgba(12,38,27,0.24),inset_0_1px_0_rgba(229,193,105,0.28)] transition-transform duration-200 ease-out group-hover:scale-105 group-active:scale-95">
            <Gem className="w-4 h-4 text-[#E5C169]" />
          </div>
          <span className="font-display text-lg sm:text-[22px] font-semibold tracking-[0.12em] sm:tracking-[0.16em] uppercase text-[#0C261B] leading-none whitespace-nowrap">
            Aurum
          </span>
        </Link>

        <BackendStatusPill className="hidden lg:inline-flex shrink-0" />
      </div>

      {/* Non-crowding status pill strip for tablet (640px–1023px) when backend is offline/degraded */}
      <div className="hidden sm:flex lg:hidden pointer-events-none justify-center absolute inset-x-0 top-full mt-2 px-4">
        <BackendStatusPill className="pointer-events-auto" />
      </div>

      <div className="relative flex items-center gap-2 sm:gap-3 shrink-0">
        <AnimatePresence>
          {activeFilterCount > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92, x: 6 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.92, x: 6 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0C261B] border border-[#C99D3E]/55 text-[#FCF7EE] text-[11px] font-body font-medium shadow-[0_4px_12px_rgba(12,38,27,0.2)] whitespace-nowrap"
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
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-full border border-[#A6A493] bg-[#D5D3C7] hover:border-[#9B6200] hover:bg-[#0C261B] hover:text-[#FAF5EC] text-xs text-[#0C261B] font-body font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-200 ease-out active:scale-[0.97] shadow-sm group"
        >
          <Grid2X2 className="w-3.5 h-3.5 text-[#9B6200] group-hover:text-[#E5C169]" />
          <span>Collections</span>
        </Link>

        {/* Limit Selector */}
        <div className="relative" ref={dropdownRef}>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 450, damping: 32 }}
            onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            className={`
              flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 min-h-[36px] rounded-full border transition-[background-color,border-color,color,box-shadow] duration-200 text-xs font-medium cursor-pointer whitespace-nowrap
              ${
                isOpen
                  ? "bg-[#0C261B] border-[#C99D3E]/60 text-[#FCF7EE] shadow-[0_6px_16px_rgba(12,38,27,0.24)]"
                  : "bg-[#D5D3C7] hover:bg-[#CBC9BC] border-[#A6A493] text-[#0C261B] hover:border-[#9B6200] shadow-sm"
              }
            `}
          >
            <SlidersHorizontal
              className={`w-3.5 h-3.5 transition-colors ${
                isOpen ? "text-[#E5C169]" : "text-[#9B6200]"
              }`}
            />
            <span
              className={`font-body hidden sm:inline transition-colors ${
                isOpen ? "text-[#FCF7EE]/80" : "text-[#3B4842]"
              }`}
            >
              Show:
            </span>
            <span
              className={`font-semibold font-body transition-colors ${
                isOpen ? "text-[#E5C169]" : "text-[#0C261B]"
              }`}
            >
              {limit}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ease-out ${
                isOpen ? "rotate-180 text-[#E5C169]" : "text-[#9B6200]"
              }`}
            />
          </motion.button>

          <AnimatePresence>
            {isOpen && (
              <motion.div
                role="listbox"
                aria-label="Display limit"
                initial={{ opacity: 0, y: 6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                className="absolute right-0 mt-2 w-40 origin-top-right rounded-2xl bg-[#D5D3C7] backdrop-blur-2xl border border-[#A6A493] shadow-[0_18px_40px_rgba(12,38,27,0.2)] p-1.5 z-50"
              >
                <div className="px-2.5 py-1.5 text-[10px] uppercase font-body font-semibold tracking-[0.2em] text-[#9B6200] border-b border-[#A6A493]/70 mb-1">
                  Display Limit
                </div>
                <div className="space-y-0.5">
                  {LIMIT_OPTIONS.map((num) => {
                    const isSelected = num === limit;
                    return (
                      <button
                        key={num}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelect(num)}
                        className={`
                          w-full flex items-center justify-between px-3 py-2 min-h-[36px] rounded-xl text-xs transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98] cursor-pointer text-left font-body
                          ${
                            isSelected
                              ? "bg-[#0C261B] text-[#FCF7EE] font-medium border border-[#C99D3E]/45 shadow-sm"
                              : "text-[#0C261B] hover:bg-[#0C261B]/[0.09]"
                          }
                        `}
                      >
                        <span>{num} pieces</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#E5C169]" />}
                      </button>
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
