import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import {
  CommandPalette,
  Icon,
  ThemeProvider,
  ToastProvider,
  isTypingTarget,
  useToast,
} from "@carcolacha/signature-style/react";
import type { CommandEntry, IconName } from "@carcolacha/signature-style/react";
import { useSigTheme } from "../../playground/use-sig-theme.js";
import { ShortcutModal } from "../../playground/components/ShortcutModal.js";
import { useV5Workspace } from "./data/workspace.js";
import type { V5View } from "./data/workspace.js";
import { WorkbenchView } from "./views/WorkbenchView.js";
import type { AestheticPack } from "./views/MediaDecksView.js";

const GraphAtelierView = lazy(() =>
  import("./views/GraphAtelierView.js").then((m) => ({ default: m.GraphAtelierView })),
);
const PlannerStudioView = lazy(() =>
  import("./views/PlannerStudioView.js").then((m) => ({ default: m.PlannerStudioView })),
);
const MotionLabView = lazy(() =>
  import("../../playground/components/MotionLab.js").then((m) => ({ default: m.MotionLabView })),
);
const PatternWorkbenchView = lazy(() =>
  import("./views/PatternWorkbenchView.js").then((m) => ({ default: m.PatternWorkbenchView })),
);
const TemplatesLabView = lazy(() =>
  import("./views/TemplatesLabView.js").then((m) => ({ default: m.TemplatesLabView })),
);
const IndexAtlasView = lazy(() =>
  import("./views/IndexAtlasView.js").then((m) => ({ default: m.IndexAtlasView })),
);
const CodexConsoleView = lazy(() =>
  import("./views/CodexConsoleView.js").then((m) => ({ default: m.CodexConsoleView })),
);
const EcosystemHubView = lazy(() =>
  import("./views/EcosystemHubView.js").then((m) => ({ default: m.EcosystemHubView })),
);
const MediaDecksView = lazy(() =>
  import("./views/MediaDecksView.js").then((m) => ({ default: m.MediaDecksView })),
);
const KnowledgeSuiteView = lazy(() =>
  import("./views/KnowledgeSuiteView.js").then((m) => ({ default: m.KnowledgeSuiteView })),
);

const HASH_TO_VIEW: Record<string, V5View> = {
  "": "workbench",
  "#": "workbench",
  "#/": "workbench",
  "#/workbench": "workbench",
  "#/dashboard": "workbench",
  "#/graph": "graph",
  "#/planner": "planner",
  "#/motion": "motion",
  "#/studio": "studio",
  "#/templates": "templates",
  "#/media": "media",
  "#/knowledge": "knowledge",
  "#/index": "index",
  "#/codex": "codex",
  "#/ecosystem": "ecosystem",
};

const VIEW_TO_HASH: Record<V5View, string> = {
  workbench: "#/",
  graph: "#/graph",
  planner: "#/planner",
  motion: "#/motion",
  studio: "#/studio",
  templates: "#/templates",
  media: "#/media",
  knowledge: "#/knowledge",
  index: "#/index",
  codex: "#/codex",
  ecosystem: "#/ecosystem",
};

interface NavEntry {
  view: V5View;
  label: string;
  jpLabel: string;
  icon: IconName;
  shortcut: string;
  group: "Workspaces" | "Laboratories" | "Reference";
}

