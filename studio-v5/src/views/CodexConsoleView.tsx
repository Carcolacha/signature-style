import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  DataTable,
  EmptyState,
  ProseBlock,
  SurfaceCard,
  useToast,
} from "@carcolacha/signature-style/react";
import type { DataTableColumn } from "@carcolacha/signature-style/react";
import { safeHref } from "../data/workspace.js";

type CodexMode = "human" | "ai" | "mcp";

const COLOR_TOKENS: ReadonlyArray<{ token: string; label: string; family: "core" | "chromatic"; isNew?: boolean }> = [
  { token: "--bg-base", label: "Base", family: "core" },
  { token: "--bg-surface", label: "Surface", family: "core" },
  { token: "--bg-inset", label: "Inset", family: "core" },
  { token: "--color-cake-primary", label: "Flamingo (primary)", family: "core" },
  { token: "--color-cake-secondary", label: "Teal (secondary)", family: "core" },
  { token: "--color-on-cake", label: "On-cake ink", family: "core" },
  { token: "--color-success", label: "Success", family: "core" },
  { token: "--text-main", label: "Text", family: "core" },
  { token: "--text-bright", label: "Bright text", family: "core" },
  { token: "--text-muted", label: "Muted text", family: "core" },
  { token: "--text-muted-soft", label: "Soft muted", family: "core" },
  { token: "--sig-pink-bright", label: "Pink bright", family: "chromatic" },
  { token: "--sig-pink-soft", label: "Pink soft", family: "chromatic" },
  { token: "--sig-pink-alt", label: "Pink alt", family: "chromatic" },
  { token: "--sig-mauve-bright", label: "Mauve bright", family: "chromatic" },
  { token: "--sig-mauve-soft", label: "Mauve soft", family: "chromatic" },
  { token: "--sig-lavender", label: "Lavender", family: "chromatic" },
  { token: "--sig-sky", label: "Sky", family: "chromatic" },
  { token: "--sig-cobalt", label: "Cobalt", family: "chromatic", isNew: true },
  { token: "--sig-peach", label: "Peach", family: "chromatic" },
  { token: "--sig-green", label: "Green", family: "chromatic" },
  { token: "--sig-yellow", label: "Yellow", family: "chromatic" },
  { token: "--sig-orchid", label: "Orchid", family: "chromatic", isNew: true },
  { token: "--sig-cyan", label: "Cyan", family: "chromatic", isNew: true },
  { token: "--sig-magenta", label: "Magenta", family: "chromatic", isNew: true },
  { token: "--sig-mint", label: "Mint", family: "chromatic", isNew: true },
  { token: "--sig-spring", label: "Spring", family: "chromatic", isNew: true },
  { token: "--sig-citron", label: "Citron", family: "chromatic", isNew: true },
  { token: "--sig-violet-glow", label: "Violet glow", family: "chromatic", isNew: true },
  { token: "--sig-pink-glow", label: "Pink glow", family: "chromatic", isNew: true },
  { token: "--sig-rose-glow", label: "Rose glow", family: "chromatic", isNew: true },
  { token: "--sig-lime-glow", label: "Lime glow", family: "chromatic", isNew: true },
  { token: "--sig-mint-glow", label: "Mint glow", family: "chromatic", isNew: true },
  { token: "--sig-crimson", label: "Crimson", family: "chromatic", isNew: true },
  { token: "--sig-azure", label: "Azure", family: "chromatic", isNew: true },
  { token: "--sig-tangerine", label: "Tangerine", family: "chromatic", isNew: true },
  { token: "--sig-neon-green", label: "Neon green", family: "chromatic", isNew: true },
];

