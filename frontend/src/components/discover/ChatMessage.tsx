import { motion } from "framer-motion";
import { Gem, AlertCircle } from "lucide-react";
import RecommendationCards from "./RecommendationCards";
import { JewelleryItem } from "@/data/mockJewellery";

export interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
  image?: string;
  items?: JewelleryItem[];
  isError?: boolean;
}

interface ChatMessageProps {
  message: Message;
  index: number;
  compact?: boolean;
  onSelectItem?: (item: JewelleryItem) => void;
}

const ChatMessage = ({
  message,
  index,
  compact = false,
  onSelectItem,
}: ChatMessageProps) => {
  const isUser = message.role === "user";

  return (
    <motion.div
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        delay: Math.min(index * 0.03, 0.15),
        duration: 0.24,
        ease: [0.23, 1, 0.32, 1],
      }}
    >
      <div className={compact ? "max-w-[94%] sm:max-w-[92%] w-fit" : "max-w-[92%] sm:max-w-[85%] md:max-w-[74%]"}>
        {!isUser && (
          <div className="flex items-center gap-2 mb-1.5">
            <div className="relative w-6 h-6 rounded-full overflow-hidden bg-gradient-to-br from-[#0C261B] via-[#103224] to-[#081A12] border border-[#C99D3E]/55 flex items-center justify-center shadow-[0_4px_12px_rgba(12,38,27,0.24)]">
              <motion.span
                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-[#E5C169]/30 to-transparent"
                animate={{ transform: ["translateX(-100%)", "translateX(120%)"] }}
                transition={{
                  repeat: Infinity,
                  repeatDelay: 4.5,
                  duration: 1.4,
                  ease: "easeInOut",
                }}
              />
              {message.isError ? (
                <AlertCircle className="w-3 h-3 text-red-200 relative z-10" />
              ) : (
                <Gem className="w-3 h-3 text-[#E5C169] relative z-10" />
              )}
            </div>
            <span className="text-[11px] font-body font-semibold text-[#0C261B] tracking-[0.18em] uppercase">
              Aurum AI
            </span>
          </div>
        )}

        <div
          className={`
            relative rounded-2xl px-4 py-3 font-body text-sm leading-relaxed
            ${
              isUser
                ? "bg-[#0C261B] border border-[#C99D3E]/50 text-[#FAF5EC] shadow-[0_10px_28px_rgba(12,38,27,0.24)] rounded-br-md"
                : message.isError
                  ? "bg-red-50/95 border border-red-300/90 border-l-[3px] border-l-red-600 text-red-900 shadow-sm rounded-bl-md"
                  : "bg-[#D5D3C7] border border-[#A6A493] border-l-[3px] border-l-[#0C261B] text-[#111E18] shadow-[0_6px_18px_rgba(12,38,27,0.07)] rounded-bl-md"
            }
          `}
        >
          {message.image && (
            <div className="mb-2.5 rounded-xl overflow-hidden border border-[#E5C169]/40 bg-[#FAF5EC]/10 shadow-inner">
              <img
                src={message.image}
                alt="Uploaded reference"
                className="w-full h-auto max-h-52 object-cover"
              />
            </div>
          )}
          <p
            className={`tracking-[0.01em] leading-relaxed font-normal ${
              isUser ? "text-[#FAF5EC]" : "text-[#111E18]"
            }`}
          >
            {message.text}
          </p>
        </div>

        {message.items && message.items.length > 0 && !compact && (
          <div className="mt-3.5">
            <RecommendationCards items={message.items} onSelect={onSelectItem} />
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ChatMessage;
