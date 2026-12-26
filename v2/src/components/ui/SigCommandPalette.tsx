import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { SigDialog } from "./SigDialog";

export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  keywords: string;
  run: () => void;
}

export interface SigCommandPaletteProps {
  open: boolean;
  onClose: () => void;
  commands: ReadonlyArray<PaletteCommand>;
}

export function SigCommandPalette({ open, onClose, commands }: SigCommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listboxId = useId();
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q),
    );
  }, [commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const handleClose = () => {
    setQuery("");
    setActiveIndex(0);
    onClose();
  };

  const activeCmd = filtered[activeIndex];
  const activeOptionId = activeCmd ? `${listboxId}-opt-${activeCmd.id}` : undefined;

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(filtered.length - 1);
    } else if (e.key === "Enter" && activeCmd) {
      e.preventDefault();
      activeCmd.run();
      handleClose();
    }
  };

  return (
    <SigDialog
      open={open}
      onClose={handleClose}
      title="Command Palette"
      description="Jump to any studio view, switch flavors, or export tokens. Use Up/Down and Enter."
      maxWidthClass="max-w-lg"
    >
      <div className="flex flex-col gap-3">
        <label className="flex items-center gap-2 rounded-ui border border-hairline-strong bg-inset px-3 py-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          <span className="sr-only">Filter commands</span>
          <input
            type="search"
            autoFocus
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeOptionId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Type a view, flavor, or action..."
            className="w-full rounded-ui bg-transparent text-sm text-ink-bright placeholder:text-ink-muted"
          />
        </label>

        <ul
          id={listboxId}
          className="flex max-h-72 flex-col gap-1 overflow-y-auto"
          role="listbox"
          aria-label="Commands"
        >
          {filtered.length === 0 ? (
            <li role="presentation" className="px-3 py-4 text-center text-sm text-ink-muted">
              No matching commands.
            </li>
          ) : (
            filtered.map((cmd, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li
                  key={cmd.id}
                  id={`${listboxId}-opt-${cmd.id}`}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    cmd.run();
                    handleClose();
                  }}
                  className={[
                    "flex w-full cursor-pointer items-center justify-between rounded-ui px-3 py-2.5 text-left text-sm transition-[background-color,color] duration-150 ease-out",
                    isActive
                      ? "bg-inset text-ink-bright outline-2 outline-offset-[-2px] outline-accent"
                      : "text-ink hover:bg-inset hover:text-ink-bright",
                  ].join(" ")}
                >
                  <span>{cmd.label}</span>
                  <span className="text-xs text-ink-muted">{cmd.group}</span>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </SigDialog>
  );
}