const TYPE_SCALE: ReadonlyArray<{
  role: string;
  sample: string;
  spec: string;
  css: string;
  size: string;
  weight: number;
  mono?: boolean;
}> = [
  {
    role: "Display Hero",
    sample: "Atelier Design System",
    spec: "clamp(1.75rem, 3vw, 2.5rem) / 700",
    css: "font-size: clamp(1.75rem, 3vw, 2.5rem); font-weight: 700; letter-spacing: -0.03em;",
    size: "2rem",
    weight: 700,
  },
  {
    role: "Section Heading",
    sample: "Token Cascade & Rules",
    spec: "1.25rem / 600",
    css: "font-size: 1.25rem; font-weight: 600; letter-spacing: -0.015em;",
    size: "1.25rem",
    weight: 600,
  },
  {
    role: "Body Measure",
    sample: "Keep prose readable under 80 characters with clear contrast.",
    spec: "0.9375rem / 400",
    css: "font-size: 0.9375rem; font-weight: 400; line-height: 1.6;",
    size: "0.9375rem",
    weight: 400,
  },
  {
    role: "Mono Telemetry",
    sample: "240px / --sig-cyan / 11.3:1",
    spec: "0.75rem / tabular-nums",
    css: "font-family: ui-monospace, monospace; font-size: 0.75rem; font-variant-numeric: tabular-nums;",
    size: "0.75rem",
    weight: 500,
    mono: true,
  },
];

const SPATIAL_STEPS: ReadonlyArray<{ px: number; token?: string }> = [
  { px: 4 },
  { px: 8, token: "--space-tight" },
  { px: 16, token: "--space-standard" },
  { px: 24, token: "--space-section" },
  { px: 32 },
  { px: 64 },
];

const Z_LADDER = [
  { rung: "sticky", token: "--z-sticky", value: "10", usedBy: "sticky control bars" },
  { rung: "nav", token: "--z-nav", value: "30", usedBy: "architectural rail & bar" },
  { rung: "overlay", token: "--z-overlay", value: "40", usedBy: "modal backdrop scrim" },
  { rung: "modal", token: "--z-modal", value: "50", usedBy: "ConfirmDialog & CommandPalette" },
  { rung: "toast", token: "--z-toast", value: "60", usedBy: "toast notification zenith" },
];

const Z_COLUMNS: DataTableColumn[] = [
  { key: "rung", header: "Rung" },
  { key: "token", header: "Token" },
  { key: "value", header: "Value", numeric: true, align: "right" },
  { key: "usedBy", header: "Role" },
];

const MCP_TOOLS = [
  { name: "inspect_layout", role: "Measure live bounding rects and DOM coverage" },
  { name: "audit_contrast", role: "Verify WCAG 2.x contrast ratios against 3.0:1 floor" },
  { name: "audit_e1_shadows", role: "Enforce hairline separation outside surface tiers" },
  { name: "audit_motion", role: "Check all animations and hover states for GPU-only properties" },
  { name: "capture_viewport_matrix", role: "Capture 375px, 768px, 1440px, and 1920px PNG screenshots" },
];

const MCP_RESOURCES = [
  { uri: "signature://tokens", mime: "application/json", role: "Canonical tokens.json whitelist and theme hex map" },
  { uri: "signature://agents-md", mime: "text/markdown", role: "Generated AGENTS.md design rules and ecosystem guardrails" },
  { uri: "signature://llms-txt", mime: "text/plain", role: "llms.txt discovery index for studio views and specs" },
  { uri: "signature://ecosystem", mime: "application/json", role: "24 curated Web Dev APIs & tools with AI rules" },
];

const DOCTRINES = [
  { title: "The Token Cascade", text: "Hover, active, disabled, and focus-visible states derive from core tokens using color-mix() and transforms. Never hardcode hex values." },
  { title: "The Rule of Engagement", text: "Use --sig-* tokens strictly for content (badges, charts, nodes). Reserve Flamingo and Teal for structural UI controls." },
  { title: "The e1 Shadow Treaty", text: "Draw separation with 1px hairlines rather than drop shadows. Surfaces remain crisp and legible across Mocha, OLED, and Daylight." },
  { title: "Mechanical Physics", text: "Animate only transform, opacity, and clip-path. Always include prefers-reduced-motion stand-downs." },
];

