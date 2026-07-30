import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import DiscoverHeader from "@/components/discover/DiscoverHeader";
import ChatMessage, { Message } from "@/components/discover/ChatMessage";
import ChatInput from "@/components/discover/ChatInput";
import TypingIndicator from "@/components/discover/TypingIndicator";
import { searchJewellery, getCollection } from "@/services/api";

import ProductModal from "@/components/ProductModal";

const DiscoverPage = () => {
  const [searchParams] = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [latestResults, setLatestResults] = useState<any[]>([]);
  const [limit, setLimit] = useState<number>(10);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 100);
  }, []);

  const addAIResponse = useCallback(async (query: string, image?: File | null, limit: number = 10) => {
    setIsTyping(true);
    setHasSearched(true);
    scrollToBottom();

    try {
      const delayPromise = new Promise(resolve => setTimeout(resolve, 600));
      let response;
      try {
        response = await searchJewellery(query, image, limit, "All");
      } catch (e) {
        console.warn("Primary search error, using collection fallback:", e);
        response = await getCollection(limit, "All");
      }
      await delayPromise;

      const aiMsg: Message = {
        id: `ai-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        role: "ai",
        text: response.text || "Hello! Welcome to Aurum Jewellery Recommender System. Explore our fine luxury collection below.",
        items: response.items || [],
      };

      setMessages((prev) => [...prev, aiMsg]);
      if (response.items && response.items.length > 0) {
        setLatestResults(response.items);
      }

    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-error-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          role: "ai",
          text: "I apologize, but I'm having trouble connecting right now. Please type a search query below.",
        },
      ]);
    } finally {
      setIsTyping(false);
      scrollToBottom();
    }
  }, [scrollToBottom]);

  const handleLimitChange = async (newLimit: number) => {
    setLimit(newLimit);
    setIsTyping(true);
    try {
      const lastUserMsg = [...messages].reverse().find(m => m.role === "user");
      const queryToUse = lastUserMsg?.text || "jewellery";
      const response = await searchJewellery(queryToUse, null, newLimit, "All");
      if (response.items && response.items.length > 0) {
        setLatestResults(response.items);
      }
    } catch (e) {
      console.error("Limit update error:", e);
    } finally {
      setIsTyping(false);
    }
  };

  // Save to session storage whenever messages change
  useEffect(() => {
    if (messages.length > 0) {
      sessionStorage.setItem("aurum_chat_history", JSON.stringify(messages));
    }
  }, [messages]);

  // Initialize page and handle initial query from URL search parameters
  useEffect(() => {
    if (hasInitialized) return;
    setHasInitialized(true);

    const initialQuery = searchParams.get("q");

    if (initialQuery) {
      // Clear old history for fresh search query from URL
      sessionStorage.removeItem("aurum_chat_history");
      setMessages([{ id: "user-0", role: "user", text: initialQuery }]);
      setHasSearched(true);
      addAIResponse(initialQuery, null, 10, "All");
    } else {
      // Load saved chat history if no new URL query parameter
      const savedMessages = sessionStorage.getItem("aurum_chat_history");
      if (savedMessages) {
        try {
          const parsed = JSON.parse(savedMessages);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
            setHasSearched(parsed.length > 1);
            const lastResultMsg = [...parsed].reverse().find((m: any) => m.items && m.items.length > 0);
            if (lastResultMsg) {
              setLatestResults(lastResultMsg.items);
            }
            return;
          }
        } catch (e) {
          console.error("Failed to parse saved chat history", e);
        }
      }

      // Default welcome message
      const welcomeMsg: Message = {
        id: "ai-welcome",
        role: "ai",
        text: "Welcome to your personal Aurum experience. Tell me what you're looking for — a style, a stone, an occasion — and I'll curate the perfect selection for you.",
      };
      setMessages([welcomeMsg]);
    }
  }, [searchParams, hasInitialized, addAIResponse]);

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
      {/* Ambient luxury background glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0" style={{ background: "var(--gradient-dark)" }} />
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-500/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/2 right-1/3 w-80 h-80 bg-yellow-600/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute inset-0 vignette-overlay opacity-40" />
      </div>

      <DiscoverHeader
        limit={limit}
        onLimitChange={handleLimitChange}
      />

      <div className="flex flex-1 h-screen overflow-hidden relative">

        {/* Main Content Area (Results) - Sleek grid layout with Glassmorphism */}
        <AnimatePresence>
          {hasSearched && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="absolute top-0 left-0 bottom-0 overflow-y-auto p-5 pb-24 scrollbar-hide pt-[85px]"
              style={{ width: "calc(100% - 400px)" }}
            >
              {isTyping && latestResults.length === 0 ? (
                /* Shimmer Skeleton Card Grid while loading initial query */
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 max-w-[1600px] mx-auto">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="aspect-[4/5] rounded-xl overflow-hidden glass-panel border border-white/10 shimmer relative"
                    />
                  ))}
                </div>
              ) : latestResults.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 max-w-[1600px] mx-auto">
                  {latestResults.map((item) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3 }}
                      key={item.id}
                      onClick={() => setSelectedItem(item)}
                      className="group relative aspect-[4/5] overflow-hidden rounded-xl glass-card transition-all duration-500 cursor-pointer shadow-xl hover:shadow-gold/20"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3">
                        <h3 className="text-white font-display text-sm leading-snug line-clamp-1">{item.name}</h3>
                        <p className="text-gold font-body text-xs font-semibold mt-0.5">{item.price}</p>
                      </div>
                      {/* Confidence Badge - Skeuomorphic & Bauhaus Precision Style */}
                      {item.confidence && (
                        <div className="absolute top-2.5 right-2.5 skeuo-card-badge backdrop-blur-md px-2.5 py-0.5 rounded-full shadow-lg">
                          <span className="text-[10px] text-gold font-bold font-mono tracking-wider">{(item.confidence * 100).toFixed(0)}% Match</span>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[60vh] text-center gap-3">
                  <p className="text-gold font-display text-lg tracking-wide">Exploring Luxury Catalog...</p>
                  <p className="text-muted-foreground text-xs max-w-sm">Select a category above or type a jewellery search prompt to view recommendations.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sidebar (Chat) - Fixed Position on Right */}
        <motion.div
          layout
          className={`
                fixed top-0 right-0 h-full flex flex-col border-l border-white/10 bg-background/85 backdrop-blur-2xl transition-all duration-700 ease-in-out z-40
                ${hasSearched ? "w-[400px]" : "w-full border-none bg-transparent pointer-events-none"}
            `}
        >
          <div
            ref={scrollRef}
            className={`flex-1 overflow-y-auto p-6 space-y-6 pb-36 scrollbar-thin ${hasSearched ? "pt-24 pointer-events-auto" : "pt-32 max-w-3xl mx-auto w-full pointer-events-auto"}`}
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

          {/* Elevated Chat Input Area (Lifted 5% for perfect positioning) */}
          <div className={`
                  p-4 pb-8 mb-3 bg-gradient-to-t from-background via-background/95 to-transparent z-20 pointer-events-auto
                  ${hasSearched ? "absolute bottom-0 left-0 right-0" : "fixed bottom-0 left-0 right-0 max-w-3xl mx-auto mb-4"}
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
