import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  RefreshCw,
  MessageSquare,
  LayoutGrid,
  Sparkles,
  Gem,
  PanelRightClose,
  PanelRightOpen,
  Maximize2,
  Minimize2,
  RotateCcw,
} from "lucide-react";
import DiscoverHeader from "@/components/discover/DiscoverHeader";
import ChatMessage, { Message } from "@/components/discover/ChatMessage";
import ChatInput from "@/components/discover/ChatInput";
import TypingIndicator from "@/components/discover/TypingIndicator";
import FilterBar from "@/components/FilterBar";
import ProductModal from "@/components/ProductModal";
import { JewelleryItem } from "@/data/mockJewellery";
import {
  ApiError,
  FALLBACK_FILTERS,
  FiltersResponse,
  SearchFilters,
  formatCategoryLabel,
  getFilters,
  getMatchBadgeLabel,
  searchJewellery,
} from "@/services/api";

const DEFAULT_FILTERS: SearchFilters = {
  category: "All",
  metal: "All",
  stone: "All",
  occasion: "All",
  limit: 10,
};

const QUICK_REFINEMENTS: Array<{
  label: string;
  field: keyof SearchFilters;
  value: string;
}> = [
  { label: "Rose Gold", field: "metal", value: "rose_gold" },
  { label: "White Gold", field: "metal", value: "white_gold" },
  { label: "Diamond", field: "stone", value: "diamond" },
  { label: "Bridal", field: "occasion", value: "bridal" },
  { label: "Office Wear", field: "occasion", value: "office" },
];

const WELCOME_SUGGESTIONS = [
  "Minimalist gold ring for daily wear",
  "Bridal diamond choker necklace",
  "Rose gold pendant for gifting",
];

const formatModeLabel = (intentInfo: any): string | null => {
  if (!intentInfo) return null;
  if (intentInfo.gemini_failed) return "Local Fallback";
  switch (intentInfo.image_kind) {
    case "sketch":
      return "Sketch Mode";
    case "photo":
      return "Photo Search";
    case "text_only":
      return intentInfo.input_type === "text_only" &&
        intentInfo.reasoning?.toLowerCase().includes("ocr")
        ? "Text Extracted"
        : null;
    default:
      return null;
  }
};

