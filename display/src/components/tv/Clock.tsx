import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

function Digit({ value }: { value: string }) {
  return (
    <span className="relative inline-block w-[0.62em] overflow-hidden text-center tabular-nums">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "-100%", opacity: 0, filter: "blur(6px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "100%", opacity: 0, filter: "blur(6px)" }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Clock({ compact = false }: { compact?: boolean }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hh = pad(now.getHours());
  const mm = pad(now.getMinutes());
  const ss = pad(now.getSeconds());
  const date = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className={compact ? "text-right" : "text-right"}>
      <div className="flex items-baseline justify-end gap-1 font-display font-semibold tracking-tight text-foreground">
        <span className={compact ? "text-4xl" : "text-6xl"}>
          <Digit value={hh[0]} />
          <Digit value={hh[1]} />
        </span>
        <motion.span
          animate={{ opacity: [1, 0.25, 1] }}
          transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
          className={compact ? "text-4xl text-primary-glow" : "text-6xl text-primary-glow"}
        >
          :
        </motion.span>
        <span className={compact ? "text-4xl" : "text-6xl"}>
          <Digit value={mm[0]} />
          <Digit value={mm[1]} />
        </span>
        <span className={compact ? "ml-1 text-xl text-muted-foreground" : "ml-2 text-2xl text-muted-foreground"}>
          <Digit value={ss[0]} />
          <Digit value={ss[1]} />
        </span>
      </div>
      <div className={compact ? "text-xs uppercase tracking-[0.3em] text-muted-foreground" : "text-sm uppercase tracking-[0.4em] text-muted-foreground"}>
        {date}
      </div>
    </div>
  );
}