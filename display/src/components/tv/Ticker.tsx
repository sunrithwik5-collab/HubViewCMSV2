import { motion } from "framer-motion";
import { Megaphone } from "lucide-react";

interface TickerProps {
  items: string[];
  label?: string;
  tone?: "primary" | "emergency" | "accent";
}

export function Ticker({ items, label = "Announcements", tone = "primary" }: TickerProps) {
  const toneClass =
    tone === "emergency"
      ? "bg-destructive text-destructive-foreground"
      : tone === "accent"
        ? "bg-gradient-accent text-accent-foreground"
        : "bg-gradient-primary text-primary-foreground";

  const doubled = [...items, ...items];

  return (
    <div className="relative flex h-20 items-center overflow-hidden glass-panel">
      <div className={`relative z-10 flex h-full items-center gap-3 px-8 ${toneClass}`}>
        <motion.div
          animate={{ rotate: [-8, 8, -8] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        >
          <Megaphone className="h-7 w-7" strokeWidth={2} />
        </motion.div>
        <span className="text-sm font-semibold uppercase tracking-[0.35em]">{label}</span>
        <div className="absolute -right-6 top-0 h-full w-12 skew-x-[-18deg] bg-inherit" />
      </div>
      <div className="ticker-mask relative flex-1 overflow-hidden">
        <motion.div
          className="flex w-max items-center gap-16 whitespace-nowrap pl-12 text-2xl font-medium text-foreground"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 55, repeat: Infinity, ease: "linear" }}
        >
          {doubled.map((item, i) => (
            <span key={i} className="flex items-center gap-16">
              {item}
              <span className="inline-block h-2 w-2 rounded-full bg-primary-glow shadow-glow" />
            </span>
          ))}
        </motion.div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-background to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-background to-transparent" />
      </div>
    </div>
  );
}