const NAV_ENTRIES: ReadonlyArray<NavEntry> = [
  { view: "workbench", label: "Workbench", jpLabel: "作業台", icon: "Gauge", shortcut: "1", group: "Workspaces" },
  { view: "graph", label: "Graph Studio", jpLabel: "構造図", icon: "Waypoints", shortcut: "2", group: "Workspaces" },
  { view: "planner", label: "Analytics & Planner", jpLabel: "計画表", icon: "ChartColumn", shortcut: "3", group: "Workspaces" },
  { view: "knowledge", label: "Math, Docs & Sheets", jpLabel: "数理・文書", icon: "BookOpen", shortcut: "k", group: "Workspaces" },
  { view: "motion", label: "Motion Lab", jpLabel: "動態実験", icon: "Activity", shortcut: "4", group: "Laboratories" },
  { view: "studio", label: "Pattern Studio", jpLabel: "部品工房", icon: "Shapes", shortcut: "5", group: "Laboratories" },
  { view: "templates", label: "Templates", jpLabel: "雛形", icon: "LayoutTemplate", shortcut: "6", group: "Laboratories" },
  { view: "media", label: "Media & Decks", jpLabel: "映像・発表", icon: "Film", shortcut: "0", group: "Laboratories" },
  { view: "index", label: "Master Index", jpLabel: "総目録", icon: "LayoutGrid", shortcut: "7", group: "Reference" },
  { view: "codex", label: "AI Codex", jpLabel: "人工知能典", icon: "Terminal", shortcut: "8", group: "Reference" },
  { view: "ecosystem", label: "API & Tool Hub", jpLabel: "道具箱", icon: "Compass", shortcut: "9", group: "Reference" },
];

const GROUPS: ReadonlyArray<NavEntry["group"]> = ["Workspaces", "Laboratories", "Reference"];

const GROUP_JP: Record<NavEntry["group"], string> = {
  Workspaces: "作業場",
  Laboratories: "実験室",
  Reference: "資料館",
};

const THEME_JP: Record<string, string> = {
  mocha: "抹茶",
  oled: "漆黒",
  daylight: "白昼",
};

const WAYBAR_WORKSPACES: ReadonlyArray<{ kanji: string; view: V5View; label: string }> = [
  { kanji: "一", view: "workbench", label: "Workbench" },
  { kanji: "二", view: "graph", label: "Graph Studio" },
  { kanji: "三", view: "media", label: "Media & Decks" },
  { kanji: "四", view: "knowledge", label: "Math, Docs & Sheets" },
  { kanji: "五", view: "codex", label: "AI Codex" },
];

function formatWaybarClock(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AtelierShell />
      </ToastProvider>
    </ThemeProvider>
  );
}

