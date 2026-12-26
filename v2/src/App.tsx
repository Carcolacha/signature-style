import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Command } from "lucide-react";
import { SignatureV2Provider, useSignatureV2 } from "./engine/SignatureV2Context";
import { FLAVOR_LIST } from "./engine/tokens";
import { exportTailwindV4Css } from "./engine/exporters";
import { SigTabs } from "./components/ui/SigTabs";
import { SigToastProvider, useV2Toast } from "./components/ui/SigToast";
import { SigCommandPalette } from "./components/ui/SigCommandPalette";
import type { PaletteCommand } from "./components/ui/SigCommandPalette";
import { CustomizerStudioView } from "./views/CustomizerStudioView";
import { ComponentWorkbenchView } from "./views/ComponentWorkbenchView";
import { MotionLabV2View } from "./views/MotionLabV2View";
import { A11yAuditorView } from "./views/A11yAuditorView";
import { DiagramsDecksView } from "./views/DiagramsDecksView";

type StudioViewId = "customizer" | "components" | "motion" | "a11y" | "diagrams";

const VIEW_TABS: ReadonlyArray<{ id: StudioViewId; label: string; title: string }> = [
  { id: "customizer", label: "Customizer", title: "Customizer — Signature Style v2" },
  { id: "components", label: "Components", title: "Components — Signature Style v2" },
  { id: "motion", label: "Motion Lab", title: "Motion Lab — Signature Style v2" },
  { id: "a11y", label: "A11y Audit", title: "A11y Audit — Signature Style v2" },
  { id: "diagrams", label: "Diagrams & Deck", title: "Diagrams & Deck — Signature Style v2" },
];

export function App() {
  return (
    <SignatureV2Provider>
      <SigToastProvider>
        <StudioShell />
      </SigToastProvider>
    </SignatureV2Provider>
  );
}

function StudioShell() {
  const { state, resolvedTokens, setFlavor, setMotionMode } = useSignatureV2();
  const { notify } = useV2Toast();
  const [view, setView] = useState<StudioViewId>("customizer");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const shouldFocusMainRef = useRef(false);

  const shortcutHint = useMemo(() => {
    if (typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.platform)) {
      return "⌘K";
    }
    return "Ctrl+K";
  }, []);

  const navigate = useCallback((next: StudioViewId) => {
    shouldFocusMainRef.current = true;
    setView(next);
    const meta = VIEW_TABS.find((t) => t.id === next);
    if (meta) {
      document.title = meta.title;
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    if (!shouldFocusMainRef.current) return;
    shouldFocusMainRef.current = false;
    mainRef.current?.focus({ preventScroll: true });
  }, [view]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const commands = useMemo<PaletteCommand[]>(
    () => [
      ...VIEW_TABS.map((t) => ({
        id: `view-${t.id}`,
        label: `Open ${t.label}`,
        group: "Views",
        keywords: `${t.id} ${t.label}`,
        run: () => navigate(t.id),
      })),
      ...FLAVOR_LIST.map((f) => ({
        id: `flavor-${f.id}`,
        label: `Flavor: ${f.name}`,
        group: "Themes",
        keywords: `${f.id} ${f.name} theme flavor`,
        run: () => {
          setFlavor(f.id);
          notify(`Switched flavor to ${f.name}.`, "success");
        },
      })),
      {
        id: "toggle-motion",
        label: state.motionMode === "reduced" ? "Enable live motion" : "Enable reduced motion",
        group: "Motion",
        keywords: "motion reduced animation accessibility",
        run: () => setMotionMode(state.motionMode === "reduced" ? "live" : "reduced"),
      },
      {
        id: "copy-tw",
        label: "Copy Tailwind CSS v4 tokens",
        group: "Export",
        keywords: "copy export tailwind css tokens",
        run: async () => {
          try {
            await navigator.clipboard.writeText(exportTailwindV4Css(state, resolvedTokens));
            notify("Copied Tailwind CSS v4 theme block.", "success");
          } catch {
            notify("Clipboard access unavailable.", "error");
          }
        },
      },
    ],
    [navigate, notify, resolvedTokens, setFlavor, setMotionMode, state],
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-ui focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-accent"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-ui bg-accent text-xs font-bold text-on-accent"
              aria-hidden="true"
            >
              S2
            </span>
            <span className="text-base font-semibold tracking-tight text-ink-bright">
              Signature v2
            </span>
          </div>

          <SigTabs
            items={VIEW_TABS}
            activeId={view}
            onChange={navigate}
            ariaLabel="Studio sections"
            compact
            className="order-3 w-full justify-start overflow-x-auto lg:order-2 lg:w-auto"
          />

          <div className="order-2 flex items-center gap-2 lg:order-3">
            <div
              className="hidden items-center gap-0.5 rounded-ui border border-hairline bg-inset p-0.5 sm:inline-flex"
              role="group"
              aria-label="Quick flavor switcher"
            >
              {FLAVOR_LIST.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={state.flavor === f.id}
                  onClick={() => setFlavor(f.id)}
                  className={[
                    "cursor-pointer rounded-ui px-2 py-1 text-xs font-medium whitespace-nowrap",
                    "transition-[background-color,color] duration-150 ease-out",
                    state.flavor === f.id
                      ? "bg-surface text-ink-bright"
                      : "text-ink-muted hover:text-ink-bright",
                  ].join(" ")}
                >
                  {f.id === "editorial" ? "Ink" : f.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-keyshortcuts="Control+K Meta+K"
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-ui border border-hairline-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink-bright transition-[background-color,border-color] duration-150 ease-out hover:bg-inset"
            >
              <Command className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              <span className="hidden sm:inline">Commands</span>
              <span className="sr-only sm:hidden">Open command palette</span>
              <kbd
                aria-hidden="true"
                className="hidden rounded border border-hairline bg-inset px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted sm:inline"
              >
                {shortcutHint}
              </kbd>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" ref={mainRef} tabIndex={-1} className="pb-12">
        {view === "customizer" && <CustomizerStudioView />}
        {view === "components" && <ComponentWorkbenchView />}
        {view === "motion" && <MotionLabV2View />}
        {view === "a11y" && <A11yAuditorView />}
        {view === "diagrams" && <DiagramsDecksView />}
      </main>

      <SigCommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        commands={commands}
      />
    </div>
  );
}