const DiscoverPage = () => {
  const [searchParams] = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [latestResults, setLatestResults] = useState<JewelleryItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<JewelleryItem | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [relaxedNotice, setRelaxedNotice] = useState<string | null>(null);
  const [searchModeBadge, setSearchModeBadge] = useState<string | null>(null);
  const [filterOptions, setFilterOptions] = useState<FiltersResponse>(FALLBACK_FILTERS);
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [activeQuery, setActiveQuery] = useState<{ text: string; image?: File | null }>({
    text: "",
  });
  const [mobileTab, setMobileTab] = useState<"results" | "chat">("chat");
  const [sidebarMode, setSidebarMode] = useState<"normal" | "expanded" | "collapsed">("normal");
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleResetChat = useCallback(() => {
    sessionStorage.removeItem("aurum_chat_history");
    setLatestResults([]);
    setHasSearched(false);
    setSearchError(null);
    setRelaxedNotice(null);
    setSearchModeBadge(null);
    setActiveQuery({ text: "", image: null });
    setFilters(DEFAULT_FILTERS);
    setSidebarMode("normal");
    setMobileTab("chat");
    setMessages([
      {
        id: `ai-welcome-${Date.now()}`,
        role: "ai",
        text: "Welcome to Aurum. Describe a piece, upload a photo or sketch, or refine by metal, stone, and occasion — I'll curate matching pieces from our collection.",
      },
    ]);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.category && filters.category !== "All") count += 1;
    if (filters.metal && filters.metal !== "All") count += 1;
    if (filters.stone && filters.stone !== "All") count += 1;
    if (filters.occasion && filters.occasion !== "All") count += 1;
    return count;
  }, [filters.category, filters.metal, filters.stone, filters.occasion]);

  const filterKey = useMemo(
    () =>
      `${filters.category}|${filters.metal}|${filters.stone}|${filters.occasion}|${filters.limit}`,
    [filters.category, filters.metal, filters.stone, filters.occasion, filters.limit]
  );

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
  }, []);

  // Load filter options from backend on mount
  useEffect(() => {
    let mounted = true;
    getFilters()
      .then((res) => {
        if (mounted) setFilterOptions(res);
      })
      .catch(() => {
        // Keep FALLBACK_FILTERS quietly; backend status pill + search error state handle outages
      });
    return () => {
      mounted = false;
    };
  }, []);

  const executeSearch = useCallback(
    async (
      query: string,
      image: File | null | undefined,
      activeFilters: SearchFilters,
      options: { appendMessage?: boolean } = { appendMessage: true }
    ) => {
      setIsTyping(true);
      setHasSearched(true);
      setSearchError(null);
      if (options.appendMessage) {
        setMobileTab("results");
      }
      scrollToBottom();

      try {
        const response = await searchJewellery(query, image ?? null, activeFilters);
        setLatestResults(response.items || []);
        const relaxed = response.applied_filters?.relaxed;
        setRelaxedNotice(
          typeof relaxed === "string" && relaxed.trim()
            ? relaxed
                .split(",")
                .map((f) => f.trim().replace(/_/g, " "))
                .filter(Boolean)
                .join(", ")
            : null
        );
        setSearchModeBadge(formatModeLabel(response.intent_info));

        if (options.appendMessage) {
          const aiMsg: Message = {
            id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            role: "ai",
            text:
              response.text ||
              (response.items.length > 0
                ? `Found ${response.items.length} curated pieces matching your request.`
                : "No pieces matched those filters. Try broadening your selection."),
            items: response.items || [],
          };
          setMessages((prev) => [...prev, aiMsg]);
        }
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.userMessage
            : "Unable to complete your search right now. Please try again.";
        setSearchError(msg);
        if (options.appendMessage) {
          setMessages((prev) => [
            ...prev,
            {
              id: `ai-error-${Date.now()}`,
              role: "ai",
              text: msg,
              isError: true,
            },
          ]);
        }
      } finally {
        setIsTyping(false);
        scrollToBottom();
      }
    },
    [scrollToBottom]
  );

  // Persist text-only message history to session storage
  useEffect(() => {
    if (messages.length > 0) {
      try {
        sessionStorage.setItem("aurum_chat_history", JSON.stringify(messages));
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [messages]);

  // Initialize from URL query param or saved session history
  useEffect(() => {
    if (hasInitialized) return;
    setHasInitialized(true);

    const initialQuery = searchParams.get("q");
    const initialCategory = searchParams.get("category") || "All";
    const initialFilters: SearchFilters = {
      ...DEFAULT_FILTERS,
      category: initialCategory,
    };

    if (initialQuery) {
      sessionStorage.removeItem("aurum_chat_history");
      setFilters(initialFilters);
      setActiveQuery({ text: initialQuery, image: null });
      setMessages([{ id: "user-0", role: "user", text: initialQuery }]);
      setHasSearched(true);
      setMobileTab("results");
      executeSearch(initialQuery, null, initialFilters, { appendMessage: true });
    } else {
      const savedMessages = sessionStorage.getItem("aurum_chat_history");
      if (savedMessages) {
        try {
          const parsed = JSON.parse(savedMessages);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
            const didSearch = parsed.length > 1;
            setHasSearched(didSearch);
            const lastResultMsg = [...parsed]
              .reverse()
              .find((m: Message) => m.items && m.items.length > 0);
            if (lastResultMsg?.items) {
              setLatestResults(lastResultMsg.items);
              setMobileTab("results");
            }
            const lastUserMsg = [...parsed]
              .reverse()
              .find((m: Message) => m.role === "user" && m.text);
            if (lastUserMsg?.text) {
              setActiveQuery({ text: lastUserMsg.text, image: null });
            }
            return;
          }
        } catch {
          // Fall through to welcome message
        }
      }

      setMessages([
        {
          id: "ai-welcome",
          role: "ai",
          text: "Welcome to Aurum. Describe a piece, upload a photo or sketch, or refine by metal, stone, and occasion — I'll curate matching pieces from our collection.",
        },
      ]);
    }
  }, [searchParams, hasInitialized, executeSearch]);

  const handleSend = useCallback(
    (text: string, image?: File | null) => {
      const imageUrl = image ? URL.createObjectURL(image) : undefined;
      setActiveQuery({ text, image });

      const userMsg: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        text: text || (image ? "Find similar pieces to this image" : ""),
        image: imageUrl,
      };

      setMessages((prev) => [...prev, userMsg]);
      executeSearch(text, image ?? null, filters, { appendMessage: true });
    },
    [executeSearch, filters]
  );

  const handleFiltersChange = useCallback(
    (nextFilters: SearchFilters) => {
      setFilters(nextFilters);
      if (hasSearched) {
        const queryToUse = activeQuery.text || (activeQuery.image ? "" : "jewellery");
        executeSearch(queryToUse, activeQuery.image ?? null, nextFilters, {
          appendMessage: false,
        });
      }
    },
    [activeQuery, executeSearch, hasSearched]
  );

  const handleFiltersReset = useCallback(() => {
    const resetFilters: SearchFilters = { ...DEFAULT_FILTERS, limit: filters.limit ?? 10 };
    handleFiltersChange(resetFilters);
  }, [filters.limit, handleFiltersChange]);

  const handleLimitChange = useCallback(
    (newLimit: number) => {
      handleFiltersChange({ ...filters, limit: newLimit });
    },
    [filters, handleFiltersChange]
  );

  const handleRetry = useCallback(() => {
    const queryToUse = activeQuery.text || (activeQuery.image ? "" : "jewellery");
    executeSearch(queryToUse, activeQuery.image ?? null, filters, {
      appendMessage: false,
    });
  }, [activeQuery, executeSearch, filters]);

  const handleViewSimilar = useCallback(
    (item: JewelleryItem) => {
      setSelectedItem(null);
      handleSend(`Find me more pieces like the ${item.name}`, null);
    },
    [handleSend]
  );

  const handleModalNavigate = useCallback(
    (direction: "prev" | "next") => {
      if (!selectedItem || latestResults.length < 2) return;
      const idx = latestResults.findIndex((it) => it.id === selectedItem.id);
      if (idx === -1) return;
      const nextIdx =
        direction === "next"
          ? (idx + 1) % latestResults.length
          : (idx - 1 + latestResults.length) % latestResults.length;
      setSelectedItem(latestResults[nextIdx]);
    },
    [latestResults, selectedItem]
  );

  const gridStateKey =
    isTyping && latestResults.length === 0
      ? "loading"
      : latestResults.length > 0
        ? `results-${filterKey}`
        : "empty";

  return (
    <div className="min-h-screen bg-[#DED7C7] text-[#172625] flex flex-col">
      {/* Layered warm cream silk canvas with soft radial emerald & champagne gold ambient blurs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute -top-44 -left-36 w-[38rem] h-[38rem] rounded-full blur-[120px]"
          style={{ background: "rgba(20, 68, 62, 0.08)" }}
        />
        <div
          className="absolute top-1/4 right-[14%] w-[32rem] h-[32rem] rounded-full blur-[120px]"
          style={{ background: "rgba(198, 155, 58, 0.14)" }}
        />
        <div
          className="absolute -bottom-36 left-1/4 w-[36rem] h-[36rem] rounded-full blur-[120px]"
          style={{ background: "rgba(20, 68, 62, 0.07)" }}
        />
        <div
          className="absolute bottom-10 right-[28%] w-[28rem] h-[28rem] rounded-full blur-[120px]"
          style={{ background: "rgba(198, 155, 58, 0.12)" }}
        />
      </div>

      <DiscoverHeader
        limit={filters.limit ?? 10}
        onLimitChange={handleLimitChange}
        activeFilterCount={activeFilterCount}
      />

      {/* Mobile View Switcher (visible below lg when results exist) */}
      {hasSearched && (
        <div className="lg:hidden fixed top-16 left-0 right-0 z-30 flex border-b border-[#d6c7ac] bg-[#faf5ec]/95 backdrop-blur-2xl shadow-sm">
          <button
            type="button"
            onClick={() => setMobileTab("results")}
            className={`relative flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-body font-medium uppercase tracking-[0.16em] transition-colors ${
              mobileTab === "results"
                ? "text-[#153D39] bg-[#153D39]/[0.06]"
                : "text-[#6F6254]"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#7A5312]" />
            Results ({latestResults.length})
            {mobileTab === "results" && (
              <motion.span
                layoutId="mobile-tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#153D39] via-[#C99D3E] to-[#153D39]"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("chat")}
            className={`relative flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-body font-medium uppercase tracking-[0.16em] transition-colors ${
              mobileTab === "chat"
                ? "text-[#153D39] bg-[#153D39]/[0.06]"
                : "text-[#6F6254]"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#7A5312]" />
            Concierge
            {mobileTab === "chat" && (
              <motion.span
                layoutId="mobile-tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#153D39] via-[#C99D3E] to-[#153D39]"
              />
            )}
          </button>
        </div>
      )}

      {/* Main Layout */}
      <div className="flex flex-1 min-h-screen relative pt-16">
        {/* Results Column (Desktop left side, Mobile tabbed) */}
        {hasSearched && (
          <main
            className={`
              flex-1 min-w-0 px-4 sm:px-6 pt-16 lg:pt-8 pb-24 overflow-y-auto scrollbar-luxury transition-[margin] duration-300 ease-out
              ${
                sidebarMode === "collapsed"
                  ? "lg:mr-0"
                  : sidebarMode === "expanded"
                    ? "lg:mr-[480px]"
                    : "lg:mr-[380px] xl:mr-[400px]"
              }
              ${mobileTab === "results" ? "block" : "hidden lg:block"}
            `}
          >
            <div className="max-w-[1440px] mx-auto space-y-5">
              {/* Filter Bar */}
              <FilterBar
                filters={filters}
                options={filterOptions}
                onChange={handleFiltersChange}
                onReset={handleFiltersReset}
                limitOptions={[5, 10, 15, 20, 30]}
                totalShowing={isTyping ? undefined : latestResults.length}
                compact
                disabled={isTyping}
              />

              {/* Mode Pill, Quick Refinement Chips & Relaxed-Filter Notice */}
              <div className="flex flex-wrap items-center gap-2">
                <AnimatePresence>
                  {searchModeBadge && (
                    <motion.span
                      key={searchModeBadge}
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.2 }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-body font-medium border border-[#153D39]/25 bg-[#153D39]/[0.08] text-[#153D39]"
                    >
                      <Sparkles className="w-3 h-3 text-[#7A5312]" />
                      {searchModeBadge}
                    </motion.span>
                  )}
                  {relaxedNotice && (
                    <motion.span
                      key={relaxedNotice}
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                      transition={{ duration: 0.2 }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-body font-medium border border-[#b38728]/40 bg-[#C99D3E]/[0.14] text-[#6F4E12]"
                    >
                      Broadened filter: {relaxedNotice}
                    </motion.span>
                  )}
                </AnimatePresence>

                {QUICK_REFINEMENTS.map((chip) => {
                  const isActive = filters[chip.field] === chip.value;
                  return (
                    <motion.button
                      key={`${chip.field}-${chip.value}`}
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      disabled={isTyping}
                      onClick={() =>
                        handleFiltersChange({
                          ...filters,
                          [chip.field]: isActive ? "All" : chip.value,
                        })
                      }
                      className={`px-3 py-1 rounded-full text-[11px] font-body border transition-all disabled:opacity-40 ${
                        isActive
                          ? "border-[#C99D3E]/70 bg-[#153D39] text-[#FCF7EE] font-medium shadow-[0_4px_12px_rgba(21,61,57,0.18)]"
                          : "border-[#C9B99B] bg-[#EFE8D8] text-[#153D39] hover:text-[#153D39] hover:border-[#b38728] hover:bg-[#E5DCC8] shadow-sm"
                      }`}
                    >
                      {chip.label}
                    </motion.button>
                  );
                })}
              </div>

              {/* Inline Error State */}
              <AnimatePresence>
                {searchError && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.99 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-red-300 bg-red-50/92 backdrop-blur-md shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-body font-medium text-red-900">
                          Search unavailable
                        </p>
                        <p className="text-xs font-body text-red-700 mt-0.5">
                          {searchError}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRetry}
                      disabled={isTyping}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-red-300 bg-white hover:bg-red-100/70 text-xs font-body font-medium text-red-800 transition-colors shrink-0 disabled:opacity-40"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isTyping ? "animate-spin" : ""}`} />
                      Retry
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Animated Grid States */}
              <AnimatePresence mode="wait">
                {isTyping && latestResults.length === 0 ? (
                  <motion.div
                    key={gridStateKey}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-5"
                  >
                    {Array.from({ length: Math.min(filters.limit ?? 10, 15) }).map((_, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl overflow-hidden bg-[#fffdf9]/90 border border-[#d6c7ac] shadow-sm"
                      >
                        <div className="aspect-square shimmer opacity-80" />
                        <div className="p-3.5 space-y-2 border-t border-[#e8decb]">
                          <div className="h-2.5 w-12 shimmer rounded" />
                          <div className="h-4 w-4/5 shimmer rounded" />
                          <div className="h-3 w-16 shimmer rounded" />
                        </div>
                      </div>
                    ))}
                  </motion.div>
                ) : latestResults.length > 0 ? (
                  <motion.div
                    key={gridStateKey}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className={`grid gap-5 transition-opacity duration-200 ${
                      sidebarMode === "collapsed"
                        ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
                        : sidebarMode === "expanded"
                          ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"
                          : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
                    } ${
                      isTyping ? "opacity-60 pointer-events-none" : "opacity-100"
                    }`}
                  >
                    {latestResults.map((item, idx) => {
                      const badgeLabel = getMatchBadgeLabel(item);
                      return (
                        <motion.button
                          type="button"
                          key={item.id || idx}
                          onClick={() => setSelectedItem(item)}
                          initial={{ opacity: 0, y: 14, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          whileHover={{ y: -4 }}
                          whileTap={{ scale: 0.985 }}
                          transition={{
                            delay: Math.min(idx * 0.035, 0.35),
                            duration: 0.36,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="group relative flex flex-col w-full text-left overflow-hidden rounded-2xl glass-card !border-[#d6c7ac] hover:!border-[#b38728] !transition-[border-color,box-shadow] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C99D3E]/60"
                        >
                          {/* Warm pearl-ivory studio pedestal: zero cropping, seamless white blend */}
                          <div className="relative aspect-square w-full jewel-pedestal flex items-center justify-center p-4 overflow-hidden">
                            <img
                              src={item.image}
                              alt={item.name}
                              onError={(e) => {
                                const target = e.currentTarget;
                                if (!target.src.endsWith("/placeholder.svg")) {
                                  target.src = "/placeholder.svg";
                                }
                              }}
                              className="w-full h-full object-contain jewel-photo transition-transform duration-500 ease-out group-hover:scale-105"
                              loading="lazy"
                              decoding="async"
                            />
                            {badgeLabel && (
                              <div className="absolute top-2.5 right-2.5 bg-[#153D39]/95 border border-[#C99D3E]/50 px-2.5 py-0.5 rounded-full shadow-[0_4px_12px_rgba(21,61,57,0.22)]">
                                <span className="text-[10px] text-[#E5C169] font-medium font-body tracking-wide">
                                  {badgeLabel}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Frosted pearl-cream caption footer with emerald titles & antique gold prices */}
                          <div className="flex flex-col gap-0.5 p-3.5 bg-[#EFE8D8] border-t border-[#d8cbb2] flex-1">
                            <span className="text-[9px] uppercase tracking-[0.22em] text-[#7A5312] font-body font-semibold">
                              {formatCategoryLabel(item.category)}
                            </span>
                            <h3 className="text-[#153D39] font-display text-[16px] font-medium leading-snug line-clamp-1 mt-0.5 group-hover:text-[#7A5312] transition-colors">
                              {item.name}
                            </h3>
                            <div className="flex items-center justify-between gap-2 mt-1.5 pt-1.5 border-t border-[#ece3d2]">
                              <span className="text-[#7A5312] font-body text-xs font-semibold tracking-wide">
                                {item.price}
                              </span>
                              {item.material && (
                                <span className="text-[10px] text-[#6F6254] font-body truncate">
                                  {item.material}
                                </span>
                              )}
                            </div>
                          </div>
                        </motion.button>
                      );
                    })}
                  </motion.div>
                ) : (
                  <motion.div
                    key={gridStateKey}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col items-center justify-center py-20 text-center gap-3 rounded-2xl border border-[#d6c7ac] bg-[#fffdf9]/80 backdrop-blur-xl px-6 shadow-[0_12px_32px_rgba(21,61,57,0.06)]"
                  >
                    <div className="w-12 h-12 rounded-full border border-[#C99D3E]/55 bg-[#153D39] flex items-center justify-center shadow-[0_6px_18px_rgba(21,61,57,0.2)]">
                      <Sparkles className="w-5 h-5 text-[#E5C169]" />
                    </div>
                    <p className="text-[#153D39] font-display text-2xl font-medium">
                      No matching pieces found
                    </p>
                    <p className="text-[#6F6254] text-xs sm:text-sm font-body max-w-md">
                      Try adjusting your filters or describing your ideal piece differently in the concierge chat.
                    </p>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={handleFiltersReset}
                        className="mt-2 px-4 py-2 rounded-full bg-[#153D39] text-[#FCF7EE] border border-[#C99D3E]/50 text-xs font-body font-medium hover:bg-[#184440] transition-colors"
                      >
                        Reset active filters
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </main>
        )}

        {/* Floating Restore Concierge Button when Desktop Sidebar is Collapsed */}
        {hasSearched && sidebarMode === "collapsed" && (
          <button
            type="button"
            onClick={() => setSidebarMode("normal")}
            title="Show AI Concierge sidebar"
            className="hidden lg:inline-flex fixed bottom-6 right-6 z-30 items-center gap-2 px-4 py-2.5 rounded-full bg-[#1B4742] hover:bg-[#143733] text-[#FCF7EE] border border-[#C99D3E]/55 shadow-[0_12px_28px_rgba(21,61,57,0.3)] text-xs font-body font-medium tracking-wider uppercase transition-all hover:-translate-y-0.5"
          >
            <PanelRightOpen className="w-4 h-4 text-[#E8C978]" />
            <span>Concierge</span>
          </button>
        )}

        {/* Chat Sidebar / Centered Welcome View */}
        <aside
          className={`
            ${
              hasSearched
                ? `fixed top-16 bottom-0 right-0 w-full border-l border-[#CDBC9F] bg-[#EFE7D8] shadow-[-10px_0_30px_rgba(21,61,57,0.08)] z-20 flex flex-col transition-all duration-300 ease-out ${
                    sidebarMode === "collapsed"
                      ? "lg:translate-x-full lg:pointer-events-none lg:w-[380px]"
                      : sidebarMode === "expanded"
                        ? "lg:w-[480px]"
                        : "lg:w-[380px] xl:w-[400px]"
                  } ${
                    mobileTab === "chat" ? "flex" : "hidden lg:flex"
                  }`
                : "w-full flex flex-col min-h-[calc(100vh-4rem)] relative z-10"
            }
          `}
        >
          {/* Concierge Sidebar Controls Header (Desktop + Reset) */}
          {hasSearched && (
            <div className="relative z-10 flex items-center justify-between px-4 py-2.5 border-b border-[#D6C7AE] bg-[#E8DFCE]/85">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#1B4742] flex items-center justify-center">
                  <Sparkles className="w-3 h-3 text-[#E8C978]" />
                </div>
                <span className="text-[11px] font-body font-semibold uppercase tracking-[0.18em] text-[#153D39]">
                  Aurum Concierge
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="New chat"
                  className="p-1.5 rounded-lg text-[#4B5D5A] hover:text-[#153D39] hover:bg-[#153D39]/10 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSidebarMode((prev) => (prev === "expanded" ? "normal" : "expanded"))
                  }
                  title={sidebarMode === "expanded" ? "Standard width" : "Expand sidebar"}
                  className="hidden lg:inline-flex p-1.5 rounded-lg text-[#4B5D5A] hover:text-[#153D39] hover:bg-[#153D39]/10 transition-colors"
                >
                  {sidebarMode === "expanded" ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarMode("collapsed")}
                  title="Collapse sidebar"
                  className="hidden lg:inline-flex p-1.5 rounded-lg text-[#4B5D5A] hover:text-[#153D39] hover:bg-[#153D39]/10 transition-colors"
                >
                  <PanelRightClose className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div
            ref={scrollRef}
            className={`relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 space-y-5 scrollbar-luxury ${
              hasSearched
                ? "pt-14 lg:pt-5 pb-36"
                : "pt-10 pb-40 max-w-3xl mx-auto w-full"
            }`}
          >
            {!hasSearched && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="text-center pt-4 pb-2 space-y-3"
              >
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#153D39]/[0.07] border border-[#153D39]/20 text-[10px] uppercase tracking-[0.26em] text-[#153D39] font-body font-medium">
                  <Gem className="w-3 h-3 text-[#7A5312]" />
                  <span>Private Styling Concierge</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#153D39] tracking-wide">
                  Discover Your Signature Piece
                </h1>
                <div className="mx-auto w-20 h-px bg-gradient-to-r from-transparent via-[#C99D3E] to-transparent" />
              </motion.div>
            )}

            {messages.map((msg, i) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                index={i}
                compact={hasSearched}
                onSelectItem={setSelectedItem}
              />
            ))}

            {!hasSearched && messages.length === 1 && !isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.18, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-wrap gap-2 pt-1"
              >
                {WELCOME_SUGGESTIONS.map((prompt) => (
                  <motion.button
                    key={prompt}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleSend(prompt, null)}
                    className="px-3.5 py-2 rounded-full text-xs font-body bg-[#fffdf9]/85 border border-[#d6c7ac] text-[#153D39] hover:bg-[#153D39] hover:text-[#FCF7EE] hover:border-[#C99D3E]/55 transition-colors shadow-[0_4px_12px_rgba(21,61,57,0.05)]"
                  >
                    {prompt}
                  </motion.button>
                ))}
              </motion.div>
            )}

            <AnimatePresence>{isTyping && <TypingIndicator />}</AnimatePresence>
          </div>

          <div
            className={`z-20 p-4 pb-6 bg-[#ECE3D3] border-t border-[#D2C3A9] ${
              hasSearched
                ? "absolute bottom-0 left-0 right-0"
                : "fixed bottom-0 left-0 right-0 flex justify-center px-4 sm:px-6"
            }`}
          >
            <ChatInput onSend={handleSend} disabled={isTyping} compact={hasSearched} />
          </div>
        </aside>

        <ProductModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onViewSimilar={handleViewSimilar}
          onNavigate={latestResults.length > 1 ? handleModalNavigate : undefined}
        />
      </div>
    </div>
  );
};

export default DiscoverPage;
