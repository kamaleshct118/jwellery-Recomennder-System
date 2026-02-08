import { useState, useRef, useCallback } from "react";
import { Search, Upload, X, Image as ImageIcon, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import heroBg from "@/assets/hero-bg.jpg";
import tamModel from "@/assets/tam.png";

interface HeroSearchProps {
  onSearch: (query: string, image?: File | null) => void;
  isSearching: boolean;
}

const HeroSearch = ({ onSearch, isSearching }: HeroSearchProps) => {
  const [query, setQuery] = useState("");
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = useCallback((file: File) => {
    setUploadedImage(file);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith("image/")) handleImageUpload(file);
  }, [handleImageUpload]);

  const removeImage = () => {
    setUploadedImage(null);
    setImagePreview(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() || uploadedImage) onSearch(query, uploadedImage);
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img src={heroBg} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-background/60" />
        <div className="absolute inset-0 vignette-overlay" />
        <img
          src={tamModel}
          alt=""
          className="absolute bottom-0 left-0 h-[60vh] object-contain object-bottom z-0 opacity-70 select-none pointer-events-none hidden lg:block"
        />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-3xl mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.p
            className="text-sm tracking-[0.3em] uppercase text-gold-light mb-4 font-body"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.8 }}
          >
            Multimodal AI Search
          </motion.p>
          <h1 className="font-display text-5xl md:text-7xl font-light tracking-tight mb-4 text-ivory leading-tight">
            Discover <span className="gold-text italic font-medium">Extraordinary</span>
          </h1>
          <p className="text-muted-foreground text-lg mb-10 font-light max-w-xl mx-auto">
            Search by text, image, or both — powered by intelligent visual understanding.
          </p>
        </motion.div>

        {/* Search Form */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative"
        >
          <div
            className={`
              relative rounded-2xl border transition-all duration-500
              ${isFocused ? "border-gold/50 gold-glow-lg" : "border-border"}
              ${isDragOver ? "border-gold/70 gold-glow-lg scale-[1.02]" : ""}
              bg-card/80 backdrop-blur-xl
            `}
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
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
                  transition={{ duration: 0.4 }}
                  className="overflow-hidden"
                >
                  <div className="p-4 pb-0 flex items-center gap-3">
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-gold/30">
                      <img src={imagePreview} alt="Upload" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-secondary flex items-center justify-center"
                      >
                        <X className="w-3 h-3 text-foreground" />
                      </button>
                    </div>
                    <span className="text-sm text-muted-foreground">Image attached — combine with text for best results</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input Row */}
            <div className="flex items-center gap-2 p-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-shrink-0 w-11 h-11 rounded-xl bg-secondary hover:bg-secondary/80 flex items-center justify-center transition-colors group"
              >
                <ImageIcon className="w-5 h-5 text-muted-foreground group-hover:text-gold transition-colors" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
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
                placeholder="Describe the jewellery you're looking for..."
                className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-base font-body"
              />
              <button
                type="submit"
                disabled={isSearching || (!query.trim() && !uploadedImage)}
                className="flex-shrink-0 h-11 px-6 rounded-xl font-body text-sm font-medium transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-2 bg-primary text-primary-foreground hover:brightness-110"
                style={{ backgroundImage: "var(--gradient-gold)" }}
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
                Search
              </button>
            </div>
          </div>

          {/* Drag overlay text */}
          <AnimatePresence>
            {isDragOver && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 rounded-2xl flex items-center justify-center bg-background/80 backdrop-blur-sm border-2 border-dashed border-gold/50 z-20"
              >
                <div className="flex items-center gap-2 text-gold">
                  <Upload className="w-5 h-5" />
                  <span className="font-body text-sm">Drop your image here</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.form>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.8 }}
          className="mt-6 flex items-center justify-center gap-6 text-xs text-muted-foreground font-body"
        >
          <span className="flex items-center gap-1.5"><Search className="w-3 h-3" /> Text Search</span>
          <span className="w-1 h-1 rounded-full bg-gold/30" />
          <span className="flex items-center gap-1.5"><ImageIcon className="w-3 h-3" /> Image Search</span>
          <span className="w-1 h-1 rounded-full bg-gold/30" />
          <span className="flex items-center gap-1.5"><Sparkles className="w-3 h-3" /> Multimodal</span>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSearch;
