import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import DiscoverHeader from "@/components/discover/DiscoverHeader";
import ChatMessage, { Message } from "@/components/discover/ChatMessage";
import ChatInput from "@/components/discover/ChatInput";
import TypingIndicator from "@/components/discover/TypingIndicator";
import { searchJewellery } from "@/services/api";

const DiscoverPage = () => {
  const [searchParams] = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }, 100);
  }, []);

  const addAIResponse = useCallback(async (query: string, image?: File | null) => {
    setIsTyping(true);
    scrollToBottom();

    try {
      // Minimum delay for better UX (so it doesn't flicker instant if too fast)
      const delayPromise = new Promise(resolve => setTimeout(resolve, 1000));
      const [response] = await Promise.all([searchJewellery(query, image), delayPromise]);

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "ai",
          text: response.text,
          items: response.items,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-error-${Date.now()}`,
          role: "ai",
          text: "I apologize, but I'm having trouble connecting to my search engine right now. Please try again.",
        },
      ]);
    } finally {
      setIsTyping(false);
      scrollToBottom();
    }
  }, [scrollToBottom]);

  // Handle initial query from landing page
  useEffect(() => {
    if (hasInitialized) return;
    setHasInitialized(true);

    const initialQuery = searchParams.get("q") || "";
    if (initialQuery) {
      setMessages([{ id: "user-0", role: "user", text: initialQuery }]);
      addAIResponse(initialQuery);
    } else {
      // Welcome message
      const welcomeMsg: Message = {
        id: "ai-welcome",
        role: "ai",
        text: "Welcome to your personal Aurum experience. Tell me what you're looking for — a style, a stone, an occasion — and I'll curate the perfect selection for you.",
      };
      setMessages([welcomeMsg]);
    }
  }, [searchParams, hasInitialized, addAIResponse]);

  const handleSend = useCallback((text: string, image?: File | null) => {
    let imageUrl: string | undefined;
    if (image) {
      imageUrl = URL.createObjectURL(image);
    }

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      text,
      image: imageUrl
    };

    setMessages((prev) => [...prev, userMsg]);
    scrollToBottom();
    addAIResponse(text, image);
  }, [addAIResponse, scrollToBottom]);

  return (
    <motion.div
      className="min-h-screen bg-background flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
    >
      {/* Subtle background texture */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0" style={{ background: "var(--gradient-dark)" }} />
        <div className="absolute inset-0 vignette-overlay opacity-40" />
      </div>

      <DiscoverHeader />

      {/* Chat area */}
      <div
        ref={scrollRef}
        className="relative z-10 flex-1 overflow-y-auto pt-20 pb-28 px-4 md:px-6"
      >
        <div className="max-w-3xl mx-auto space-y-6">
          <AnimatePresence mode="popLayout">
            {messages.map((msg, i) => (
              <ChatMessage key={msg.id} message={msg} index={i} />
            ))}
          </AnimatePresence>

          <AnimatePresence>
            {isTyping && <TypingIndicator />}
          </AnimatePresence>
        </div>
      </div>

      <ChatInput onSend={handleSend} disabled={isTyping} />
    </motion.div>
  );
};

export default DiscoverPage;
