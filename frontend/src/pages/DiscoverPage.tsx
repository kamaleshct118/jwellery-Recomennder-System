import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  RefreshCw,
  MessageSquare,
  LayoutGrid,
  Compass,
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
  const objectUrlsRef = useRef<string[]>([]);

  const revokeObjectUrls = useCallback(() => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current = [];
  }, []);

  useEffect(() => revokeObjectUrls, [revokeObjectUrls]);

  const handleResetChat = useCallback(() => {
    revokeObjectUrls();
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
  }, [revokeObjectUrls]);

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

  // Persist text-only message history to session storage (strip ephemeral blob: image URLs)
  useEffect(() => {
    if (messages.length > 0) {
      try {
        const sanitized = messages.map((m) =>
          m.image && m.image.startsWith("blob:") ? { ...m, image: undefined } : m
        );
        sessionStorage.setItem("aurum_chat_history", JSON.stringify(sanitized));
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
            const restored = parsed.map((m: Message) =>
              m?.image && typeof m.image === "string" && m.image.startsWith("blob:")
                ? { ...m, image: undefined }
                : m
            );
            setMessages(restored);
            const didSearch = restored.length > 1;
            setHasSearched(didSearch);
            const lastResultMsg = [...restored]
              .reverse()
              .find((m: Message) => m.items && m.items.length > 0);
            if (lastResultMsg?.items) {
              setLatestResults(lastResultMsg.items);
              setMobileTab("results");
            }
            const lastUserMsg = [...restored]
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
      if (imageUrl) {
        objectUrlsRef.current.push(imageUrl);
      }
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
    <div className="min-h-screen bg-[#CBC9BC] text-[#0C261B] flex flex-col overflow-x-clip">
      {/* Layered Oatmeal Sage canvas with subtle Malachite & Royal Amber ambient washes */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute -top-44 -left-36 w-[38rem] h-[38rem] rounded-full blur-[120px]"
          style={{ background: "rgba(12, 38, 27, 0.07)" }}
        />
        <div
          className="absolute top-1/4 right-[14%] w-[32rem] h-[32rem] rounded-full blur-[120px]"
          style={{ background: "rgba(155, 98, 0, 0.09)" }}
        />
        <div
          className="absolute -bottom-36 left-1/4 w-[36rem] h-[36rem] rounded-full blur-[120px]"
          style={{ background: "rgba(12, 38, 27, 0.06)" }}
        />
        <div
          className="absolute bottom-10 right-[28%] w-[28rem] h-[28rem] rounded-full blur-[120px]"
          style={{ background: "rgba(155, 98, 0, 0.08)" }}
        />
      </div>

      <DiscoverHeader
        limit={filters.limit ?? 10}
        onLimitChange={handleLimitChange}
        activeFilterCount={activeFilterCount}
      />

      {/* Mobile View Switcher (visible below lg when results exist) */}
      {hasSearched && (
        <div className="lg:hidden fixed top-16 left-0 right-0 z-30 h-11 flex border-b border-[#A6A493] bg-[#C0BEB0]/95 backdrop-blur-2xl shadow-sm">
          <button
            type="button"
            onClick={() => setMobileTab("results")}
            className={`relative flex-1 min-w-0 flex items-center justify-center gap-1.5 px-2 text-xs font-body font-medium uppercase tracking-[0.14em] transition-[color,background-color] duration-200 ${
              mobileTab === "results"
                ? "text-[#0C261B] bg-[#0C261B]/[0.08]"
                : "text-[#3B4842]"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#9B6200] shrink-0" />
            <span className="truncate">Results ({latestResults.length})</span>
            {mobileTab === "results" && (
              <motion.span
                layoutId="mobile-tab-indicator"
                transition={{ type: "spring", stiffness: 460, damping: 36 }}
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#0C261B] via-[#9B6200] to-[#0C261B]"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("chat")}
            className={`relative flex-1 min-w-0 flex items-center justify-center gap-1.5 px-2 text-xs font-body font-medium uppercase tracking-[0.14em] transition-[color,background-color] duration-200 ${
              mobileTab === "chat"
                ? "text-[#0C261B] bg-[#0C261B]/[0.08]"
                : "text-[#3B4842]"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#9B6200] shrink-0" />
            <span className="truncate">Concierge</span>
            {mobileTab === "chat" && (
              <motion.span
                layoutId="mobile-tab-indicator"
                transition={{ type: "spring", stiffness: 460, damping: 36 }}
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#0C261B] via-[#9B6200] to-[#0C261B]"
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
            style={{
              transitionDuration: "280ms",
              transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
            }}
            className={`
              flex-1 min-w-0 px-3.5 sm:px-6 pt-16 lg:pt-8 pb-24 overflow-y-auto scrollbar-luxury transition-[margin] duration-300 ease-out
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
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-body font-medium border border-[#0C261B]/30 bg-[#0C261B]/[0.08] text-[#0C261B]"
                    >
                      <Compass className="w-3 h-3 text-[#9B6200]" />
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
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-body font-medium border border-[#9B6200]/45 bg-[#9B6200]/[0.12] text-[#7A4B00]"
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
                      transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
                      disabled={isTyping}
                      onClick={() =>
                        handleFiltersChange({
                          ...filters,
                          [chip.field]: isActive ? "All" : chip.value,
                        })
                      }
                      className={`px-3.5 py-1.5 sm:px-3 sm:py-1 rounded-full text-[11px] font-body font-medium border transition-[background-color,border-color,color,box-shadow] duration-150 disabled:opacity-40 ${
                        isActive
                          ? "border-[#C99D3E]/70 bg-[#0C261B] text-[#FAF5EC] shadow-[0_4px_12px_rgba(12,38,27,0.2)]"
                          : "border-[#A6A493] bg-[#D5D3C7] text-[#0C261B] hover:border-[#9B6200] hover:bg-[#C0BEB0] shadow-sm"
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
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-red-300 bg-red-50/95 backdrop-blur-md shadow-sm"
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
                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5"
                  >
                    {Array.from({ length: Math.min(filters.limit ?? 10, 15) }).map((_, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl overflow-hidden bg-[#D5D3C7] border border-[#A6A493] shadow-sm"
                      >
                        <div className="aspect-square shimmer opacity-85" />
                        <div className="p-3.5 space-y-2 border-t border-[#A6A493]/70">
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
                    className={`grid gap-3 sm:gap-5 transition-opacity duration-200 ${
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
                          initial={{ opacity: 0, y: 12, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          whileHover={{ y: -4 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{
                            delay: Math.min(idx * 0.03, 0.24),
                            duration: 0.26,
                            ease: [0.23, 1, 0.32, 1],
                          }}
                          className="group relative flex flex-col w-full text-left overflow-hidden rounded-2xl bg-[#D5D3C7] border border-[#A6A493] hover:border-[#9B6200] shadow-[0_10px_26px_rgba(12,38,27,0.08)] hover:shadow-[0_18px_38px_rgba(12,38,27,0.14),0_0_20px_rgba(155,98,0,0.14)] transition-[border-color,box-shadow] duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#9B6200]/55"
                        >
                          {/* Soft oatmeal-pearl pedestal: zero cropping, seamless blend */}
                          <div className="relative aspect-square w-full jewel-pedestal flex items-center justify-center p-3 sm:p-4 overflow-hidden">
                            <img
                              src={item.image}
                              alt={item.name}
                              onError={(e) => {
                                const target = e.currentTarget;
                                if (!target.src.endsWith("/placeholder.svg")) {
                                  target.src = "/placeholder.svg";
                                }
                              }}
                              style={{ transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
                              className="w-full h-full object-contain jewel-photo transition-transform duration-300 ease-out group-hover:scale-105"
                              loading="lazy"
                              decoding="async"
                            />
                            {badgeLabel && (
                              <div className="absolute top-2.5 right-2.5 bg-[#0C261B]/95 border border-[#C99D3E]/55 px-2.5 py-0.5 rounded-full shadow-[0_4px_12px_rgba(12,38,27,0.24)]">
                                <span className="text-[10px] text-[#E5C169] font-medium font-body tracking-wide">
                                  {badgeLabel}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Soft sage caption footer with malachite titles & royal amber gold prices */}
                          <div className="flex flex-col gap-0.5 p-3.5 bg-[#D5D3C7] border-t border-[#A6A493]/75 flex-1">
                            <span className="text-[9px] uppercase tracking-[0.22em] text-[#9B6200] font-body font-semibold">
                              {formatCategoryLabel(item.category)}
                            </span>
                            <h3 className="text-[#0C261B] font-display text-[16px] font-medium leading-snug line-clamp-1 mt-0.5 group-hover:text-[#9B6200] transition-colors">
                              {item.name}
                            </h3>
                            <div className="flex items-center justify-between gap-2 mt-1.5 pt-1.5 border-t border-[#A6A493]/55">
                              <span className="text-[#9B6200] font-body text-xs font-semibold tracking-wide">
                                {item.price}
                              </span>
                              {item.material && (
                                <span className="text-[10px] text-[#3B4842] font-body truncate">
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
                    className="flex flex-col items-center justify-center py-20 text-center gap-3 rounded-2xl border border-[#A6A493] bg-[#D5D3C7] px-6 shadow-[0_12px_32px_rgba(12,38,27,0.08)]"
                  >
                    <div className="w-12 h-12 rounded-full border border-[#C99D3E]/60 bg-[#0C261B] flex items-center justify-center shadow-[0_6px_18px_rgba(12,38,27,0.22)]">
                      <Gem className="w-5 h-5 text-[#E5C169]" />
                    </div>
                    <p className="text-[#0C261B] font-display text-2xl font-medium">
                      No matching pieces found
                    </p>
                    <p className="text-[#3B4842] text-xs sm:text-sm font-body max-w-md">
                      Try adjusting your filters or describing your ideal piece differently in the concierge chat.
                    </p>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={handleFiltersReset}
                        className="mt-2 px-4 py-2 rounded-full bg-[#0C261B] text-[#FAF5EC] border border-[#C99D3E]/55 text-xs font-body font-medium hover:bg-[#081A12] transition-colors"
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
          <motion.button
            type="button"
            onClick={() => setSidebarMode("normal")}
            title="Show AI Concierge sidebar"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="hidden lg:inline-flex fixed bottom-6 right-6 z-30 items-center gap-2 px-4 py-2.5 rounded-full bg-[#0C261B] hover:bg-[#081A12] text-[#FCF7EE] border border-[#C99D3E]/55 shadow-[0_12px_28px_rgba(12,38,27,0.34)] text-xs font-body font-medium tracking-wider uppercase transition-[background-color,box-shadow] duration-200"
          >
            <PanelRightOpen className="w-4 h-4 text-[#E8C978]" />
            <span>Concierge</span>
          </motion.button>
        )}

        {/* Chat Sidebar / Centered Welcome View */}
        <aside
          style={
            hasSearched
              ? {
                  transitionDuration: "280ms",
                  transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
                }
              : undefined
          }
          className={`
            ${
              hasSearched
                ? `fixed top-[108px] lg:top-16 bottom-0 right-0 w-full border-l border-[#A6A493] bg-[#C0BEB0] shadow-[-10px_0_30px_rgba(12,38,27,0.12)] z-20 flex flex-col transition-[transform,width,visibility] duration-300 ease-out ${
                    sidebarMode === "collapsed"
                      ? "lg:translate-x-full lg:pointer-events-none lg:invisible lg:w-[380px]"
                      : sidebarMode === "expanded"
                        ? "lg:w-[480px] lg:visible"
                        : "lg:w-[380px] xl:w-[400px] lg:visible"
                  } ${
                    mobileTab === "chat" ? "flex" : "hidden lg:flex"
                  }`
                : "w-full flex flex-col min-h-[calc(100vh-4rem)] relative z-10"
            }
          `}
        >
          {/* Concierge Sidebar Controls Header (Desktop + Reset) */}
          {hasSearched && (
            <div className="relative z-10 flex items-center justify-between px-4 py-2.5 border-b border-[#A6A493] bg-[#B6B4A5]">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#0C261B] border border-[#C99D3E]/45 flex items-center justify-center">
                  <Gem className="w-3 h-3 text-[#E8C978]" />
                </div>
                <span className="text-[11px] font-body font-semibold uppercase tracking-[0.18em] text-[#0C261B]">
                  Aurum Concierge
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="New chat"
                  aria-label="New chat"
                  className="w-9 h-9 lg:w-8 lg:h-8 inline-flex items-center justify-center rounded-lg text-[#2C3A33] hover:text-[#0C261B] hover:bg-[#0C261B]/15 active:scale-[0.95] transition-[background-color,color,transform] duration-150"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSidebarMode((prev) => (prev === "expanded" ? "normal" : "expanded"))
                  }
                  title={sidebarMode === "expanded" ? "Standard width" : "Expand sidebar"}
                  aria-label={sidebarMode === "expanded" ? "Standard width" : "Expand sidebar"}
                  className="hidden lg:inline-flex w-8 h-8 items-center justify-center rounded-lg text-[#2C3A33] hover:text-[#0C261B] hover:bg-[#0C261B]/15 active:scale-[0.95] transition-[background-color,color,transform] duration-150"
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
                  aria-label="Collapse sidebar"
                  className="hidden lg:inline-flex w-8 h-8 items-center justify-center rounded-lg text-[#2C3A33] hover:text-[#0C261B] hover:bg-[#0C261B]/15 active:scale-[0.95] transition-[background-color,color,transform] duration-150"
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
                ? "pt-5 pb-36"
                : "pt-8 sm:pt-10 pb-40 max-w-3xl mx-auto w-full"
            }`}
          >
            {!hasSearched && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
                className="text-center pt-4 pb-2 space-y-3"
              >
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#9B6200] font-body font-semibold">
                  Private Styling Concierge
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#0C261B] tracking-wide">
                  Discover Your Signature Piece
                </h1>
                <div className="gold-rule max-w-[160px] mx-auto" />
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
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14, duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
                className="flex flex-wrap gap-2 pt-1"
              >
                {WELCOME_SUGGESTIONS.map((prompt) => (
                  <motion.button
                    key={prompt}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
                    onClick={() => handleSend(prompt, null)}
                    className="min-h-[40px] max-w-full text-left px-4 py-2 rounded-full text-xs font-body font-medium bg-[#D5D3C7] border border-[#A6A493] text-[#0C261B] hover:bg-[#0C261B] hover:text-[#FAF5EC] hover:border-[#C99D3E]/55 transition-[background-color,color,border-color] duration-150 shadow-[0_4px_12px_rgba(12,38,27,0.06)]"
                  >
                    {prompt}
                  </motion.button>
                ))}
              </motion.div>
            )}

            <AnimatePresence>{isTyping && <TypingIndicator />}</AnimatePresence>
          </div>

          <div
            className={`z-20 p-4 pb-6 border-t border-[#A6A493] ${
              hasSearched
                ? "absolute bottom-0 left-0 right-0 bg-[#B6B4A5]"
                : "fixed bottom-0 left-0 right-0 flex justify-center px-4 sm:px-6 bg-[#C0BEB0]/95 backdrop-blur-xl"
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
