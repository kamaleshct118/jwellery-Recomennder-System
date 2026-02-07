import { useState, useRef } from "react";
import { Send, Image as ImageIcon } from "lucide-react";
import { motion } from "framer-motion";

interface ChatInputProps {
  onSend: (message: string, image?: File | null, limit?: number, category?: string) => void;
  disabled?: boolean;
}

const ChatInput = ({ onSend, disabled, compact = false }: ChatInputProps & { compact?: boolean }) => {
  const [value, setValue] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [limit, setLimit] = useState(10);
  const [category, setCategory] = useState("All");
  const [showSettings, setShowSettings] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((value.trim() || selectedImage) && !disabled) {
      onSend(value.trim(), selectedImage, limit, category);
      setValue("");
      handleRemoveImage();
      if (compact) setShowSettings(false); // Close settings after send in compact mode
    }
  };

  // Variants for positioning
  // When compact, we remove fixed positioning and let it sit in the sticky footer of the sidebar
  const containerClasses = compact
    ? "relative w-full z-30 transition-all duration-700 ease-in-out"
    : "fixed bottom-0 left-0 right-0 z-30 p-4 pb-10 bg-gradient-to-t from-background via-background/95 to-transparent transition-all duration-700 ease-in-out";

  const formClasses = compact
    ? "w-full"
    : "max-w-3xl mx-auto";

  return (
    <motion.div
      className={containerClasses}
      initial={compact ? { opacity: 0 } : { opacity: 0, y: 30 }}
      animate={compact ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <form onSubmit={handleSubmit} className={formClasses}>
        <div
          className={`
            relative flex flex-col gap-2 p-2 rounded-2xl border transition-all duration-500
            bg-card/80 backdrop-blur-xl
            ${isFocused ? "border-gold/40 gold-glow" : "border-border/40"}
          `}
        >
          {previewUrl && (
            <div className="relative w-16 h-16 ml-2 mt-1">
              <img src={previewUrl} alt="Preview" className="w-full h-full object-cover rounded-lg border border-border/50" />
              <button
                type="button"
                onClick={handleRemoveImage}
                className="absolute -top-1 -right-1 w-4 h-4 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center text-xs"
              >
                ×
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 w-full">
            {/* Settings Toggle */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSettings(!showSettings)}
                className={`flex-shrink-0 w-8 h-10 rounded-xl flex flex-col items-center justify-center transition-colors ${showSettings ? 'text-gold' : 'text-muted-foreground hover:text-foreground'}`}
                title="Search Settings"
              >
                {/* Settings Icon or Value */}
                <span className="text-[10px] font-bold">{limit}</span>
              </button>

              {/* Settings Popup */}
              {showSettings && (
                <div className="absolute bottom-12 left-0 bg-popover border border-border p-4 rounded-xl shadow-xl min-w-[220px] z-50 space-y-4">

                  {/* Category Filter */}
                  <div>
                    <label className="text-xs text-muted-foreground mb-2 block font-medium">Category</label>
                    <div className="flex flex-wrap gap-2">
                      {['All', 'Ring', 'Necklace'].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          className={`px-3 py-1.5 rounded-lg text-xs transition-colors border ${category === cat
                            ? 'bg-gold/20 border-gold text-gold'
                            : 'bg-secondary border-transparent text-muted-foreground hover:bg-secondary/80'
                            }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Limit Slider */}
                  <div>
                    <label className="text-xs text-muted-foreground mb-2 block font-medium">Results: {limit}</label>
                    <input
                      type="range"
                      min="5"
                      max="50"
                      step="5"
                      value={limit}
                      onChange={(e) => setLimit(parseInt(e.target.value))}
                      className="w-full accent-gold h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                      <span>5</span>
                      <span>50</span>
                    </div>
                  </div>

                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-shrink-0 w-10 h-10 rounded-xl bg-secondary/60 hover:bg-secondary flex items-center justify-center transition-colors group"
            >
              <ImageIcon className="w-4 h-4 text-muted-foreground group-hover:text-gold transition-colors" />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={selectedImage ? "Add a description..." : compact ? "Search..." : "Refine your preference…"}
              disabled={disabled}
              className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/60 outline-none text-sm font-body"
            />
            <button
              type="submit"
              disabled={(!value.trim() && !selectedImage) || disabled}
              className="flex-shrink-0 w-10 h-10 rounded-xl font-body text-sm font-medium transition-all duration-300 disabled:opacity-20 disabled:cursor-not-allowed flex items-center justify-center text-primary-foreground"
              style={{ backgroundImage: "var(--gradient-gold)" }}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </motion.div>
  );
};

export default ChatInput;