const AGENT_STARTER_PROMPT = `Use @carcolacha/signature-style:
1. Read /AGENTS.md and /llms.txt (or MCP resources signature://agents-md and signature://tokens) before writing UI code.
2. Wrap the app in <ThemeProvider> and <ToastProvider>.
3. Never hardcode hex values or box-shadow in CSS; use var(--bg-*), var(--text-*), var(--color-cake-*), and var(--sig-*).
4. Reserve --sig-* for content badges/charts/nodes and Flamingo/Teal for interactive UI.
5. Animate only transform, opacity, and clip-path with prefers-reduced-motion stand-downs.`;

const MCP_CONFIG_SNIPPET = `{
  "mcpServers": {
    "signature-mcp": {
      "command": "node",
      "args": ["packages/signature-mcp/dist/server.js"]
    }
  }
}`;

const CONTEXT_ENDPOINTS = [
  { path: "/AGENTS.md", label: "AGENTS.md", desc: "Drop-in repository rules, 60-token summary, and curated ecosystem AI guardrails." },
  { path: "/llms.txt", label: "llms.txt", desc: "Standard LLM discovery index linking every spec and Studio view." },
  { path: "/llms-full.txt", label: "llms-full.txt", desc: "Complete self-contained markdown with all 57 component JSX snippets and 24 APIs." },
  { path: "/ecosystem.json", label: "ecosystem.json", desc: "Structured JSON catalog of curated APIs, CLI commands, and AI rules." },
];

