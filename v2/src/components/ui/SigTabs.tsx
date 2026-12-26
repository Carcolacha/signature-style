import { useId, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { motion } from "motion/react";

export interface SigTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: ReactNode;
  tabId?: string;
  panelId?: string;
}

export interface SigTabsProps<T extends string = string> {
  items: ReadonlyArray<SigTabItem<T>>;
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  compact?: boolean;
  className?: string;
}

export function SigTabs<T extends string = string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  compact = false,
  className = "",
}: SigTabsProps<T>) {
  const groupId = useId();
  const indicatorId = `sig-tab-pill-${groupId}`;
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % items.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = items.length - 1;

    if (nextIndex !== -1) {
      event.preventDefault();
      const target = items[nextIndex];
      if (target) {
        onChange(target.id);
        btnRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={[
        "inline-flex flex-wrap items-center gap-1 rounded-ui border border-hairline bg-inset p-1",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {items.map((item, idx) => {
        const selected = item.id === activeId;
        return (
          <button
            key={item.id}
            id={item.tabId}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={item.panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={[
              "relative inline-flex cursor-pointer items-center gap-1.5 rounded-ui font-medium whitespace-nowrap",
              "transition-[color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              compact ? "min-h-8 px-2.5 py-1 text-xs" : "min-h-9 px-3 py-1.5 text-sm",
              selected ? "text-on-accent" : "text-ink-muted hover:text-ink-bright",
            ].join(" ")}
          >
            {selected && (
              <motion.span
                layoutId={indicatorId}
                aria-hidden="true"
                transition={{ type: "spring", duration: 0.4, bounce: 0 }}
                className="pointer-events-none absolute inset-0 rounded-ui bg-accent"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.icon}
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
