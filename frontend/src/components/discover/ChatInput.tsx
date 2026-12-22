import { useState, useRef, useEffect } from "react";
import { Send, Image as ImageIcon, AlertCircle, X, UploadCloud } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { validateImageFile } from "@/services/api";

interface ChatInputProps {
  onSend: (message: string, image?: File | null) => void;
  disabled?: boolean;
  compact?: boolean;
}

const ChatInput = ({ onSend, disabled = false, compact = false }: ChatInputProps) => {
  const [value, setValue] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const acceptFile = (file: File) => {
    const validationError = validateImageFile(file);
    if (validationError) {
      setFileError(validationError);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFileError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    acceptFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) acceptFile(file);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          acceptFile(file);
          return;
        }
      }
    }
  };

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedImage(null);
    setPreviewUrl(null);
    setFileError(null);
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

  const canSend = (Boolean(value.trim()) || Boolean(selectedImage)) && !disabled;

  const containerClasses = compact
    ? "relative w-full z-30"
    : "w-full max-w-3xl mx-auto z-30";

  return (
    <motion.div
      className={containerClasses}
      initial={compact ? { opacity: 0, y: 8 } : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
    >
      <AnimatePresence>
        {fileError && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            className="mb-2 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-red-50/95 border border-red-300 text-red-800 text-xs font-body backdrop-blur-md shadow-sm"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span className="truncate">{fileError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFileError(null)}
              className="text-red-600 hover:text-red-900 shrink-0"
              aria-label="Dismiss error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="w-full">
        {/* Animated emerald-gold focus halo wrapper */}
        <div className="relative rounded-2xl">
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[2px] rounded-[18px] bg-gradient-to-r from-[#153D39]/55 via-[#C99D3E]/70 to-[#184440]/55 blur-[5px]"
            animate={{
              opacity: isDragging ? 0.8 : isFocused ? 0.52 : 0,
              scale: isDragging ? 1.01 : 1,
            }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          />

          <motion.div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            animate={{
              scale: isDragging ? 1.012 : 1,
            }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className={`
              relative flex flex-col gap-2 p-2 rounded-2xl backdrop-blur-2xl border transition-colors duration-250
              ${
                isDragging
                  ? "bg-[#153D39]/[0.08] border-[#153D39] border-dashed ring-2 ring-[#C99D3E]/55 shadow-[0_16px_40px_rgba(21,61,57,0.18)]"
                  : isFocused
                    ? "bg-[#fffdf9]/95 border-[#b38728] shadow-[0_16px_40px_rgba(21,61,57,0.12),inset_0_1px_0_rgba(255,255,255,1)]"
                    : "bg-[#EFE8D8] border-[#C9B99B] shadow-[0_8px_24px_rgba(21,61,57,0.08)]"
              }
            `}
          >
            <AnimatePresence>
              {isDragging && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#153D39] text-[#FCF7EE] text-xs font-body"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-[#E5C169]" />
                  <span>Release to match this reference image</span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {previewUrl && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="inline-flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 ml-0.5 mt-0.5 max-w-full rounded-xl bg-[#FAF5EC] border border-[#d6c7ac] shadow-sm">
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-[#C99D3E]/55 shadow-sm shrink-0 bg-white">
                      <img
                        src={previewUrl}
                        alt="Upload preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 pr-1">
                      <p className="text-[11px] font-medium text-[#153D39] font-body truncate max-w-[160px] sm:max-w-[220px]">
                        {selectedImage?.name || "Reference image"}
                      </p>
                      <p className="flex items-center gap-1 text-[10px] text-[#7A5312] font-body">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#153D39]" />
                        Ready to match
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      aria-label="Remove image"
                      className="w-5 h-5 rounded-full bg-[#153D39] text-[#E5C169] hover:bg-red-700 hover:text-white flex items-center justify-center transition-colors shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-2 w-full">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled}
                className="flex-shrink-0 w-10 h-10 rounded-xl bg-[#FAF5EC] hover:bg-[#153D39]/[0.08] hover:border-[#153D39]/45 border border-[#d6c7ac] flex items-center justify-center transition-colors duration-200 group disabled:opacity-40"
                title="Upload image (JPEG, PNG, WebP · max 5 MB)"
                aria-label="Upload reference image"
              >
                <ImageIcon className="w-4 h-4 text-[#7A5312] group-hover:text-[#153D39] transition-colors" />
              </motion.button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
              />
              <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onPaste={handlePaste}
                placeholder={
                  isDragging
                    ? "Drop image to search..."
                    : selectedImage
                      ? "Describe what to match..."
                      : compact
                        ? "Ask Aurum AI or paste image..."
                        : "Describe a piece, metal, occasion, or drop/paste an image..."
                }
                disabled={disabled}
                className="flex-1 min-w-0 bg-transparent text-[#172625] placeholder:text-[#6F6254]/65 outline-none text-sm font-body px-1 tracking-wide"
              />
              <motion.button
                type="submit"
                disabled={!canSend}
                whileHover={canSend ? { scale: 1.06 } : undefined}
                whileTap={canSend ? { scale: 0.93 } : undefined}
                aria-label="Send search"
                className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 border ${
                  canSend
                    ? "bg-[#153D39] hover:bg-[#184440] border-[#C99D3E]/55 text-[#E5C169] shadow-[0_6px_16px_rgba(21,61,57,0.28),inset_0_1px_0_rgba(229,193,105,0.25)] cursor-pointer"
                    : "bg-[#153D39]/25 border-[#d6c7ac] text-[#153D39]/45 cursor-not-allowed"
                }`}
              >
                <Send className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        </div>
      </form>
    </motion.div>
  );
};

export default ChatInput;
