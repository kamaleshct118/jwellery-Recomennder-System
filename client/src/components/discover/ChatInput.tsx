import { useState, useRef } from "react";
import { Send, Image as ImageIcon } from "lucide-react";
import { motion } from "framer-motion";

interface ChatInputProps {
  onSend: (message: string, image?: File | null) => void;
  disabled?: boolean;
}

const ChatInput = ({ onSend, disabled }: ChatInputProps) => {
  const [value, setValue] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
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
      onSend(value.trim(), selectedImage);
      setValue("");
      handleRemoveImage();
    }
  };

  return (
    <motion.div
      className="fixed bottom-0 left-0 right-0 z-30 p-4 pb-6 bg-gradient-to-t from-background via-background/95 to-transparent"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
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
              placeholder={selectedImage ? "Add a description..." : "Refine your preference…"}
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
