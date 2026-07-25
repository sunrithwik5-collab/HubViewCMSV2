import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LoadingBoot } from "./LoadingBoot";

export function Stage({ children, label }: { children: ReactNode; label?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 1200);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="relative h-screen w-full overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 hospital-grid opacity-30" />
      <div className="pointer-events-none absolute -top-40 left-1/3 h-[600px] w-[600px] rounded-full bg-primary/20 blur-[160px]" />
      <div className="pointer-events-none absolute -bottom-40 right-0 h-[500px] w-[500px] rounded-full bg-secondary/15 blur-[160px]" />
      <AnimatePresence>{!ready && <LoadingBoot label={label} />}</AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 mx-auto flex h-full w-full max-w-[1920px] flex-col"
      >
        {children}
      </motion.div>
    </div>
  );
}