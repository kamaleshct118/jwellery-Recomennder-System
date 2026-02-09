import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import DiscoverHeader from "@/components/discover/DiscoverHeader";
import ChatMessage, { Message } from "@/components/discover/ChatMessage";
import ChatInput from "@/components/discover/ChatInput";
import TypingIndicator from "@/components/discover/TypingIndicator";
import { searchJewellery } from "@/services/api";

import ProductModal from "@/components/ProductModal";

const DiscoverPage = () => {
  const [searchParams] = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [latestResults, setLatestResults] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }, 100);
  }, []);

  // Load from session storage on mount
  useEffect(() => {
    const savedMessages = sessionStorage.getItem("aurum_chat_history");
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages);
        if (parsed.length > 0) {
          setMessages(parsed);
          setHasSearched(parsed.length > 1);
          // Find last AI message with items
          const lastResultMsg = [...parsed].reverse().find((m: any) => m.items && m.items.length > 0);
          if (lastResultMsg) {
            setLatestResults(lastResultMsg.items);
          }
          setHasInitialized(true);
          return;
        }
      } catch (e) {
        console.error("Failed to load chat history", e);
      }
    }
    // If no history, we will initialize normally
  }, []);

  // Save to session storage whenever messages change
  useEffect(() => {
    if (messages.length > 0) {
      sessionStorage.setItem("aurum_chat_history", JSON.stringify(messages));
    }
  }, [messages]);

  const addAIResponse = useCallback(async (query: string, image?: File | null, limit: number = 10, category: string = "All") => {
    setIsTyping(true);
    setHasSearched(true);
    scrollToBottom();

    try {
      // Minimum delay for better UX
      const delayPromise = new Promise(resolve => setTimeout(resolve, 800));
      const [response] = await Promise.all([searchJewellery(query, image, limit, category), delayPromise]);

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: "ai",
          text: response.text,
          // We don't store items in the message history for display in chat anymore, 
          // but we might keep them in state to restore session history properly?
          // Actually, we should store them in message so session restore works, 
          // but we won't render them in the chat bubble if we are in sidebar mode.
          items: response.items,
        },
      ]);
      setLatestResults(response.items);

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
      addAIResponse(initialQuery, null, 10);
      setHasSearched(true);
    } else if (messages.length === 0) {
      const welcomeMsg: Message = {
        id: "ai-welcome",
        role: "ai",
        text: "Welcome to your personal Aurum experience. Tell me what you're looking for — a style, a stone, an occasion — and I'll curate the perfect selection for you.",
      };
      setMessages([welcomeMsg]);
    }
  }, [searchParams, hasInitialized, addAIResponse, messages.length]);

  const handleSend = useCallback((text: string, image?: File | null, limit: number = 10, category: string = "All") => {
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
    setHasSearched(true);
    scrollToBottom();
    addAIResponse(text, image, limit, category);
  }, [addAIResponse, scrollToBottom]);

  const handleViewSimilar = (item: any) => {
    setSelectedItem(null);
    handleSend(`Find me more pieces like the ${item.name}`, null, 10, "All");
  };


  return (
    <motion.div
      className="min-h-screen bg-background flex flex-col overflow-hidden"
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

      <div className="flex flex-1 h-screen overflow-hidden relative">

        {/* Main Content Area (Results) - Fixed 80px top padding for existing header */}
        <AnimatePresence>
          {hasSearched && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="absolute top-0 left-0 bottom-0 overflow-y-auto p-6 pb-24 scrollbar-hide pt-[100px]"
              style={{ width: "calc(100% - 400px)" }}
            >
              {latestResults.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-[1600px] mx-auto">
                  {latestResults.map((item) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.4 }}
                      key={item.id}
                      onClick={() => setSelectedItem(item)}
                      className="group relative aspect-[3/4] overflow-hidden rounded-xl bg-secondary/20 border border-white/5 hover:border-gold/30 transition-all duration-300 cursor-pointer"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                        <h3 className="text-white font-display text-lg">{item.name}</h3>
                        <p className="text-gold/80 text-sm font-body">{item.price}</p>
                      </div>
                      {/* Confidence Badge */}
                      {item.confidence && (
                        <div className="absolute top-3 right-3 bg-black/40 backdrop-blur-md px-2 py-1 rounded-full border border-white/10">
                          <span className="text-[10px] text-gold font-bold">{(item.confidence * 100).toFixed(0)}% Match</span>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground/50">
                  <p>Results will appear here...</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sidebar (Chat) - Fixed Position on Right z-index high to overlap if needed */}
        <motion.div
          layout
          className={`
                fixed top-0 right-0 h-full flex flex-col border-l border-white/5 bg-background/80 backdrop-blur-xl transition-all duration-700 ease-in-out z-40
                ${hasSearched ? "w-[400px]" : "w-full border-none bg-transparent pointer-events-none"}
            `}
        >
          <div
            ref={scrollRef}
            className={`flex-1 overflow-y-auto p-6 space-y-6 pb-32 scrollbar-thin ${hasSearched ? "pt-24 pointer-events-auto" : "pt-32 max-w-3xl mx-auto w-full pointer-events-auto"}`}
          >
            <AnimatePresence mode="popLayout">
              {messages.map((msg, i) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  index={i}
                  compact={hasSearched}
                />
              ))}
            </AnimatePresence>

            <AnimatePresence>
              {isTyping && <TypingIndicator />}
            </AnimatePresence>
          </div>

          {/* Input Area within Sidebar */}
          <div className={`
                  p-4 bg-gradient-to-t from-background via-background/95 to-transparent z-20 pointer-events-auto
                  ${hasSearched ? "absolute bottom-0 left-0 right-0" : "fixed bottom-0 left-0 right-0 max-w-3xl mx-auto"}
               `}>
            <ChatInput onSend={handleSend} disabled={isTyping} compact={hasSearched} />
          </div>
        </motion.div>

        {/* Product Details Modal */}
        <ProductModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onViewSimilar={handleViewSimilar}
        />

      </div>
    </motion.div>
  );
};
export default DiscoverPage;
