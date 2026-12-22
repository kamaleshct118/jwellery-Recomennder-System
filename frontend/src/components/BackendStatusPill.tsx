import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { WifiOff, AlertCircle } from "lucide-react";
import { checkHealth, HealthResponse } from "@/services/api";

interface BackendStatusPillProps {
  className?: string;
}

const BackendStatusPill = ({ className = "" }: BackendStatusPillProps) => {
  const [status, setStatus] = useState<"checking" | "online" | "degraded" | "offline">("checking");
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    let mounted = true;

    const check = async () => {
      try {
        const res = await checkHealth();
        if (!mounted) return;
        setHealth(res);
        if (res.ready && res.encoder_ready && res.index_ready) {
          setStatus("online");
        } else {
          setStatus("degraded");
        }
      } catch {
        if (!mounted) return;
        setStatus("offline");
      }
    };

    check();
    const interval = setInterval(check, 45000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const isVisible = status === "offline" || status === "degraded";
  const isOffline = status === "offline";
  const label = isOffline
    ? "API Offline"
    : !health?.index_ready || !health?.encoder_ready
      ? "Search Warming Up"
      : !health?.gemini_ready
        ? "AI Fallback Mode"
        : "API Degraded";

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -4, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.96 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-body font-medium tracking-wide border backdrop-blur-xl shadow-[0_6px_18px_rgba(21,61,57,0.08)] ${
            isOffline
              ? "bg-[#fcf3f2]/95 border-[#c9847c]/60 text-[#7a2320]"
              : "bg-[#fbf5e6]/95 border-[#c99d3e]/55 text-[#6e4b12]"
          } ${className}`}
          title={
            isOffline
              ? "Cannot reach the Aurum backend server."
              : "Some backend services are degraded or still initializing."
          }
          role="status"
          aria-live="polite"
        >
          <span
            className={`relative flex h-1.5 w-1.5 shrink-0`}
            aria-hidden="true"
          >
            <span
              className={`absolute inline-flex h-full w-full rounded-full opacity-70 animate-ping ${
                isOffline ? "bg-[#b03a35]" : "bg-[#c99d3e]"
              }`}
            />
            <span
              className={`relative inline-flex rounded-full h-1.5 w-1.5 ${
                isOffline ? "bg-[#982a26]" : "bg-[#a87a24]"
              }`}
            />
          </span>
          {isOffline ? (
            <WifiOff className="w-3 h-3 text-[#982a26] shrink-0" />
          ) : (
            <AlertCircle className="w-3 h-3 text-[#7A5312] shrink-0" />
          )}
          <span>{label}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BackendStatusPill;
