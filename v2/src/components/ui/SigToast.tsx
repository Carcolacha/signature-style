import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AlertTriangle, Check, Info, X } from "lucide-react";

export type ToastTone = "success" | "info" | "error";

interface ToastEntry {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  notify: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function SigToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastEntry | null>(null);
  const timerRef = useRef<number | null>(null);
  const idRef = useRef(0);

  const dismiss = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const notify = useCallback((message: string, tone: ToastTone = "info") => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    idRef.current += 1;
    setToast({ id: idRef.current, message, tone });

    // Error toasts stay until dismissed (WCAG 2.2.2)
    if (tone !== "error") {
      timerRef.current = window.setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, 3200);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      {/* Stable empty live region mounted before text updates */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2"
      >
        {toast && (
          <div
            key={toast.id}
            className={[
              "pointer-events-auto flex items-center gap-3 rounded-ui border bg-surface px-4 py-3 text-sm text-ink-bright",
              toast.tone === "error" ? "border-sig-crimson" : "border-hairline-strong",
            ].join(" ")}
          >
            <span className="shrink-0" aria-hidden="true">
              {toast.tone === "success" ? (
                <Check className="h-4 w-4 text-accent-alt" />
              ) : toast.tone === "error" ? (
                <AlertTriangle className="h-4 w-4 text-sig-crimson" />
              ) : (
                <Info className="h-4 w-4 text-accent" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              {toast.tone === "error" && (
                <span className="mr-1 font-semibold text-sig-crimson">Error:</span>
              )}
              {toast.message}
            </span>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss notification"
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-ui text-ink-muted transition-[background-color,color] duration-150 ease-out hover:bg-inset hover:text-ink-bright"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useV2Toast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useV2Toast must be used inside <SigToastProvider>");
  }
  return ctx;
}
