import { motion } from "framer-motion";
import { Gem, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const DiscoverHeader = () => (
  <motion.header
    className="fixed top-0 left-0 right-0 z-40 px-6 py-4 flex items-center justify-between backdrop-blur-md bg-background/60 border-b border-border/20"
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
  >
    <div className="flex items-center gap-4">
      <Link
        to="/"
        className="flex items-center gap-1.5 text-muted-foreground hover:text-gold-light transition-colors text-sm font-body"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="hidden sm:inline">Home</span>
      </Link>
      <div className="w-px h-5 bg-border/30" />
      <div className="flex items-center gap-2">
        <Gem className="w-5 h-5 text-gold" />
        <span className="font-display text-xl text-ivory tracking-wide">Aurum</span>
      </div>
    </div>
    <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground font-body hidden sm:block">
      AI Concierge
    </p>
  </motion.header>
);

export default DiscoverHeader;
