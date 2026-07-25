import { motion } from "framer-motion";
import { Activity } from "lucide-react";

export function LoadingBoot({ label = "Initializing Display" }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
      <div className="absolute inset-0 hospital-grid opacity-40 animate-grid-drift" />
      <div className="relative flex flex-col items-center gap-6">
        <div className="relative">
          <span className="absolute inset-0 animate-pulse-ring rounded-3xl bg-primary-glow" />
          <span className="absolute inset-0 animate-pulse-ring rounded-3xl bg-primary-glow" style={{ animationDelay: "0.8s" }} />
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            className="relative grid h-24 w-24 place-items-center rounded-3xl bg-gradient-primary shadow-glow"
          >
            <Activity className="h-12 w-12 text-primary-foreground" strokeWidth={2.5} />
          </motion.div>
        </div>
        <div className="text-sm uppercase tracking-[0.45em] text-muted-foreground">{label}</div>
        <div className="relative h-1 w-56 overflow-hidden rounded-full bg-white/10">
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: "100%" }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
            className="h-full w-1/2 rounded-full bg-gradient-accent"
          />
        </div>
      </div>
    </div>
  );
}