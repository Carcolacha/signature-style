import { useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType } from "react";
import { Button, Tabs, useToast } from "@carcolacha/signature-style/react";
import { PAGE_TEMPLATES } from "../../../playground/template-registry.js";
import { PROJECT_STARTER_SOURCE, ProjectStarterTemplate } from "../data/projectStarter.js";

type BlueprintId = "telemetry" | "microlab" | "starter";

interface BlueprintEntry {
  id: BlueprintId;
  name: string;
  description: string;
  Component: ComponentType;
  source: string;
  cli: string;
}

const BLUEPRINTS: ReadonlyArray<BlueprintEntry> = [
  ...PAGE_TEMPLATES.map((tpl) => ({
    id: tpl.id as BlueprintId,
    name: tpl.name,
    description: tpl.description,
    Component: tpl.Component,
    source: tpl.source,
    cli: `npx @carcolacha/signature-style init --template ${tpl.id}`,
  })),
  {
    id: "starter",
    name: "Project Starter Workspace",
    description: "Adaptable starter page with live deliverables ledger, StatRing readiness, and ThemeProvider readiness.",
    Component: ProjectStarterTemplate,
    source: PROJECT_STARTER_SOURCE,
    cli: "npx @carcolacha/signature-style init",
  },
];

const VIEWPORT_WIDTHS: Record<"desktop" | "tablet" | "mobile", string> = {
  desktop: "100%",
  tablet: "768px",
  mobile: "375px",
};

export function TemplatesLabView() {
  const toast = useToast();
  const [activeId, setActiveId] = useState<BlueprintId>("telemetry");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [theme, setTheme] = useState<"mocha" | "oled" | "daylight">("mocha");
  const [mode, setMode] = useState<"preview" | "code">("preview");
  const [inspectGrid, setInspectGrid] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [stageWidth, setStageWidth] = useState(0);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const active = BLUEPRINTS.find((b) => b.id === activeId) ?? BLUEPRINTS[0];

  useEffect(() => {
    const el = stageRef.current;
    if (el === null) return undefined;
    setStageWidth(Math.round(el.getBoundingClientRect().width));
    if (typeof ResizeObserver === "undefined") return undefined;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) setStageWidth(Math.round(entry.contentRect.width));
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const tierLabel = stageWidth >= 1024 ? "Desktop Grid" : stageWidth >= 640 ? "Tablet 2-Col" : "Mobile Stack";
  const stats = useMemo(() => {
    const lines = active.source === "" ? 0 : active.source.split("\n").length;
    const kb = (active.source.length / 1024).toFixed(1);
    return { lines, kb };
  }, [active.source]);

  const copyText = (text: string, msg: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => toast("success", msg))
      .catch(() => toast("error", "Clipboard unavailable"));
  };

  return (
    <div className="v5-container" data-testid="v5-templates">
      <header className="v5-view-head">
        <div className="v5-view-head__titles">
          <h1 className="v5-view-head__title">Templates Lab</h1>
          <p className="v5-view-head__sub">
            Preview full-page blueprints across container-query viewports and scoped themes, inspect grid cells, or copy standalone TSX.
          </p>
        </div>
        <span className="v5-pill" data-testid="v5-tpl-metrics">
          {stageWidth > 0 ? `${stageWidth}px` : VIEWPORT_WIDTHS[viewport]} — {tierLabel}
        </span>
      </header>

      <div className="v5-bar" role="region" aria-label="Templates Lab controls">
        <div className="v5-bar__group" role="group" aria-label="Viewport width">
          <span className="v5-bar__label">Viewport</span>
          {(["desktop", "tablet", "mobile"] as const).map((v) => (
            <button
              key={v}
              type="button"
              className="v5-seg-btn"
              aria-pressed={viewport === v}
              data-testid={`v5-tpl-vp-${v}`}
              onClick={() => setViewport(v)}
            >
              {v === "desktop" ? "100%" : v === "tablet" ? "768px" : "375px"}
            </button>
          ))}
        </div>
        <div className="v5-bar__group" role="group" aria-label="Stage theme">
          <span className="v5-bar__label">Theme</span>
          {(["mocha", "oled", "daylight"] as const).map((t) => (
            <button
              key={t}
              type="button"
              className="v5-seg-btn"
              aria-pressed={theme === t}
              onClick={() => setTheme(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="v5-bar__group" role="group" aria-label="View mode">
          <button
            type="button"
            className="v5-seg-btn"
            aria-pressed={mode === "preview"}
            onClick={() => setMode("preview")}
          >
            Preview
          </button>
          <button
            type="button"
            className="v5-seg-btn"
            aria-pressed={mode === "code"}
            onClick={() => setMode("code")}
          >
            TSX Source
          </button>
        </div>
        <div className="v5-bar__right">
          <button
            type="button"
            className="v5-seg-btn"
            aria-pressed={inspectGrid}
            data-testid="v5-tpl-inspect"
            onClick={() => setInspectGrid((o) => !o)}
          >
            Inspect Grid
          </button>
          <Button size="sm" variant="secondary" leftIcon="Terminal" onClick={() => copyText(active.cli, `Copied CLI: ${active.cli}`)}>
            Copy CLI
          </Button>
          <Button size="sm" variant="secondary" leftIcon="RotateCcw" onClick={() => setPreviewKey((k) => k + 1)}>
            Reset
          </Button>
          <Button size="sm" variant="primary" leftIcon="Copy" onClick={() => copyText(active.source, `Copied ${active.name} source`)}>
            Copy Page
          </Button>
        </div>
      </div>

      <Tabs
        label="Blueprint selector"
        tabs={BLUEPRINTS.map((b) => ({ id: b.id, label: b.name }))}
        activeId={active.id}
        onChange={(id) => setActiveId(id as BlueprintId)}
      />

      <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.875rem" }}>
        {active.description}
      </p>

      <div className="v5-tpl-stage-wrap" data-sig-theme={theme === "mocha" ? undefined : theme}>
        <div
          ref={stageRef}
          className="v5-tpl-stage"
          style={{ width: VIEWPORT_WIDTHS[viewport] }}
          data-inspect={inspectGrid ? "true" : undefined}
          data-testid="v5-tpl-stage"
        >
          {mode === "preview" ? (
            <div key={`${active.id}-${previewKey}`}>
              <active.Component />
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-tight)" }}>
              <span className="v5-panel__meta">
                {stats.lines} lines, {stats.kb} KB standalone TSX
              </span>
              <pre className="v5-pw-code" style={{ maxHeight: 640 }}>
                <code>{active.source}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