function AtelierShell() {
  const toast = useToast();
  const sig = useSigTheme();
  const workspace = useV5Workspace((kind, msg) => toast(kind, msg));

  const [view, setView] = useState<V5View>(() => HASH_TO_VIEW[window.location.hash] ?? "workbench");
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [motionLive, setMotionLive] = useState(true);
  const [aesthetic, setAesthetic] = useState<AestheticPack>(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem("sig-v5-aesthetic") : null;
    return saved === "pixel" || saved === "anime" ? saved : "atelier";
  });
  const [waybarClock, setWaybarClock] = useState<string>(() => formatWaybarClock());

  useEffect(() => {
    if (aesthetic !== "anime") return undefined;
    setWaybarClock(formatWaybarClock());
    const id = window.setInterval(() => setWaybarClock(formatWaybarClock()), 30_000);
    return () => window.clearInterval(id);
  }, [aesthetic]);

  useEffect(() => {
    document.documentElement.dataset.aesthetic = aesthetic;
    try {
      window.localStorage.setItem("sig-v5-aesthetic", aesthetic);
    } catch {
      // ignore storage errors
    }
  }, [aesthetic]);

  const navigate = useCallback((next: V5View) => {
    setView(next);
    setMobileNavOpen(false);
    const targetHash = VIEW_TO_HASH[next];
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, "", targetHash);
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setView(HASH_TO_VIEW[window.location.hash] ?? "workbench");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Global motion attribute: MotionLabView owns data-sig-motion on #/motion;
  // AtelierShell enforces live/reduced on all other views so Windows desktops
  // with animation effects turned off still see GPU springs when Live is active.
  useEffect(() => {
    if (view === "motion") return undefined;
    const osReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!motionLive) {
      document.documentElement.setAttribute("data-sig-motion", "reduced");
    } else if (osReduced) {
      document.documentElement.setAttribute("data-sig-motion", "force");
    } else {
      document.documentElement.removeAttribute("data-sig-motion");
    }
    return undefined;
  }, [view, motionLive]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      if (event.key === "?") {
        setShortcutsOpen((o) => !o);
        return;
      }
      const match = NAV_ENTRIES.find((n) => n.shortcut === event.key);
      if (match !== undefined && !event.metaKey && !event.ctrlKey && !event.altKey) {
        navigate(match.view);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  const commands = useMemo<CommandEntry[]>(
    () => [
      ...NAV_ENTRIES.map((entry) => ({
        id: `v5-go-${entry.view}`,
        label: `Go to ${entry.label}`,
        keywords: `${entry.label.toLowerCase()} ${entry.view} ${entry.group.toLowerCase()}`,
        icon: entry.icon,
        hint: entry.shortcut,
        run: () => navigate(entry.view),
      })),
      {
        id: "v5-theme-mocha",
        label: "Theme: Mocha",
        keywords: "theme mocha dark",
        icon: "Palette",
        run: () => sig.setTheme("mocha"),
      },
      {
        id: "v5-theme-oled",
        label: "Theme: OLED",
        keywords: "theme oled black",
        icon: "Moon",
        run: () => sig.setTheme("oled"),
      },
      {
        id: "v5-theme-daylight",
        label: "Theme: Daylight",
        keywords: "theme daylight light",
        icon: "Sun",
        run: () => sig.setTheme("daylight"),
      },
      {
        id: "v5-aesthetic-atelier",
        label: "Aesthetic: Atelier",
        keywords: "aesthetic atelier default style",
        icon: "Layers",
        run: () => setAesthetic("atelier"),
      },
      {
        id: "v5-aesthetic-pixel",
        label: "Aesthetic: Pixel 16-bit",
        keywords: "aesthetic pixel retro 16bit style",
        icon: "Grid3x3",
        run: () => setAesthetic("pixel"),
      },
      {
        id: "v5-aesthetic-anime",
        label: "Aesthetic: Sakura Japanese (桜OS)",
        keywords: "aesthetic anime japanese sakura wafu hyprland manga style",
        icon: "Wand",
        run: () => setAesthetic("anime"),
      },
      {
        id: "v5-toggle-motion",
        label: motionLive ? "Switch Motion to Reduced" : "Switch Motion to Live",
        keywords: "motion reduced live animation",
        icon: "Activity",
        run: () => setMotionLive((m) => !m),
      },
      {
        id: "v5-download-css",
        label: "Download tokens.css",
        keywords: "download tokens css export",
        icon: "Download",
        run: () => {
          sig.downloadTokensCss();
          toast("success", "Downloaded tokens.css.");
        },
      },
    ],
    [navigate, sig, motionLive, toast],
  );

  const activeEntry = NAV_ENTRIES.find((n) => n.view === view) ?? NAV_ENTRIES[0];

  return (
    <div
      className="v5-shell"
      data-rail-collapsed={railCollapsed ? "true" : "false"}
      data-mobile-nav={mobileNavOpen ? "open" : "closed"}
    >
      {/* Mobile sticky bar */}
      <header className="v5-mobile-bar">
        <button
          type="button"
          className="v5-seg-btn"
          aria-label="Open navigation menu"
          onClick={() => setMobileNavOpen((o) => !o)}
        >
          Menu
        </button>
        <strong style={{ fontSize: "0.9375rem" }}>{activeEntry.label}</strong>
        <button
          type="button"
          className="v5-seg-btn"
          onClick={() => setPaletteOpen(true)}
        >
          ⌘K
        </button>
      </header>

      <div
        className="v5-mobile-backdrop"
        aria-hidden="true"
        onClick={() => setMobileNavOpen(false)}
      />

      {/* Precision Architectural Rail */}
      <aside className="v5-rail" aria-label="Studio navigation">
        <div className="v5-rail__brand">
          <div className="v5-rail__logo">
            <span className="v5-rail__monogram" aria-hidden="true">
              {aesthetic === "anime" ? "桜" : "S5"}
            </span>
            <span className="v5-rail__logo-text">
              {aesthetic === "anime" ? "桜スタジオ" : "Signature Atelier"}
            </span>
          </div>
          <button
            type="button"
            className="v5-rail__collapse-btn"
            aria-label={railCollapsed ? "Expand rail" : "Collapse rail"}
            data-testid="v5-rail-collapse"
            onClick={() => setRailCollapsed((c) => !c)}
          >
            <Icon name={railCollapsed ? "ChevronRight" : "ChevronLeft"} size={14} />
          </button>
        </div>

        <nav className="v5-rail__groups" aria-label="Views">
          {GROUPS.map((group) => (
            <div key={group} className="v5-rail__group">
              <span className="v5-rail__group-label">
                {aesthetic === "anime" ? `${GROUP_JP[group]} · ${group}` : group}
              </span>
              {NAV_ENTRIES.filter((n) => n.group === group).map((entry) => (
                <button
                  key={entry.view}
                  type="button"
                  className="v5-rail__nav-btn"
                  aria-current={view === entry.view ? "page" : undefined}
                  data-testid={`v5-nav-${entry.view}`}
                  title={entry.label}
                  onClick={() => navigate(entry.view)}
                >
                  <Icon name={entry.icon} size={16} />
                  <span className="v5-rail__nav-label">{entry.label}</span>
                  <kbd className="v5-rail__kbd">{entry.shortcut}</kbd>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="v5-rail__dial" aria-label="Surface dial">
          <div className="v5-rail__seg" role="group" aria-label="Theme">
            {(["mocha", "oled", "daylight"] as const).map((t) => (
              <button
                key={t}
                type="button"
                className="v5-rail__seg-btn"
                aria-pressed={sig.theme === t}
                data-testid={`v5-theme-${t}`}
                onClick={() => sig.setTheme(t)}
              >
                {t === "mocha" ? "Mocha" : t === "oled" ? "OLED" : "Light"}
              </button>
            ))}
          </div>

          <div className="v5-rail__seg v5-rail__seg--2" role="group" aria-label="Corner radius">
            <button
              type="button"
              className="v5-rail__seg-btn"
              aria-pressed={sig.radius === "standard"}
              onClick={() => sig.setRadius("standard")}
            >
              Standard
            </button>
            <button
              type="button"
              className="v5-rail__seg-btn"
              aria-pressed={sig.radius === "sharp"}
              onClick={() => sig.setRadius("sharp")}
            >
              Sharp
            </button>
          </div>

          <div className="v5-rail__seg v5-rail__seg--2" role="group" aria-label="Motion mode">
            <button
              type="button"
              className="v5-rail__seg-btn"
              aria-pressed={motionLive}
              data-testid="v5-motion-live"
              onClick={() => setMotionLive(true)}
            >
              Motion Live
            </button>
            <button
              type="button"
              className="v5-rail__seg-btn"
              aria-pressed={!motionLive}
              data-testid="v5-motion-reduced"
              onClick={() => setMotionLive(false)}
            >
              Reduced
            </button>
          </div>

          <div className="v5-rail__seg" role="group" aria-label="Aesthetic pack">
            {(["atelier", "pixel", "anime"] as const).map((pack) => (
              <button
                key={pack}
                type="button"
                className="v5-rail__seg-btn"
                aria-pressed={aesthetic === pack}
                data-testid={`v5-aesthetic-${pack}`}
                onClick={() => setAesthetic(pack)}
              >
                {pack === "atelier" ? "Atelier" : pack === "pixel" ? "Pixel" : "Anime"}
              </button>
            ))}
          </div>

          <div className="v5-rail__actions">
            <button
              type="button"
              className="v5-rail__action-link"
              data-testid="v5-cmd-trigger"
              onClick={() => setPaletteOpen(true)}
            >
              Commands ⌘K
            </button>
            <a
              className="v5-rail__action-link"
              href="/AGENTS.md"
              target="_blank"
              rel="noreferrer"
            >
              AGENTS.md
            </a>
            <a
              className="v5-rail__action-link"
              href="http://localhost:5173/"
              target="_blank"
              rel="noreferrer"
            >
              v4
            </a>
          </div>
        </div>
      </aside>

      {/* Main Workspace Stage */}
      <div className="v5-main" data-fullbleed={view === "graph" ? "true" : undefined}>
        {aesthetic === "anime" && (
          <>
            <div className="v5-jp-tategaki" aria-hidden="true">
              桜デザイン体系・第五版
            </div>
            <div className="v5-waybar" role="region" aria-label="Sakura Waybar HUD" data-testid="v5-waybar">
              <div className="v5-waybar__pill" role="group" aria-label="Hyprland workspaces">
                {WAYBAR_WORKSPACES.map((ws) => (
                  <button
                    key={ws.view}
                    type="button"
                    className="v5-waybar__ws"
                    aria-current={view === ws.view ? "page" : undefined}
                    aria-label={`${ws.label} workspace`}
                    title={`${ws.kanji} · ${ws.label}`}
                    data-testid={`v5-waybar-${ws.view}`}
                    onClick={() => navigate(ws.view)}
                  >
                    {ws.kanji}
                  </button>
                ))}
              </div>
              <div className="v5-waybar__pill">
                <span className="v5-waybar__accent">✿</span>
                <span>桜OS :: {activeEntry.jpLabel} ({activeEntry.label})</span>
              </div>
              <div className="v5-waybar__pill">
                <span className="v5-waybar__accent">和・桜</span>
                <span className="v5-waybar__chip">theme:{THEME_JP[sig.theme] ?? sig.theme}</span>
                <span className="v5-waybar__chip">60fps</span>
                <span className="v5-waybar__chip">{waybarClock}</span>
              </div>
            </div>
          </>
        )}
        <Suspense fallback={<div className="v5-container"><p className="v5-panel__meta">Loading workspace...</p></div>}>
          {view === "workbench" ? (
            <WorkbenchView
              badges={sig.badges}
              onDownloadCss={() => {
                sig.downloadTokensCss();
                toast("success", "Downloaded tokens.css.");
              }}
              onCopyCss={() => {
                sig.copyTokensCss().then((ok) =>
                  toast(ok ? "success" : "error", ok ? "Copied CSS variables." : "Clipboard unavailable."),
                );
              }}
            />
          ) : view === "graph" ? (
            <GraphAtelierView
              workspace={workspace}
              globalMotionLive={motionLive}
              onToggleGlobalMotion={() => setMotionLive((m) => !m)}
            />
          ) : view === "planner" ? (
            <PlannerStudioView workspace={workspace} />
          ) : view === "motion" ? (
            <div className="v5-container">
              <header className="v5-view-head">
                <div className="v5-view-head__titles">
                  <h1 className="v5-view-head__title">Motion Lab</h1>
                  <p className="v5-view-head__sub">
                    Kinetic Playground v2 — GPU-only springs, stagger choreography, rAF physics, and harmonic beacons.
                  </p>
                </div>
              </header>
              <MotionLabView />
            </div>
          ) : view === "studio" ? (
            <PatternWorkbenchView />
          ) : view === "templates" ? (
            <TemplatesLabView />
          ) : view === "media" ? (
            <MediaDecksView aesthetic={aesthetic} />
          ) : view === "knowledge" ? (
            <KnowledgeSuiteView />
          ) : view === "index" ? (
            <IndexAtlasView onNavigate={navigate} />
          ) : view === "ecosystem" ? (
            <EcosystemHubView />
          ) : (
            <CodexConsoleView activeTheme={sig.theme} />
          )}
        </Suspense>
      </div>

      <CommandPalette
        commands={commands}
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpen={() => setPaletteOpen(true)}
      />
      {shortcutsOpen && <ShortcutModal onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
}
