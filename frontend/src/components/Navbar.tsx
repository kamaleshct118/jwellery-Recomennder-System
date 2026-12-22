import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Gem, Menu, X, ArrowUpRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import BackendStatusPill from "@/components/BackendStatusPill";

const NAV_LINKS = [
  { to: "/discover", label: "Discover" },
  { to: "/collection", label: "Collections" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

const Navbar = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <motion.nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#D6CEBC]/95 backdrop-blur-xl border-b border-[#1B4742]/30 shadow-[0_8px_24px_rgba(21,61,57,0.12)]"
          : "bg-[#DED7C7]/95 backdrop-blur-xl border-b border-[#1B4742]/25"
      }`}
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Subtle antique-gold top hairline */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C99D3E]/60 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#153D39] border border-[#C99D3E]/55 flex items-center justify-center shadow-sm transition-transform duration-300 group-hover:scale-105">
              <Gem className="w-4 h-4 text-[#E5C169]" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-2xl text-[#153D39] tracking-[0.12em] font-medium">
                Aurum
              </span>
              <span className="text-[9px] uppercase tracking-[0.26em] text-[#7A5312] font-body mt-0.5 hidden sm:block">
                Fine Atelier
              </span>
            </div>
          </Link>
          <BackendStatusPill className="hidden sm:inline-flex" />
        </div>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-7 text-sm font-body tracking-wide">
          {NAV_LINKS.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`relative py-1 transition-colors ${
                  isActive
                    ? "text-[#153D39] font-medium"
                    : "text-[#153D39]/65 hover:text-[#7A5312]"
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    className="absolute -bottom-0.5 inset-x-0 h-[1.5px] bg-gradient-to-r from-[#153D39] via-[#C99D3E] to-[#153D39]"
                  />
                )}
              </Link>
            );
          })}
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium tracking-wider uppercase bg-[#153D39] text-[#FAF5EC] border border-[#C99D3E]/50 hover:bg-[#184440] hover:border-[#E5C169] transition-all shadow-[0_6px_18px_rgba(21,61,57,0.18)]"
          >
            Concierge
            <ArrowUpRight className="w-3.5 h-3.5 text-[#E5C169]" />
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="md:hidden w-9 h-9 rounded-xl border border-[#D6C7AC] bg-[#FFFDF9]/80 flex items-center justify-center text-[#153D39] hover:border-[#B38728] transition-colors"
        >
          {mobileOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
        </button>
      </div>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden overflow-hidden border-t border-[#D6C7AC] bg-[#FAF5EC]/95 backdrop-blur-2xl"
          >
            <div className="px-5 py-4 flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`px-3.5 py-2.5 rounded-xl text-sm font-body transition-colors ${
                      isActive
                        ? "bg-[#153D39] text-[#FAF5EC] font-medium border border-[#C99D3E]/40"
                        : "text-[#153D39]/80 hover:bg-[#153D39]/[0.06] hover:text-[#153D39]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <div className="pt-2 flex items-center justify-between px-1">
                <BackendStatusPill />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
};

export default Navbar;
