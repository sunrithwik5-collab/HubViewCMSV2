import { Activity } from "lucide-react";
import { motion } from "framer-motion";

export function Brand({ name = "4S Hospital", subtitle = "Excellence in Care" }: { name?: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-4">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
        className="relative"
      >
        <div className="absolute inset-0 rounded-2xl bg-primary-glow blur-lg opacity-50" />
        <div className="relative grid h-14 w-14 place-items-center rounded-2xl bg-gradient-primary shadow-glow">
          <Activity className="h-7 w-7 text-primary-foreground" strokeWidth={2.5} />
        </div>
      </motion.div>
      <div>
        <div className="font-display text-2xl font-bold leading-tight tracking-tight">{name}</div>
        <div className="text-xs uppercase tracking-[0.35em] text-muted-foreground">{subtitle}</div>
      </div>
    </div>
  );
}