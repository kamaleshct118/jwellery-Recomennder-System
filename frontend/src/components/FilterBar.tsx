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
    <div className="relative z-20 w-full rounded-2xl border border-[#C9B99B] bg-[#EFE8D8] shadow-[0_8px_22px_rgba(21,61,57,0.08)]">
      {/* Delicate royal-emerald top accent rule */}
      <div className="pointer-events-none h-px w-full rounded-t-2xl bg-gradient-to-r from-transparent via-[#1B4742]/55 to-transparent" />

      {/* Header / Toggle Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-2 text-xs font-body font-medium uppercase tracking-[0.18em] text-[#153D39] hover:text-[#7A5312] transition-colors rounded-lg px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4742]/40"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#7A5312]" />
          <span>Refine Selection</span>
          {hasActiveFilters && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#1B4742] border border-[#C99D3E]/55 text-[10px] text-[#F6F0E3] font-semibold">
              {activeEntries.length}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#7A5312] transition-transform duration-200 ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>

        <div className="flex items-center gap-3">
          {typeof totalShowing === "number" && (
            <span className="text-xs text-[#153D39]/75 font-body">
              <span className="font-semibold text-[#153D39]">{totalShowing}</span>{" "}
              {totalShowing === 1 ? "piece" : "pieces"}
            </span>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 text-[11px] font-body font-medium text-[#1B4742] hover:text-[#7A5312] transition-colors disabled:opacity-40"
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
            <div className="flex flex-wrap gap-2 px-4 pb-3 border-t border-[#1B4742]/15 pt-2.5">
              {activeEntries.map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateField(entry.key, "All")}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-body bg-[#1B4742] border border-[#C99D3E]/45 text-[#F6F0E3] hover:bg-[#143733] transition-colors disabled:opacity-40 shadow-sm"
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
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-[#1B4742]/15"
            style={{ overflow: expanded ? "visible" : "hidden" }}
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 p-4">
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
  const containerRef = useRef<HTMLDivElement>(null);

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
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 ${className}`}>
      <span className="text-[10px] uppercase tracking-[0.2em] text-[#153D39]/75 font-body font-medium">
        {label}
      </span>

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`h-9 w-full flex items-center justify-between gap-2 rounded-xl px-3 text-xs font-body font-medium transition-all disabled:opacity-40 cursor-pointer border ${
          open
            ? "bg-[#E5DCC9] border-[#1B4742] text-[#153D39] ring-2 ring-[#1B4742]/15"
            : "bg-[#E5DCC9] border-[#1B4742]/25 hover:border-[#1B4742]/50 text-[#153D39]"
        }`}
      >
        <span className="truncate">{selected?.label || value}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#1B4742] shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-56 overflow-y-auto scrollbar-luxury rounded-xl bg-[#EFE8D8] border border-[#1B4742]/30 shadow-[0_14px_32px_rgba(21,61,57,0.18)] p-1.5 space-y-0.5"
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
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-body text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#1B4742] text-[#F6F0E3] font-medium"
                        : "text-[#153D39] hover:bg-[#1B4742]/10"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {typeof opt.count === "number" && opt.value !== "All" && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                            isSelected
                              ? "bg-[#E8C978]/20 text-[#F2D995]"
                              : "bg-[#1B4742]/10 text-[#153D39]/75"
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
