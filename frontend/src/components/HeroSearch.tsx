import { useState, useRef, useCallback, useEffect } from "react";
import {
  Search,
  Upload,
  X,
  Image as ImageIcon,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useScroll,
  useTransform,
  useMotionTemplate,
  useReducedMotion,
} from "framer-motion";
import { validateImageFile } from "@/services/api";
import heroEmeraldSatinImg from "@/assets/hero-emerald-satin.webp";

interface HeroSearchProps {
  onSearch: (query: string, image?: File | null) => void;
  isSearching: boolean;
}

const DISCOVERY_PILLS = [
  { label: "Rings", query: "diamond gold ring" },
  { label: "Necklaces", query: "gold necklace" },
  { label: "Bridal", query: "bridal wedding jewellery" },
  { label: "Diamond", query: "diamond jewellery" },
  { label: "Rose Gold", query: "rose gold" },
  { label: "Minimalist", query: "minimalist daily wear" },
];

const LUXURY_EASE = [0.16, 1, 0.3, 1] as const;
const SCROLL_SPRING = { stiffness: 130, damping: 30, mass: 0.45 };
const SHEEN_SPRING = { stiffness: 180, damping: 26, mass: 0.4 };
const MAGNET_SPRING = { stiffness: 260, damping: 22, mass: 0.4 };
const MAX_MAGNET_PX = 4;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const HeroSearch = ({ onSearch, isSearching }: HeroSearchProps) => {
  const [query, setQuery] = useState("");
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const capsuleRef = useRef<HTMLDivElement>(null);
  const searchBtnRef = useRef<HTMLButtonElement>(null);
  const capsuleRectRef = useRef<DOMRect | null>(null);
  const buttonRectRef = useRef<DOMRect | null>(null);
  const isFinePointerRef = useRef(false);

  const shouldReduceMotion = useReducedMotion();
  const shouldReduceMotionRef = useRef(Boolean(shouldReduceMotion));
  useEffect(() => {
    shouldReduceMotionRef.current = Boolean(shouldReduceMotion);
  }, [shouldReduceMotion]);

  // Track fine-pointer capability without triggering React re-renders per pointer event
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(pointer: fine)");
    const update = () => {
      isFinePointerRef.current = mq.matches;
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Gentle scroll depth on the full-bleed satin photograph (non-sticky outer ref)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const rawSatinScrollY = useTransform(scrollYProgress, [0, 1], [0, 20]);
  const smoothSatinScrollY = useSpring(rawSatinScrollY, SCROLL_SPRING);

  // Subtle cursor-reactive internal liquid-glass refraction sheen (motion values only)
  const rawGlassX = useMotionValue(160);
  const rawGlassY = useMotionValue(26);
  const rawGlassOpacity = useMotionValue(0);
  const glassX = useSpring(rawGlassX, SHEEN_SPRING);
  const glassY = useSpring(rawGlassY, SHEEN_SPRING);
  const glassOpacity = useSpring(rawGlassOpacity, { stiffness: 160, damping: 24 });
  const glassSheenBg = useMotionTemplate`radial-gradient(220px circle at ${glassX}px ${glassY}px, rgba(255, 248, 224, 0.14), rgba(234, 208, 133, 0.05) 42%, transparent 72%)`;

  // Subtle magnetic pull (±4px, fine-pointer only) on the Search pill CTA
  const rawMagX = useMotionValue(0);
  const rawMagY = useMotionValue(0);
  const magX = useSpring(rawMagX, MAGNET_SPRING);
  const magY = useSpring(rawMagY, MAGNET_SPRING);

  const isSearchDisabled = isSearching || (!query.trim() && !uploadedImage);

  // Reset magnetic offset whenever button becomes disabled
  useEffect(() => {
    if (isSearchDisabled) {
      rawMagX.set(0);
      rawMagY.set(0);
      buttonRectRef.current = null;
    }
  }, [isSearchDisabled, rawMagX, rawMagY]);

  const resetGlassSheen = useCallback(() => {
    rawGlassOpacity.set(0);
    capsuleRectRef.current = null;
  }, [rawGlassOpacity]);

  const resetMagnet = useCallback(() => {
    rawMagX.set(0);
    rawMagY.set(0);
    buttonRectRef.current = null;
  }, [rawMagX, rawMagY]);

  // Invalidate cached rects on resize/scroll and reset motion if tab loses focus
  useEffect(() => {
    const clearRects = () => {
      capsuleRectRef.current = null;
      buttonRectRef.current = null;
    };
    const handleBlur = () => {
      resetGlassSheen();
      resetMagnet();
    };
    window.addEventListener("resize", clearRects, { passive: true });
    window.addEventListener("scroll", clearRects, { passive: true });
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("resize", clearRects);
      window.removeEventListener("scroll", clearRects);
      window.removeEventListener("blur", handleBlur);
    };
  }, [resetGlassSheen, resetMagnet]);

  const handleCapsulePointerEnter = useCallback(() => {
    if (!isFinePointerRef.current || shouldReduceMotionRef.current) return;
    if (capsuleRef.current) {
      capsuleRectRef.current = capsuleRef.current.getBoundingClientRect();
    }
    rawGlassOpacity.set(1);
  }, [rawGlassOpacity]);

  const handleCapsulePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (
        !isFinePointerRef.current ||
        shouldReduceMotionRef.current ||
        e.pointerType === "touch"
      ) {
        return;
      }
      const rect =
        capsuleRectRef.current ?? e.currentTarget.getBoundingClientRect();
      capsuleRectRef.current = rect;
      rawGlassX.set(clamp(e.clientX - rect.left, 0, rect.width));
      rawGlassY.set(clamp(e.clientY - rect.top, 0, rect.height));
      rawGlassOpacity.set(1);
    },
    [rawGlassX, rawGlassY, rawGlassOpacity]
  );

  const handleButtonPointerEnter = useCallback(() => {
    if (
      !isFinePointerRef.current ||
      shouldReduceMotionRef.current ||
      isSearchDisabled
    ) {
      return;
    }
    if (searchBtnRef.current) {
      buttonRectRef.current = searchBtnRef.current.getBoundingClientRect();
    }
  }, [isSearchDisabled]);

  const handleButtonPointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (
        !isFinePointerRef.current ||
        shouldReduceMotionRef.current ||
        isSearchDisabled ||
        e.pointerType === "touch"
      ) {
        return;
      }
      const rect =
        buttonRectRef.current ?? e.currentTarget.getBoundingClientRect();
      buttonRectRef.current = rect;
      if (rect.width === 0 || rect.height === 0) return;
      const relX =
        (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const relY =
        (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      rawMagX.set(clamp(relX * MAX_MAGNET_PX, -MAX_MAGNET_PX, MAX_MAGNET_PX));
      rawMagY.set(clamp(relY * MAX_MAGNET_PX, -MAX_MAGNET_PX, MAX_MAGNET_PX));
    },
    [isSearchDisabled, rawMagX, rawMagY]
  );

  const handleImageUpload = useCallback((file: File) => {
    const err = validateImageFile(file);
    if (err) {
      setFileError(err);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFileError(null);
    setUploadedImage(file);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleImageUpload(file);
    },
    [handleImageUpload]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleImageUpload(file);
            break;
          }
        }
      }
    },
    [handleImageUpload]
  );

  const removeImage = () => {
    setUploadedImage(null);
    setImagePreview(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() || uploadedImage) {
      onSearch(query, uploadedImage);
    }
  };

  const hasDockTray = Boolean(imagePreview || fileError);

  return (
    <section
      ref={sectionRef}
      onPaste={handlePaste}
      className="relative w-full min-h-[100svh] flex items-center overflow-hidden pt-24 sm:pt-28 pb-16 sm:pb-20 px-5 sm:px-10 lg:px-12 xl:px-16 bg-[#061810] border-b border-[#C99D3E]/45"
    >
      {/* Single clean full-bleed emerald satin photograph with natural vine/leaf diamond pendant */}
      <motion.div
        aria-hidden="true"
        style={shouldReduceMotion ? undefined : { y: smoothSatinScrollY }}
        className="pointer-events-none select-none absolute inset-x-0 -top-6 -bottom-2 overflow-hidden will-change-transform"
      >
        <img
          src={heroEmeraldSatinImg}
          alt=""
          className="w-full h-full object-cover object-[24%_center] sm:object-[28%_center] lg:object-[84%_top] xl:object-[80%_top]"
        />
      </motion.div>

      {/* Soft left readability scrim + gentle top/bottom edge vignette (keeps satin & pendant vivid) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            "linear-gradient(90deg, rgba(4,16,11,0.52) 0%, rgba(4,16,11,0.26) 40%, rgba(4,16,11,0) 66%), linear-gradient(180deg, rgba(4,16,11,0.22) 0%, rgba(4,16,11,0) 16%, rgba(4,16,11,0) 82%, rgba(4,16,11,0.34) 100%)",
        }}
      />

      {/* Main Content Grid — left copy stays well clear of pendant (x >= 72% in source frame) */}
      <div className="relative z-10 w-full max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.72, ease: LUXURY_EASE }}
          className="lg:col-span-7 w-full max-w-2xl mx-auto lg:mx-0 text-center lg:text-left"
        >
          {/* Flanking hairline gold eyebrow — no pill, no box, no icon */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.55, ease: LUXURY_EASE }}
            className="flex items-center justify-center lg:justify-start gap-2.5 sm:gap-3.5 mb-5 sm:mb-6"
          >
            <span
              aria-hidden="true"
              className="w-6 sm:w-10 h-px shrink-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(234,208,133,0) 0%, rgba(234,208,133,0.75) 100%)",
              }}
            />
            <p className="text-[10px] sm:text-[11px] tracking-[0.2em] sm:tracking-[0.26em] uppercase text-[#EAD085] font-body font-medium">
              Multimodal Fine Jewellery Concierge
            </p>
            <span
              aria-hidden="true"
              className="w-6 sm:w-10 h-px shrink-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(234,208,133,0.75) 0%, rgba(234,208,133,0) 100%)",
              }}
            />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.75, ease: LUXURY_EASE }}
            className="font-display lg:whitespace-nowrap text-[2.4rem] sm:text-5xl lg:text-[clamp(2.25rem,4.1vw,4.1rem)] font-normal tracking-[-0.015em] mb-5 text-[#F7F1E5] leading-[1.08]"
          >
            Discover the{" "}
            <span className="italic font-medium text-[#EAD085]">
              Extraordinary
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.65, ease: LUXURY_EASE }}
            className="text-[#F5F0E6]/90 text-[15px] sm:text-base xl:text-[17px] mb-9 sm:mb-10 font-light font-body max-w-[36rem] mx-auto lg:mx-0 leading-[1.6] text-balance"
          >
            Describe a silhouette, paste a sketch, or drop a reference photograph — Aurum curates matching rings and necklaces in real time.
          </motion.p>

          {/* Glare-Free Apple Frosted / Liquid-Glass Search Capsule */}
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.36, duration: 0.65, ease: LUXURY_EASE }}
            className="relative w-full max-w-[39rem] mx-auto lg:mx-0"
          >
            <div
              ref={capsuleRef}
              onPointerEnter={handleCapsulePointerEnter}
              onPointerMove={handleCapsulePointerMove}
              onPointerLeave={resetGlassSheen}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              style={{
                background:
                  "linear-gradient(135deg, rgba(255,252,240,0.10) 0%, rgba(8,28,19,0.42) 50%, rgba(4,18,12,0.52) 100%)",
                backdropFilter: "blur(26px) saturate(165%)",
                WebkitBackdropFilter: "blur(26px) saturate(165%)",
                transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
              }}
              className={`
                relative overflow-hidden text-left shadow-[0_18px_46px_rgba(2,12,8,0.46),inset_0_1px_0_rgba(255,250,234,0.28),inset_0_-1px_0_rgba(0,0,0,0.32)]
                transition-[border-color,box-shadow,border-radius,transform] duration-200 ease-out
                ${hasDockTray ? "rounded-[28px]" : "rounded-full"}
                border ${isFocused ? "border-[#EAD085]/65 ring-2 ring-[#E5C169]/20" : "border-[#E8D08C]/35"}
                ${isDragOver ? "border-[#EAD085]/80 scale-[1.01]" : ""}
              `}
            >
              {/* Cursor-reactive internal glass refraction sheen (fine-pointer only, zero setState) */}
              {!shouldReduceMotion && (
                <motion.div
                  aria-hidden="true"
                  style={{
                    background: glassSheenBg,
                    opacity: glassOpacity,
                  }}
                  className="pointer-events-none absolute inset-0 z-0"
                />
              )}

              {/* Image Preview Tray */}
              <AnimatePresence>
                {imagePreview && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                    className="relative z-10 overflow-hidden border-b border-[#E8D08C]/20"
                  >
                    <div className="px-4 py-3 flex items-center gap-3">
                      <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-[#EAD085]/50 shrink-0 shadow-sm">
                        <img
                          src={imagePreview}
                          alt="Uploaded reference"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={removeImage}
                          aria-label="Remove uploaded image"
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#06160F]/90 flex items-center justify-center hover:bg-[#0C261B] transition-colors duration-150 after:content-[''] after:absolute after:-inset-2.5"
                        >
                          <X className="w-3 h-3 text-[#FAF5EC]" />
                        </button>
                      </div>
                      <div className="text-left min-w-0">
                        <p className="text-xs font-body font-medium text-[#FAF5EC] truncate">
                          {uploadedImage?.name || "Image attached"}
                        </p>
                        <p className="text-[11px] text-[#F3ECE0]/75 font-body">
                          Add a style note or press Search to find visual matches
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* File validation error */}
              <AnimatePresence>
                {fileError && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                    className="relative z-10 overflow-hidden"
                  >
                    <div className="px-5 pt-3 pb-1 flex items-center gap-2 text-xs text-red-200 font-body">
                      <AlertCircle className="w-3.5 h-3.5 text-red-300 shrink-0" />
                      <span>{fileError}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Frosted Glass Input Row */}
              <div className="relative z-10 flex items-center gap-2 p-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload reference jewellery image"
                  title="Upload image (JPEG, PNG, WebP · max 5 MB) or paste from clipboard"
                  className="flex-shrink-0 w-10 h-10 sm:w-9 sm:h-9 rounded-full bg-[#FFFBF2]/10 hover:bg-[#FFFBF2]/15 border border-[#E8D08C]/30 flex items-center justify-center transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.95] group"
                  style={{ transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
                >
                  <ImageIcon className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#EAD085] group-hover:text-[#F6E3A6] transition-colors duration-150" />
                </button>
                <span
                  aria-hidden="true"
                  className="w-px h-5 bg-[#E8D08C]/25 shrink-0"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(f);
                  }}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  placeholder="Describe a ring, stone, or style..."
                  className="flex-1 min-w-0 min-h-[40px] sm:min-h-[36px] bg-transparent text-[#FAF5EC] placeholder:text-[#F3ECE0]/65 placeholder:italic outline-none text-[14px] sm:text-[13.5px] font-body px-1.5 sm:px-2"
                />

                {/* Champagne Mist Matte Pill CTA with subtle magnetic spring */}
                <motion.button
                  ref={searchBtnRef}
                  type="submit"
                  disabled={isSearchDisabled}
                  aria-label="Search jewellery"
                  onPointerEnter={handleButtonPointerEnter}
                  onPointerMove={handleButtonPointerMove}
                  onPointerLeave={resetMagnet}
                  whileTap={
                    isSearchDisabled
                      ? undefined
                      : {
                          scale: 0.96,
                          transition: { duration: 0.12, ease: [0.23, 1, 0.32, 1] },
                        }
                  }
                  style={
                    shouldReduceMotion
                      ? { transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }
                      : {
                          x: magX,
                          y: magY,
                          transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
                        }
                  }
                  className="flex-shrink-0 h-10 w-10 sm:h-9 sm:w-auto sm:px-5 rounded-full font-body text-[11px] font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-1.5 bg-[#EAE0C8] text-[#0C261B] border border-[#CBB684] shadow-[0_6px_16px_rgba(4,16,11,0.24)] transition-[background-color,border-color,box-shadow,opacity] duration-150 ease-out hover:enabled:bg-[#F2E9D5] hover:enabled:border-[#D6C292] hover:enabled:shadow-[0_8px_20px_rgba(4,16,11,0.3)] disabled:opacity-55 disabled:cursor-not-allowed will-change-transform"
                >
                  {isSearching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Search className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="hidden sm:inline">Search</span>
                </motion.button>
              </div>
            </div>

            {/* Drag overlay */}
            <AnimatePresence>
              {isDragOver && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.985 }}
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                  className={`absolute inset-0 flex items-center justify-center bg-[#061810]/90 backdrop-blur-md border-2 border-dashed border-[#EAD085] z-20 ${hasDockTray ? "rounded-[28px]" : "rounded-full"}`}
                >
                  <div className="flex items-center gap-2.5 text-[#EAD085] px-4">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span className="font-body text-xs sm:text-sm tracking-wide">
                      Drop your jewellery photo or sketch
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.form>

          {/* Matching Frosted-Glass Discovery Pills */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.48, duration: 0.6, ease: LUXURY_EASE }}
            className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-2.5"
          >
            {DISCOVERY_PILLS.map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={() => onSearch(pill.query, null)}
                className="min-h-[44px] sm:min-h-[36px] px-4 rounded-full text-xs font-body bg-[#081C13]/35 hover:bg-[#081C13]/55 border border-[#E8D08C]/30 hover:border-[#EAD085]/60 text-[#F6F0E3] transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.96] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,250,234,0.14)]"
                style={{ transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
              >
                {pill.label}
              </button>
            ))}
          </motion.div>

          {/* Clean typographic capability strip — zero icon slop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.62, duration: 0.65, ease: LUXURY_EASE }}
            className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-[11px] uppercase tracking-[0.2em] text-[#E8DFCE]/85 font-body font-medium"
          >
            <span>Text</span>
            <span aria-hidden="true" className="w-1 h-1 rounded-full bg-[#E8C978]/70" />
            <span>Photo &amp; Paste</span>
            <span aria-hidden="true" className="w-1 h-1 rounded-full bg-[#E8C978]/70" />
            <span>Multimodal Fusion</span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSearch;
