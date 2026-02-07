import { motion } from "framer-motion";
import { Gem } from "lucide-react";

const Navbar = () => (
  <motion.nav
    className="fixed top-0 left-0 right-0 z-40 px-6 py-4 flex items-center justify-between backdrop-blur-md bg-background/40 border-b border-border/30"
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.8, delay: 0.2 }}
  >
    <div className="flex items-center gap-2">
      <Gem className="w-5 h-5 text-gold" />
      <span className="font-display text-xl text-ivory tracking-wide">Aurum</span>
    </div>
    <div className="hidden md:flex items-center gap-8 text-sm font-body text-muted-foreground">
      <a href="#" className="hover:text-gold transition-colors">Collections</a>
      <a href="#" className="hover:text-gold transition-colors">About</a>
      <a href="#" className="hover:text-gold transition-colors">Contact</a>
    </div>
  </motion.nav>
);

export default Navbar;
