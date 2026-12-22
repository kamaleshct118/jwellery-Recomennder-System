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
            relative flex flex-col gap-2 p-2 rounded-2xl transition-all duration-500
            neumorphic-inset backdrop-blur-xl
            ${isFocused ? "border-gold/60 gold-glow" : "border-white/10"}
          `}
        >
          {previewUrl && (
            <div className="relative w-16 h-16 ml-2 mt-1 rounded-xl overflow-hidden border border-gold/40 shadow-lg group">
              <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={handleRemoveImage}
                className="absolute top-1 right-1 w-5 h-5 bg-black/80 text-gold hover:bg-destructive hover:text-white rounded-full flex items-center justify-center text-xs transition-colors"
              >
                ×
              </button>
            </div>
          )}

          <div className="flex items-center gap-2.5 w-full">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-shrink-0 w-10 h-10 rounded-xl bg-white/5 hover:bg-gold/20 hover:border-gold/40 border border-white/10 flex items-center justify-center transition-all duration-300 group shadow-md"
              title="Upload Image"
            >
              <ImageIcon className="w-4.5 h-4.5 text-muted-foreground group-hover:text-gold transition-colors" />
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
              placeholder={selectedImage ? "Add visual search instructions..." : compact ? "Ask Aurum AI..." : "Search fine jewellery by style, occasion, metal, or gemstone..."}
              disabled={disabled}
              className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground/60 outline-none text-sm font-body px-1 tracking-wide"
            />
            <button
              type="submit"
              disabled={(!value.trim() && !selectedImage) || disabled}
              className="flex-shrink-0 w-10 h-10 rounded-xl font-body text-sm font-medium transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center skeuo-gold-btn text-black shadow-lg"
            >
              <Send className="w-4 h-4 text-neutral-950 font-bold" />
            </button>
          </div>
        </div>
      </form>
    </motion.div>
  );
};

export default ChatInput;
