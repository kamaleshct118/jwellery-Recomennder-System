import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Gem, Menu, X, ArrowUpRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import BackendStatusPill from "@/components/BackendStatusPill";

const NAV_LINKS = [
  { to: "/discover", label: "Discover" },
  { to: "/collection", label: "Collections" },
  { to: "/benchmarks", label: "Benchmarks" },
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
      className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color,box-shadow] duration-200 ease-out ${
        scrolled
          ? "bg-[#C0BEB0]/95 backdrop-blur-xl border-b border-[#0C261B]/30 shadow-[0_8px_24px_rgba(12,38,27,0.16)]"
          : "bg-[#CBC9BC]/95 backdrop-blur-xl border-b border-[#0C261B]/25"
      }`}
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
    >
      {/* Subtle amber-gold top hairline */}
      <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-[#0C261B]/35 via-[#9B6200]/75 to-[#0C261B]/35 pointer-events-none" />

      {/* Balanced 3-zone desktop layout inside max-w-7xl */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] md:gap-4">
        {/* Zone 1: Brand + desktop-wide status pill */}
        <div className="flex items-center gap-3.5 min-w-0 justify-self-start">
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#0C261B] border border-[#C99D3E]/60 flex items-center justify-center shadow-sm transition-transform duration-200 ease-out group-hover:scale-105 group-active:scale-95">
              <Gem className="w-4 h-4 text-[#E5C169]" />
            </div>
            <span className="font-display text-2xl text-[#0C261B] tracking-[0.12em] font-semibold leading-none whitespace-nowrap">
              Aurum
            </span>
          </Link>
          <BackendStatusPill className="hidden xl:inline-flex shrink-0" />
        </div>

        {/* Zone 2: Perfectly centered desktop nav links */}
        <div className="hidden md:flex items-center justify-center gap-8 text-sm font-body tracking-wide justify-self-center">
          {NAV_LINKS.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`relative py-1.5 whitespace-nowrap transition-[color,transform] duration-200 ease-out active:scale-[0.97] ${
                  isActive
                    ? "text-[#0C261B] font-semibold"
                    : "text-[#0C261B]/75 hover:text-[#9B6200] font-medium"
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    className="absolute -bottom-0.5 inset-x-0 h-[1.5px] bg-gradient-to-r from-[#0C261B] via-[#9B6200] to-[#0C261B]"
                  />
                )}
              </Link>
            );
          })}
        </div>

        {/* Zone 3: Right Concierge CTA / Mobile Menu Toggle */}
        <div className="flex items-center justify-end justify-self-end">
          <Link
            to="/discover"
            className="hidden md:inline-flex items-center gap-1.5 px-5 py-2 min-h-[38px] rounded-full text-xs font-medium tracking-[0.14em] uppercase whitespace-nowrap bg-[#0C261B] text-[#FAF5EC] border border-[#C99D3E]/55 hover:bg-[#103224] hover:border-[#E5C169] transition-[background-color,border-color,box-shadow,transform] duration-200 ease-out active:scale-[0.97] shadow-[0_6px_18px_rgba(12,38,27,0.22)]"
          >
            Concierge
            <ArrowUpRight className="w-3.5 h-3.5 text-[#E5C169]" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden w-11 h-11 rounded-xl border border-[#A6A493] bg-[#D5D3C7] flex items-center justify-center text-[#0C261B] hover:border-[#9B6200] transition-[border-color,background-color,transform] duration-150 ease-out active:scale-95"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Non-crowding status pill strip for tablet (768px–1279px) when backend is offline/degraded */}
      <div className="hidden sm:flex xl:hidden pointer-events-none justify-center absolute inset-x-0 top-full mt-2 px-4">
        <BackendStatusPill className="pointer-events-auto" />
      </div>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="md:hidden overflow-hidden border-t border-[#A6A493] bg-[#CBC9BC]/[0.98] backdrop-blur-2xl"
          >
            <div className="px-5 py-4 flex flex-col gap-1.5">
              {NAV_LINKS.map((link) => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`min-h-[44px] flex items-center px-4 py-2.5 rounded-xl text-sm font-body transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98] ${
                      isActive
                        ? "bg-[#0C261B] text-[#FAF5EC] font-medium border border-[#C99D3E]/45"
                        : "text-[#0C261B]/85 hover:bg-[#0C261B]/[0.07] hover:text-[#0C261B]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}

              <div className="pt-2.5 mt-1 border-t border-[#A6A493]/70 flex items-center justify-between gap-3">
                <Link
                  to="/discover"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-full text-xs font-body font-semibold tracking-[0.14em] uppercase bg-[#0C261B] text-[#FAF5EC] border border-[#C99D3E]/55 active:scale-[0.97] transition-[background-color,transform] duration-150"
                >
                  Concierge
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#E5C169]" />
                </Link>
                <BackendStatusPill className="sm:hidden shrink-0" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
};

export default Navbar;