export function CodexConsoleView({ activeTheme }: { activeTheme: string }) {
  const toast = useToast();
  const [mode, setMode] = useState<CodexMode>("human");
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState<"all" | "core" | "chromatic" | "new">("all");
  const [copyFormat, setCopyFormat] = useState<"token" | "var">("token");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [computedValues, setComputedValues] = useState<Record<string, string>>({});
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const styles = window.getComputedStyle(document.documentElement);
    const map: Record<string, string> = {};
    for (const entry of COLOR_TOKENS) {
      map[entry.token] = styles.getPropertyValue(entry.token).trim();
    }
    setComputedValues(map);
  }, [activeTheme]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const q = query.trim().toLowerCase();

  const filteredTokens = useMemo(
    () =>
      COLOR_TOKENS.filter((entry) => {
        if (family === "core" && entry.family !== "core") return false;
        if (family === "chromatic" && entry.family !== "chromatic") return false;
        if (family === "new" && entry.isNew !== true) return false;
        if (q === "") return true;
        return entry.token.toLowerCase().includes(q) || entry.label.toLowerCase().includes(q);
      }),
    [family, q],
  );

  const filteredDoctrines = useMemo(
    () =>
      q === ""
        ? DOCTRINES
        : DOCTRINES.filter((d) => d.title.toLowerCase().includes(q) || d.text.toLowerCase().includes(q)),
    [q],
  );

  const copyPayload = (text: string, label: string, tokenKey?: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        if (tokenKey !== undefined) {
          setCopiedToken(tokenKey);
          if (timerRef.current !== null) window.clearTimeout(timerRef.current);
          timerRef.current = window.setTimeout(() => setCopiedToken(null), 1500);
        }
        toast("success", `Copied ${label}`);
      })
      .catch(() => toast("error", "Clipboard unavailable"));
  };

  return (
    <div className="v5-container" data-testid="v5-codex">
      <header className="v5-view-head">
        <div className="v5-view-head__titles">
          <h1 className="v5-view-head__title">AI Codex & Context Hub</h1>
          <p className="v5-view-head__sub">
            Dual-layer specification for {activeTheme}: inspect live tokens, typography, and elevation for humans or grab AGENTS.md, llms.txt, and MCP setup for AI agents.
          </p>
        </div>
        <div className="v5-bar__group" role="tablist" aria-label="Codex mode" data-testid="v5-codex-mode">
          <button
            type="button"
            role="tab"
            className="v5-seg-btn"
            aria-selected={mode === "human"}
            aria-pressed={mode === "human"}
            data-testid="v5-codex-tab-human"
            onClick={() => setMode("human")}
          >
            Human Reference
          </button>
          <button
            type="button"
            role="tab"
            className="v5-seg-btn"
            aria-selected={mode === "ai"}
            aria-pressed={mode === "ai"}
            data-testid="v5-codex-tab-ai"
            onClick={() => setMode("ai")}
          >
            AI Agent Pack
          </button>
          <button
            type="button"
            role="tab"
            className="v5-seg-btn"
            aria-selected={mode === "mcp"}
            aria-pressed={mode === "mcp"}
            data-testid="v5-codex-tab-mcp"
            onClick={() => setMode("mcp")}
          >
            MCP & CLI Setup
          </button>
        </div>
      </header>

      {mode === "human" && (
        <>
          <div className="v5-bar" role="region" aria-label="Codex filters">
            <div className="v5-search-wrap">
              <input
                type="search"
                className="v5-search"
                value={query}
                placeholder="Search tokens & doctrines…"
                aria-label="Search tokens and doctrines"
                data-testid="v5-codex-search"
                onChange={(e) => setQuery(e.target.value)}
              />
              {query !== "" && (
                <button type="button" className="v5-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                  ×
                </button>
              )}
            </div>
            <div className="v5-bar__group" role="group" aria-label="Token family">
              {(
                [
                  { id: "all", label: "All (37)" },
                  { id: "core", label: "Core (11)" },
                  { id: "chromatic", label: "Chromatic (26)" },
                  { id: "new", label: "New 3.0 (16)" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="v5-seg-btn"
                  aria-pressed={family === f.id}
                  data-testid={`v5-codex-family-${f.id}`}
                  onClick={() => setFamily(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="v5-bar__group" role="group" aria-label="Copy format">
              <button
                type="button"
                className="v5-seg-btn"
                aria-pressed={copyFormat === "token"}
                onClick={() => setCopyFormat("token")}
              >
                --token
              </button>
              <button
                type="button"
                className="v5-seg-btn"
                aria-pressed={copyFormat === "var"}
                onClick={() => setCopyFormat("var")}
              >
                var(--token)
              </button>
            </div>
          </div>

          <section className="v5-panel">
            <div className="v5-panel__head">
              <h2 className="v5-panel__title">Live Computed Color Matrix</h2>
              <span className="v5-panel__meta">{filteredTokens.length} of 37 shown</span>
            </div>
            {filteredTokens.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-tight)", alignItems: "flex-start" }}>
                <EmptyState
                  icon="Search"
                  title="No matching tokens"
                  message={`No tokens matched "${query.trim()}".`}
                />
                <Button size="sm" variant="secondary" onClick={() => { setQuery(""); setFamily("all"); }}>
                  Reset
                </Button>
              </div>
            ) : (
              <div className="v5-codex-swatches">
                {filteredTokens.map((entry) => {
                  const payload = copyFormat === "var" ? `var(${entry.token})` : entry.token;
                  const isCopied = copiedToken === entry.token;
                  return (
                    <button
                      key={entry.token}
                      type="button"
                      className="v5-codex-swatch"
                      data-testid="v5-codex-swatch"
                      data-copied={isCopied ? "true" : undefined}
                      onClick={() => copyPayload(payload, payload, entry.token)}
                    >
                      <span className="v5-codex-swatch__chip" style={{ background: `var(${entry.token})` }} aria-hidden="true" />
                      <span className="v5-codex-swatch__meta">
                        <span className="v5-codex-swatch__name">{isCopied ? "Copied!" : entry.token}</span>
                        <span className="v5-codex-swatch__sub">
                          {entry.label} ({computedValues[entry.token] || "var"})
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* TYPOGRAPHY & ELEVATION SCALE */}
          <div className="v5-planner-charts" data-testid="v5-codex-type-elev">
            <section className="v5-panel">
              <div className="v5-panel__head">
                <h2 className="v5-panel__title">Typography Scale</h2>
                <span className="v5-panel__meta">Click row to copy CSS</span>
              </div>
              <div className="v5-type-scale">
                {TYPE_SCALE.map((row) => (
                  <button
                    key={row.role}
                    type="button"
                    className="v5-type-row"
                    onClick={() => copyPayload(row.css, `${row.role} CSS`)}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, width: "100%" }}>
                      <span className="v5-bar__label">{row.role}</span>
                      <span className="v5-panel__meta">{row.spec}</span>
                    </div>
                    <span
                      style={{
                        fontSize: row.size,
                        fontWeight: row.weight,
                        fontFamily: row.mono ? "ui-monospace, monospace" : "var(--font-sans)",
                        fontVariantNumeric: row.mono ? "tabular-nums" : undefined,
                      }}
                    >
                      {row.sample}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className="v5-panel">
              <div className="v5-panel__head">
                <h2 className="v5-panel__title">Surface Elevation Tiers</h2>
                <span className="v5-panel__meta">e1 Treaty</span>
              </div>
              <div className="v5-elev-grid">
                <SurfaceCard meta="data-elevation" title="Flat" elevation="flat">
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                    Archives, logs, and secondary wells.
                  </p>
                </SurfaceCard>
                <SurfaceCard meta="data-elevation" title="Raised" elevation="raised">
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                    Default interactive card tier.
                  </p>
                </SurfaceCard>
                <SurfaceCard meta="data-elevation" title="Floating" elevation="floating" accentToken="--sig-cyan">
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                    Featured pricing and floating HUDs.
                  </p>
                </SurfaceCard>
              </div>
            </section>
          </div>

          <div className="v5-planner-charts">
            <section className="v5-panel">
              <div className="v5-panel__head">
                <h2 className="v5-panel__title">8px Spatial Ruler</h2>
                <span className="v5-panel__meta">Click to copy</span>
              </div>
              <div className="v5-codex-ruler">
                {SPATIAL_STEPS.map((step) => {
                  const payload = step.token ?? `${step.px}px`;
                  return (
                    <button
                      key={step.px}
                      type="button"
                      className="v5-codex-ruler__btn"
                      onClick={() => copyPayload(payload, payload)}
                    >
                      <span className="v5-codex-ruler__bar" style={{ width: `${step.px}px` }} aria-hidden="true" />
                      <span>{step.px}px {step.token !== undefined ? `(${step.token})` : ""}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="v5-panel">
              <div className="v5-panel__head">
                <h2 className="v5-panel__title">Z-Index Ladder</h2>
                <span className="v5-panel__meta">5 rungs</span>
              </div>
              <DataTable columns={Z_COLUMNS} rows={Z_LADDER} caption="System z-index scale" />
            </section>
          </div>

          <div className="v5-codex-doctrines">
            {filteredDoctrines.map((doc) => (
              <section key={doc.title} className="v5-panel">
                <h3 className="v5-panel__title">{doc.title}</h3>
                <ProseBlock>
                  <p>{doc.text}</p>
                </ProseBlock>
              </section>
            ))}
          </div>
        </>
      )}

      {mode === "ai" && (
        <div className="v5-container" data-testid="v5-codex-ai-pack">
          <div className="v5-ai-pack-grid">
            {CONTEXT_ENDPOINTS.map((ep) => {
              const fullUrl = new URL(ep.path.slice(1), window.location.origin).toString();
              return (
                <section key={ep.path} className="v5-panel">
                  <div className="v5-panel__head">
                    <h2 className="v5-panel__title">{ep.label}</h2>
                    <span className="v5-panel__meta">{ep.path}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-muted)" }}>
                    {ep.desc}
                  </p>
                  <div className="v5-bar__group">
                    <Button size="sm" variant="primary" leftIcon="Copy" onClick={() => copyPayload(fullUrl, `${ep.label} URL`)}>
                      Copy URL
                    </Button>
                    <a className="v5-seg-btn" href={safeHref(ep.path)} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                      Open Raw
                    </a>
                  </div>
                </section>
              );
            })}
          </div>

          <section className="v5-panel">
            <div className="v5-panel__head">
              <h2 className="v5-panel__title">Drop-In Agent System Prompt</h2>
              <Button
                size="sm"
                variant="primary"
                leftIcon="Copy"
                data-testid="v5-codex-copy-prompt"
                onClick={() => copyPayload(AGENT_STARTER_PROMPT, "Agent Starter Prompt")}
              >
                Copy Prompt
              </Button>
            </div>
            <pre className="v5-pw-code">
              <code>{AGENT_STARTER_PROMPT}</code>
            </pre>
          </section>

          <div className="v5-codex-doctrines">
            <section className="v5-panel">
              <h3 className="v5-panel__title">Cursor / Windsurf</h3>
              <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-muted)" }}>
                Download <code>/AGENTS.md</code> into your project root so Cursor or Windsurf automatically loads the 60-token whitelist and e1 hairline rules on every edit.
              </p>
            </section>
            <section className="v5-panel">
              <h3 className="v5-panel__title">Claude Code / Antigravity</h3>
              <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-muted)" }}>
                Attach <code>signature-mcp</code> so the agent reads <code>signature://agents-md</code> and <code>signature://ecosystem</code> directly and verifies every screen with <code>audit_contrast</code> and <code>audit_motion</code>.
              </p>
            </section>
          </div>
        </div>
      )}

      {mode === "mcp" && (
        <div className="v5-container" data-testid="v5-codex-mcp-pack">
          <section className="v5-panel">
            <div className="v5-panel__head">
              <h2 className="v5-panel__title">MCP Server Configuration</h2>
              <Button size="sm" variant="primary" leftIcon="Copy" onClick={() => copyPayload(MCP_CONFIG_SNIPPET, "MCP config JSON")}>
                Copy JSON
              </Button>
            </div>
            <pre className="v5-pw-code">
              <code>{MCP_CONFIG_SNIPPET}</code>
            </pre>
          </section>

          <div className="v5-planner-charts">
            <section className="v5-panel">
              <div className="v5-panel__head">
                <h2 className="v5-panel__title">5 Verification Tools</h2>
                <span className="v5-panel__meta">Playwright-backed</span>
              </div>
              <DataTable
                columns={[{ key: "name", header: "Tool" }, { key: "role", header: "Purpose" }]}
                rows={MCP_TOOLS}
                caption="signature-mcp audit tools"
              />
            </section>

            <section className="v5-panel">
              <div className="v5-panel__head">
                <h2 className="v5-panel__title">4 Context Resources</h2>
                <span className="v5-panel__meta">Read-only</span>
              </div>
              <DataTable
                columns={[{ key: "uri", header: "Resource URI" }, { key: "role", header: "Payload" }]}
                rows={MCP_RESOURCES}
                caption="signature-mcp context resources"
              />
            </section>
          </div>

          <section className="v5-panel">
            <div className="v5-panel__head">
              <h2 className="v5-panel__title">CLI Scaffolder Recipes</h2>
              <span className="v5-panel__meta">Zero-dependency npx</span>
            </div>
            <div className="v5-bar__group">
              {[
                { label: "Default Starter", cmd: "npx @carcolacha/signature-style init" },
                { label: "Telemetry Hub", cmd: "npx @carcolacha/signature-style init --template telemetry" },
                { label: "Micro-Lab", cmd: "npx @carcolacha/signature-style init --template microlab" },
              ].map((recipe) => (
                <Button
                  key={recipe.label}
                  size="sm"
                  variant="secondary"
                  leftIcon="Terminal"
                  onClick={() => copyPayload(recipe.cmd, recipe.label)}
                >
                  {recipe.label}
                </Button>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
