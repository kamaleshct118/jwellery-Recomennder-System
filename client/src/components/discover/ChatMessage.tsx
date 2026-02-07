import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import RecommendationCards from "./RecommendationCards";
import { JewelleryItem } from "@/data/mockJewellery";

export interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
  image?: string; // URL for display
  items?: JewelleryItem[];
}

interface ChatMessageProps {
  message: Message;
  index: number;
}

const ChatMessage = ({ message, index }: ChatMessageProps) => {
  const isUser = message.role === "user";

  return (
    <motion.div
      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: index * 0.15,
        duration: 0.7,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <div className={`max-w-[85%] md:max-w-[70%] ${isUser ? "" : "w-full md:w-[70%]"}`}>
        {/* Avatar / Label */}
        {!isUser && (
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ backgroundImage: "var(--gradient-gold)" }}>
              <Sparkles className="w-3 h-3 text-primary-foreground" />
            </div>
            <span className="text-xs font-body text-muted-foreground tracking-wide uppercase">Aurum AI</span>
          </div>
        )}

        {/* Bubble */}
        <div
          className={`
            rounded-2xl px-5 py-4 font-body text-sm leading-relaxed
            ${isUser
              ? "bg-secondary/80 border border-gold/20 text-foreground backdrop-blur-sm"
              : "bg-transparent text-muted-foreground"
            }
          `}
        >
          {/* User Image Display */}
          {message.image && (
            <div className="mb-3 rounded-lg overflow-hidden border border-border/50">
              <img src={message.image} alt="User upload" className="w-full h-auto max-h-60 object-cover" />
            </div>
          )}
          <p>{message.text}</p>
        </div>

        {/* Recommendation Cards */}
        {message.items && message.items.length > 0 && (
          <div className="mt-4">
            <RecommendationCards items={message.items} />
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ChatMessage;
