import { useState, useRef, useCallback } from "react";
import {
  Search,
  Upload,
  X,
  Image as ImageIcon,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { validateImageFile } from "@/services/api";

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

const HeroSearch = ({ onSearch, isSearching }: HeroSearchProps) => {
  const [query, setQuery] = useState("");
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  return (
    <section
      className="relative w-full min-h-screen flex items-center justify-center overflow-hidden pt-24 pb-16 px-5 sm:px-8 bg-[#1B4742] border-b border-[#C99D3E]/40"
      onPaste={handlePaste}
    >

      {/* Full-Width Open Hero Content (no card wrapper) */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-3xl mx-auto text-center"
      >
              {/* Eyebrow Badge */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.6 }}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F5EFE2]/12 border border-[#E2C273]/40 backdrop-blur-md mb-7"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E8C978]" />
                <span className="text-[11px] tracking-[0.28em] uppercase text-[#F1D896] font-body">
                  Multimodal Fine Jewellery Concierge
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-5xl sm:text-6xl md:text-[5.25rem] font-light tracking-[-0.01em] mb-5 text-[#F7F1E5] leading-[1.03]"
              >
                Discover the{" "}
                <span className="italic font-medium text-[#EAD085]">
                  Extraordinary
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.32, duration: 0.7 }}
                className="text-[#F3ECE0] text-sm sm:text-lg mb-10 font-light font-body max-w-xl mx-auto leading-relaxed"
              >
                Describe a silhouette, paste a sketch, or drop a reference photograph — Aurum curates matching rings and necklaces in real time.
              </motion.p>

              {/* Frosted Pearl-Cream & Gold Search Dock floating inside the emerald frame */}
              <motion.form
                onSubmit={handleSubmit}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="relative"
              >
                  <div
                    className={`
                      relative rounded-2xl bg-[#EFE8D8] transition-all duration-200 overflow-hidden text-left shadow-[0_14px_38px_rgba(8,28,26,0.28)]
                      border ${isFocused ? "border-[#E5C169] ring-2 ring-[#E5C169]/35" : "border-[#D6C7AC]"}
                      ${isDragOver ? "border-[#E5C169] scale-[1.01]" : ""}
                    `}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                >
                  {/* Image Preview */}
                  <AnimatePresence>
                    {imagePreview && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden border-b border-[#D6C7AC]/60"
                      >
                        <div className="p-3.5 flex items-center gap-3">
                          <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-[#C99D3E]/60 shrink-0 shadow-sm">
                            <img
                              src={imagePreview}
                              alt="Uploaded reference"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={removeImage}
                              aria-label="Remove uploaded image"
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#153D39]/90 flex items-center justify-center hover:bg-[#153D39] transition-colors"
                            >
                              <X className="w-3 h-3 text-[#FAF5EC]" />
                            </button>
                          </div>
                          <div className="text-left min-w-0">
                            <p className="text-xs font-body font-medium text-[#153D39] truncate">
                              {uploadedImage?.name || "Image attached"}
                            </p>
                            <p className="text-[11px] text-[#153D39]/60 font-body">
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
                        className="overflow-hidden"
                      >
                        <div className="px-4 pt-3 flex items-center gap-2 text-xs text-red-700 font-body">
                          <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                          <span>{fileError}</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Input Row */}
                  <div className="flex items-center gap-2 p-2 sm:p-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title="Upload image (JPEG, PNG, WebP · max 5 MB) or paste from clipboard"
                      className="flex-shrink-0 w-11 h-11 rounded-xl bg-[#1B4742] hover:bg-[#143733] border border-[#1B4742] flex items-center justify-center transition-all group shadow-sm"
                    >
                      <ImageIcon className="w-4.5 h-4.5 text-[#F4E7C1] group-hover:text-white transition-colors" />
                    </button>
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
                      placeholder="Describe a ring, necklace, stone, or occasion..."
                      className="flex-1 min-w-0 bg-transparent text-[#153D39] placeholder:text-[#6B6155] outline-none text-sm sm:text-base font-body px-2"
                    />
                    <button
                      type="submit"
                      disabled={isSearching || (!query.trim() && !uploadedImage)}
                      className="flex-shrink-0 h-11 px-5 sm:px-6 rounded-xl font-body text-xs sm:text-sm font-semibold tracking-wider uppercase transition-all duration-200 flex items-center gap-2 bg-[#B58424] hover:bg-[#9C701B] text-white shadow-[0_6px_16px_rgba(156,112,27,0.32)] disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isSearching ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                        >
                          <Sparkles className="w-4 h-4" />
                        </motion.div>
                      ) : (
                        <Search className="w-4 h-4" />
                      )}
                      <span className="hidden sm:inline">Search</span>
                    </button>
                  </div>
                </div>

                {/* Drag overlay */}
                <AnimatePresence>
                  {isDragOver && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 rounded-2xl flex items-center justify-center bg-[#153D39]/90 backdrop-blur-md border-2 border-dashed border-[#E5C169] z-20"
                    >
                      <div className="flex items-center gap-2.5 text-[#E5C169]">
                        <Upload className="w-5 h-5" />
                        <span className="font-body text-sm tracking-wide">
                          Drop your jewellery photo or sketch
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.form>

              {/* Quick-Discovery Glass Chips (woven emerald + champagne gold) */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.56, duration: 0.65 }}
                className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5"
              >
                {DISCOVERY_PILLS.map((pill) => (
                  <button
                    key={pill.label}
                    type="button"
                    onClick={() => onSearch(pill.query, null)}
                    className="px-4 py-1.5 rounded-full text-xs font-body bg-[#1F4B46]/70 border border-[#E2C273]/38 text-[#F6F0E3] hover:bg-[#1F4B46]/95 hover:border-[#EAD085] transition-all duration-200 backdrop-blur-md"
                  >
                    {pill.label}
                  </button>
                ))}
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.72, duration: 0.7 }}
                className="mt-7 flex items-center justify-center gap-4 sm:gap-6 text-[11px] uppercase tracking-[0.2em] text-[#E8DFCE]/85 font-body font-medium"
              >
                <span className="flex items-center gap-1.5">
                  <Search className="w-3 h-3 text-[#E8C978]" /> Text
                </span>
                <span className="w-1 h-1 rounded-full bg-[#E8C978]/65" />
                <span className="flex items-center gap-1.5">
                  <ImageIcon className="w-3 h-3 text-[#E8C978]" /> Photo &amp; Paste
                </span>
                <span className="w-1 h-1 rounded-full bg-[#E8C978]/65" />
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-[#E8C978]" /> AI Fusion
                </span>
              </motion.div>
      </motion.div>
    </section>
  );
};

export default HeroSearch;
