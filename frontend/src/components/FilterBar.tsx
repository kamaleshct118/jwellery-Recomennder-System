import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SlidersHorizontal, X, RotateCcw, ChevronDown, Check } from "lucide-react";
import {
  FilterOption,
  FiltersResponse,
  SearchFilters,
  formatCategoryLabel,
} from "@/services/api";

interface FilterBarProps {
  filters: SearchFilters;
  options: FiltersResponse;
  onChange: (next: SearchFilters) => void;
  onReset: () => void;
  limitOptions?: number[];
  totalShowing?: number;
  compact?: boolean;
  disabled?: boolean;
}

const DEFAULT_LIMITS = [5, 10, 15, 20, 30];

const FilterBar = ({
  filters,
  options,
  onChange,
  onReset,
  limitOptions = DEFAULT_LIMITS,
  totalShowing,
  compact = false,
  disabled = false,
}: FilterBarProps) => {
  const [expanded, setExpanded] = useState(!compact);
  const [overflowVisible, setOverflowVisible] = useState(!compact);
  const expandedRef = useRef(!compact);

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      expandedRef.current = next;
      if (!next) {
        setOverflowVisible(false);
      }
      return next;
    });
  };

  const activeEntries: { key: keyof SearchFilters; label: string; value: string }[] = [];
  if (filters.category && filters.category !== "All") {
    activeEntries.push({
      key: "category",
      label: "Category",
      value: formatCategoryLabel(filters.category),
    });
  }
  if (filters.metal && filters.metal !== "All") {
    activeEntries.push({
      key: "metal",
      label: "Metal",
      value: filters.metal.replace(/_/g, " "),
    });
  }
  if (filters.stone && filters.stone !== "All") {
    activeEntries.push({
      key: "stone",
      label: "Stone",
      value: filters.stone.replace(/_/g, " "),
    });
  }
  if (filters.occasion && filters.occasion !== "All") {
    activeEntries.push({
      key: "occasion",
      label: "Occasion",
      value: filters.occasion.replace(/_/g, " "),
    });
  }

  const hasActiveFilters = activeEntries.length > 0;

  const updateField = (key: keyof SearchFilters, value: string | number) => {
    onChange({
      ...filters,
      [key]: value,
    });
  };

  const resultOptions: FilterOption[] = limitOptions.map((num) => ({
    value: String(num),
    label: `${num} pieces`,
  }));

  return (
    <div className="relative z-20 w-full rounded-2xl border border-[#A6A493] bg-[#D5D3C7] shadow-[0_8px_22px_rgba(12,38,27,0.08)]">
      {/* Delicate malachite top accent rule */}
      <div className="pointer-events-none h-px w-full rounded-t-2xl bg-gradient-to-r from-transparent via-[#0C261B]/55 to-transparent" />

      {/* Header / Toggle Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={toggleExpanded}
          aria-expanded={expanded}
          className="inline-flex items-center gap-2 min-h-[36px] text-xs font-body font-semibold uppercase tracking-[0.18em] text-[#0C261B] hover:text-[#9B6200] active:scale-[0.98] transition-[color,transform] duration-150 rounded-lg px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0C261B]/40"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#9B6200]" />
          <span>Refine Selection</span>
          {hasActiveFilters && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#0C261B] border border-[#C99D3E]/55 text-[10px] text-[#F6F0E3] font-semibold">
              {activeEntries.length}
            </span>
          )}
          <ChevronDown
            style={{ transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
            className={`w-3.5 h-3.5 text-[#9B6200] transition-transform duration-200 ease-out ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>

        <div className="flex items-center gap-3">
          {typeof totalShowing === "number" && (
            <span className="text-xs text-[#0C261B]/75 font-body">
              <span className="font-semibold text-[#0C261B]">{totalShowing}</span>{" "}
              {totalShowing === 1 ? "piece" : "pieces"}
            </span>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 text-[11px] font-body font-medium text-[#0C261B] hover:text-[#9B6200] transition-colors disabled:opacity-40"
            >
              <RotateCcw className="w-3 h-3" />
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Active Filter Chips */}
      <AnimatePresence initial={false}>
        {hasActiveFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-2 px-4 pb-3 border-t border-[#0C261B]/15 pt-2.5">
              {activeEntries.map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateField(entry.key, "All")}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-body bg-[#0C261B] border border-[#C99D3E]/45 text-[#F6F0E3] hover:bg-[#081A12] transition-colors disabled:opacity-40 shadow-sm"
                >
                  <span className="text-[#E8C978]">{entry.label}:</span>
                  <span className="capitalize">{entry.value}</span>
                  <X className="w-3 h-3 text-[#E8C978]" />
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Luxury Dropdown Grid */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onAnimationStart={() => {
              if (!expandedRef.current) setOverflowVisible(false);
            }}
            onAnimationComplete={() => {
              if (expandedRef.current) setOverflowVisible(true);
            }}
            className="border-t border-[#0C261B]/15"
            style={{ overflow: overflowVisible ? "visible" : "hidden" }}
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 p-3.5 sm:p-4">
              <LuxuryDropdown
                label="Category"
                value={filters.category || "All"}
                options={options.categories}
                onChange={(val) => updateField("category", val)}
                disabled={disabled}
              />
              <LuxuryDropdown
                label="Metal"
                value={filters.metal || "All"}
                options={options.metals}
                onChange={(val) => updateField("metal", val)}
                disabled={disabled}
              />
              <LuxuryDropdown
                label="Stone"
                value={filters.stone || "All"}
                options={options.stones}
                onChange={(val) => updateField("stone", val)}
                disabled={disabled}
              />
              <LuxuryDropdown
                label="Occasion"
                value={filters.occasion || "All"}
                options={options.occasions}
                onChange={(val) => updateField("occasion", val)}
                disabled={disabled}
              />
              <LuxuryDropdown
                label="Results"
                value={String(filters.limit ?? limitOptions[1] ?? 10)}
                options={resultOptions}
                onChange={(val) => updateField("limit", Number(val))}
                disabled={disabled}
                className="col-span-2 sm:col-span-1"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface LuxuryDropdownProps {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

const LuxuryDropdown = ({
  label,
  value,
  options,
  onChange,
  disabled,
  className = "",
}: LuxuryDropdownProps) => {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next && containerRef.current && typeof window !== "undefined") {
        const rect = containerRef.current.getBoundingClientRect();
        const estimatedMenuWidth = Math.max(rect.width, 180);
        setAlignRight(rect.left + estimatedMenuWidth > window.innerWidth - 16);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const selected = options.find((opt) => opt.value === value) || options[0];

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 min-w-0 ${className}`}>
      <span className="text-[10px] uppercase tracking-[0.2em] text-[#0C261B]/75 font-body font-semibold">
        {label}
      </span>

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleOpen}
        className={`h-10 sm:h-9 w-full flex items-center justify-between gap-2 rounded-xl px-3 text-xs font-body font-medium transition-[background-color,border-color,color,box-shadow] duration-150 disabled:opacity-40 cursor-pointer border ${
          open
            ? "bg-[#C0BEB0] border-[#0C261B] text-[#0C261B] ring-2 ring-[#0C261B]/15"
            : "bg-[#C0BEB0] border-[#A6A493] hover:border-[#9B6200] text-[#0C261B]"
        }`}
      >
        <span className="truncate">{selected?.label || value}</span>
        <ChevronDown
          style={{ transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
          className={`w-3.5 h-3.5 text-[#0C261B] shrink-0 transition-transform duration-200 ease-out ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            style={{ transformOrigin: alignRight ? "top right" : "top left" }}
            className={`absolute top-full mt-1.5 z-50 min-w-full w-max max-w-[calc(100vw-2rem)] max-h-56 overflow-y-auto scrollbar-luxury rounded-xl bg-[#D5D3C7] border border-[#0C261B]/35 shadow-[0_14px_32px_rgba(12,38,27,0.2)] p-1.5 space-y-0.5 ${
              alignRight ? "right-0" : "left-0"
            }`}
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li key={opt.value} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      if (opt.value !== value) onChange(opt.value);
                    }}
                    className={`w-full min-h-[38px] flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-body text-left transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? "bg-[#0C261B] text-[#F6F0E3] font-medium"
                        : "text-[#0C261B] hover:bg-[#0C261B]/10"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {typeof opt.count === "number" && opt.value !== "All" && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                            isSelected
                              ? "bg-[#E8C978]/20 text-[#F2D995]"
                              : "bg-[#0C261B]/10 text-[#0C261B]/80"
                          }`}
                        >
                          {opt.count}
                        </span>
                      )}
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#E8C978]" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FilterBar;
