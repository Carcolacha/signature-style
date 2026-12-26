import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export interface SigIconSwapProps {
  iconKey: string;
  children: ReactNode;
  className?: string;
}

export function SigIconSwap({ iconKey, children, className = "" }: SigIconSwapProps) {
  const reduced = useReducedMotion();

  return (
    <span className={`relative inline-flex h-4 w-4 shrink-0 items-center justify-center ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={iconKey}
          className="inline-flex items-center justify-center"
          initial={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.25, filter: "blur(4px)" }
          }
          animate={
            reduced
              ? { opacity: 1 }
              : { opacity: 1, scale: 1, filter: "blur(0px)" }
          }
          exit={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.25, filter: "blur(4px)" }
          }
          transition={{ type: "spring", duration: 0.3, bounce: 0 }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
