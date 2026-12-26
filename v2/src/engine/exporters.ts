import {
  CHROMATIC_TOKEN_KEYS,
  DENSITY_PRESETS,
  FLAVORS,
  FONT_PAIRINGS,
  RADIUS_PRESETS,
} from "./tokens";
import { auditActiveTokens } from "./contrast";
import type { ColorTokenKey, SignatureV2State } from "./tokens";

export function exportTailwindV4Css(
  state: SignatureV2State,
  tokens: Record<ColorTokenKey, string>,
): string {
  const flavor = FLAVORS[state.flavor];
  const radius = RADIUS_PRESETS.find((r) => r.id === state.radius) ?? RADIUS_PRESETS[0]!;
  const density = DENSITY_PRESETS.find((d) => d.id === state.density) ?? DENSITY_PRESETS[1]!;
  const font = FONT_PAIRINGS.find((f) => f.id === state.font) ?? FONT_PAIRINGS[0]!;

  const chromaticLines = CHROMATIC_TOKEN_KEYS.map(
    (k) => `  --color-${k.replace("--", "")}: var(${k});`,
  ).join("\n");

  const chromaticVars = CHROMATIC_TOKEN_KEYS.map((k) => `  ${k}: ${tokens[k]};`).join("\n");

  return `@import "tailwindcss";

@theme inline {
  --color-canvas: var(--bg-base);
  --color-surface: var(--bg-surface);
  --color-inset: var(--bg-inset);
  --color-ink: var(--text-main);
  --color-ink-bright: var(--text-bright);
  --color-ink-muted: var(--text-muted);
  --color-accent: var(--color-cake-primary);
  --color-accent-alt: var(--color-cake-secondary);
  --color-on-accent: var(--color-on-cake);
  --color-hairline: var(--border-hairline);
${chromaticLines}
  --radius-ui: var(--sig-radius-ui);
  --radius-card: var(--sig-radius-card);
  --font-heading: var(--sig-font-heading);
  --font-body: var(--sig-font-body);
}

:root {
  color-scheme: ${flavor.scheme};
  --bg-base: ${tokens["--bg-base"]};
  --bg-surface: ${tokens["--bg-surface"]};
  --bg-inset: ${tokens["--bg-inset"]};
  --text-main: ${tokens["--text-main"]};
  --text-bright: ${tokens["--text-bright"]};
  --text-muted: ${tokens["--text-muted"]};
  --color-cake-primary: ${tokens["--color-cake-primary"]};
  --color-cake-secondary: ${tokens["--color-cake-secondary"]};
  --color-on-cake: ${tokens["--color-on-cake"]};
  --border-hairline: color-mix(in srgb, var(--text-muted) 22%, transparent);
${chromaticVars}
  --sig-radius-ui: ${radius.ui};
  --sig-radius-card: ${radius.card};
  --sig-pad-card: ${density.cardPad};
  --sig-pad-control: ${density.controlPad};
  --sig-gap-grid: ${density.gap};
  --sig-font-heading: ${font.heading};
  --sig-font-body: ${font.body};
  --sig-motion-scale: ${state.motionScale};
  --sig-dur-fast: calc(var(--sig-motion-scale) * 150ms);
  --sig-dur-med: calc(var(--sig-motion-scale) * 280ms);
  accent-color: var(--color-cake-primary);
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --sig-dur-fast: 1ms;
    --sig-dur-med: 1ms;
  }
}
`;
}

export function exportPureCss(
  state: SignatureV2State,
  tokens: Record<ColorTokenKey, string>,
): string {
  const flavor = FLAVORS[state.flavor];
  const radius = RADIUS_PRESETS.find((r) => r.id === state.radius) ?? RADIUS_PRESETS[0]!;
  const density = DENSITY_PRESETS.find((d) => d.id === state.density) ?? DENSITY_PRESETS[1]!;

  const rows = Object.entries(tokens)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join("\n");

  return `/* Signature Style v2 — Flavor: ${flavor.name} */
:root {
  color-scheme: ${flavor.scheme};
${rows}
  --sig-radius-ui: ${radius.ui};
  --sig-radius-card: ${radius.card};
  --sig-pad-card: ${density.cardPad};
  --sig-pad-control: ${density.controlPad};
  --sig-gap-grid: ${density.gap};
  --sig-motion-scale: ${state.motionScale};
}
`;
}

export function exportTokensJson(
  state: SignatureV2State,
  tokens: Record<ColorTokenKey, string>,
): string {
  const audit = auditActiveTokens(tokens);
  const manifest = {
    name: "@carcolacha/signature-style-v2",
    flavor: state.flavor,
    scheme: FLAVORS[state.flavor].scheme,
    axes: {
      radius: state.radius,
      density: state.density,
      font: state.font,
      motionMode: state.motionMode,
      motionScale: state.motionScale,
    },
    tokens,
    contrastSummary: audit.summary,
    contrastChecks: audit.core.map((row) => ({
      pair: `${row.fgToken} on ${row.bgToken}`,
      ratio: Number(row.wcag.ratio.toFixed(2)),
      grade: row.wcag.label,
    })),
  };
  return JSON.stringify(manifest, null, 2);
}

export function exportReactProviderTsx(
  state: SignatureV2State,
  tokens: Record<ColorTokenKey, string>,
): string {
  return `import { useEffect } from "react";
import type { ReactNode } from "react";
import "./signature-v2.css";

const ACTIVE_TOKENS: Record<string, string> = {
  "--bg-base": "${tokens["--bg-base"]}",
  "--bg-surface": "${tokens["--bg-surface"]}",
  "--bg-inset": "${tokens["--bg-inset"]}",
  "--text-main": "${tokens["--text-main"]}",
  "--text-bright": "${tokens["--text-bright"]}",
  "--text-muted": "${tokens["--text-muted"]}",
  "--color-cake-primary": "${tokens["--color-cake-primary"]}",
  "--color-cake-secondary": "${tokens["--color-cake-secondary"]}",
  "--color-on-cake": "${tokens["--color-on-cake"]}",
};

export function SignatureProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.sigFlavor = "${state.flavor}";
    root.dataset.sigRadius = "${state.radius}";
    root.dataset.sigDensity = "${state.density}";
    root.dataset.sigFont = "${state.font}";
    for (const [token, value] of Object.entries(ACTIVE_TOKENS)) {
      root.style.setProperty(token, value);
    }
  }, []);

  return <div className="min-h-screen bg-canvas text-ink">{children}</div>;
}
`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export type DeckDensityMode = "speaker" | "reading";

export function exportStandaloneDeckHtml(
  state: SignatureV2State,
  tokens: Record<ColorTokenKey, string>,
  densityMode: DeckDensityMode = "speaker",
): string {
  const flavor = Object.hasOwn(FLAVORS, state.flavor) ? FLAVORS[state.flavor] : FLAVORS.mocha;
  const audit = auditActiveTokens(tokens);
  const inkSurface = audit.core.find((r) => r.id === "ink-surface");
  const accentOn = audit.core.find((r) => r.id === "accent-on");
  const isReading = densityMode === "reading";

  const bg = escapeHtml(tokens["--bg-base"]);
  const surface = escapeHtml(tokens["--bg-surface"]);
  const inset = escapeHtml(tokens["--bg-inset"]);
  const ink = escapeHtml(tokens["--text-main"]);
  const bright = escapeHtml(tokens["--text-bright"]);
  const muted = escapeHtml(tokens["--text-muted"]);
  const accent = escapeHtml(tokens["--color-cake-primary"]);
  const accentAlt = escapeHtml(tokens["--color-cake-secondary"]);
  const onAccent = escapeHtml(tokens["--color-on-cake"]);

  const swatchGrid = CHROMATIC_TOKEN_KEYS.slice(0, isReading ? 12 : 8)
    .map(
      (k) =>
        `<div class="swatch"><span style="background:${escapeHtml(tokens[k])}"></span><code>${escapeHtml(k.replace("--sig-", ""))}</code></div>`,
    )
    .join("\n        ");

  const slide1Extra = isReading
    ? `<div class="reading-grid">
          <div class="card"><strong>Flavor</strong><p class="muted">${escapeHtml(flavor.name)} (${escapeHtml(flavor.scheme)})</p></div>
          <div class="card"><strong>Geometry</strong><p class="muted">${escapeHtml(state.radius)} radius, ${escapeHtml(state.density)} density</p></div>
          <div class="card"><strong>Audit Score</strong><p class="muted">${audit.summary.passed}/${audit.summary.total} WCAG checks passing</p></div>
        </div>`
    : "";

  const slide5Extra = isReading
    ? `<div class="reading-grid">
          <div class="card"><strong>Allowed Props</strong><p class="muted">transform, opacity, filter, clip-path</p></div>
          <div class="card"><strong>Spring Contract</strong><p class="muted">duration 0.30s-0.45s, bounce 0</p></div>
          <div class="card"><strong>Reduced Motion</strong><p class="muted">Collapses transforms, preserves opacity cross-fade</p></div>
        </div>`
    : "";

  const slide6Extra = isReading
    ? `<div class="reading-grid">
          <div class="card"><strong>Tailwind v4</strong><p class="muted">@theme inline CSS custom property bindings</p></div>
          <div class="card"><strong>Pure CSS / JSON</strong><p class="muted">Root variables and audited contrast manifest</p></div>
          <div class="card"><strong>React &amp; Deck</strong><p class="muted">SignatureProvider TSX and fixed 1920x1080 HTML</p></div>
        </div>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none';" />
  <title>Signature Style v2 — ${escapeHtml(flavor.name)} Deck</title>
  <style>
    :root {
      color-scheme: ${flavor.scheme};
      --bg: ${bg};
      --surface: ${surface};
      --inset: ${inset};
      --ink: ${ink};
      --bright: ${bright};
      --muted: ${muted};
      --accent: ${accent};
      --accent-alt: ${accentAlt};
      --on-accent: ${onAccent};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%; height: 100%; overflow: hidden;
      background: #09090d; color: var(--ink);
      font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
    }
    .deck-viewport {
      width: 100vw; height: 100vh;
      display: grid; place-items: center;
      overflow: hidden;
    }
    .stage {
      position: relative;
      width: 1920px; height: 1080px;
      transform-origin: center center;
      background: var(--bg);
      color: var(--ink);
      overflow: hidden;
      border: 2px solid color-mix(in srgb, var(--muted) 25%, transparent);
    }
    .progress-track {
      position: absolute; top: 0; left: 0; right: 0; height: 6px;
      background: color-mix(in srgb, var(--muted) 20%, transparent); z-index: 5;
    }
    .progress-fill {
      height: 100%; width: 100%; transform-origin: left center;
      background: var(--accent);
      transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .slide {
      position: absolute; inset: 0;
      padding: ${isReading ? "96px 120px" : "120px 140px"};
      display: flex; flex-direction: column; justify-content: center; gap: ${isReading ? "32px" : "44px"};
      opacity: 0; visibility: hidden; pointer-events: none;
      transform: translateY(-10px);
      transition: opacity 150ms cubic-bezier(0.22, 1, 0.36, 1),
        transform 150ms cubic-bezier(0.22, 1, 0.36, 1),
        visibility 0ms linear 150ms;
    }
    .slide.active {
      opacity: 1; visibility: visible; pointer-events: auto;
      transform: translateY(0);
      transition: opacity 280ms cubic-bezier(0.22, 1, 0.36, 1) 150ms,
        transform 280ms cubic-bezier(0.22, 1, 0.36, 1) 150ms,
        visibility 0ms linear 150ms;
    }
    @media (prefers-reduced-motion: reduce) {
      .slide, .slide.active, .progress-fill { transform: none; transition: opacity 1ms linear; }
    }
    h1 { font-size: ${isReading ? "92px" : "112px"}; line-height: 1.02; letter-spacing: -0.04em; color: var(--bright); max-width: 1400px; }
    h2 { font-size: ${isReading ? "64px" : "72px"}; line-height: 1.08; letter-spacing: -0.03em; color: var(--bright); }
    p { font-size: ${isReading ? "30px" : "34px"}; line-height: 1.45; color: var(--ink); max-width: 1260px; }
    .muted { color: var(--muted); font-size: ${isReading ? "24px" : "28px"}; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 36px; }
    .reading-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px; }
    .card {
      background: var(--surface);
      border: 2px solid color-mix(in srgb, var(--muted) 22%, transparent);
      border-radius: 20px; padding: ${isReading ? "34px" : "48px"};
      display: flex; flex-direction: column; gap: 14px;
    }
    .card strong { font-size: 32px; color: var(--bright); }
    .metric { font-size: 84px; font-weight: 700; color: var(--accent); font-variant-numeric: tabular-nums; }
    .metric-alt { color: var(--accent-alt); }
    .swatches { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; }
    .swatch { background: var(--surface); border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 14px; }
    .swatch span { display: block; height: ${isReading ? "78px" : "110px"}; border-radius: 12px; }
    .swatch code { font-size: 22px; color: var(--muted); }
    .controls {
      position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
      display: flex; gap: 12px; align-items: center;
      background: color-mix(in srgb, var(--surface) 92%, transparent);
      border: 1px solid color-mix(in srgb, var(--muted) 35%, transparent);
      border-radius: 999px; padding: 8px 16px; z-index: 10;
    }
    .controls button {
      background: var(--accent); color: var(--on-accent);
      border: none; border-radius: 999px; padding: 8px 18px;
      font-size: 14px; font-weight: 600; cursor: pointer;
    }
    .controls button:disabled { opacity: 0.45; cursor: not-allowed; }
    .controls span { font-size: 14px; color: var(--bright); font-variant-numeric: tabular-nums; min-width: 60px; text-align: center; }
    .sr-only {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
    }
  </style>
</head>
<body>
  <div class="deck-viewport">
    <div class="stage" id="stage">
      <div class="progress-track" aria-hidden="true"><div class="progress-fill" id="progress"></div></div>
      <section class="slide active" data-title="Signature Style v2">
        <h1>Signature Style v2</h1>
        <p>Multi-flavor React and Tailwind CSS v4 design engine skinned to the <strong>${escapeHtml(flavor.name)}</strong> flavor.</p>
        <p class="muted">Zero runtime bloat. Live WCAG 2.2 contrast auditing. GPU-only spring choreography.</p>
        ${slide1Extra}
      </section>
      <section class="slide" data-title="Four verified surface flavors">
        <h2>Four verified surface flavors</h2>
        <div class="grid">
          <div class="card"><strong>Mocha</strong><p class="muted">Warm Catppuccin base with Flamingo and Teal accents.</p></div>
          <div class="card"><strong>OLED</strong><p class="muted">True black canvas maximizing depth and contrast.</p></div>
          <div class="card"><strong>Daylight</strong><p class="muted">High-contrast light workspace with darkened inks.</p></div>
          <div class="card"><strong>Editorial Ink</strong><p class="muted">Deep slate, rose-copper, and verdigris precision.</p></div>
        </div>
      </section>
      <section class="slide" data-title="Chromatic palette snapshot">
        <h2>Chromatic palette snapshot</h2>
        <div class="swatches">
          ${swatchGrid}
        </div>
      </section>
      <section class="slide" data-title="Live contrast verification">
        <h2>Live contrast verification</h2>
        <div class="grid">
          <div class="card">
            <span class="metric">${inkSurface ? inkSurface.wcag.ratio.toFixed(2) : "—"}:1</span>
            <p class="muted">Primary ink on surface (${inkSurface ? inkSurface.wcag.label : "AA"})</p>
          </div>
          <div class="card">
            <span class="metric metric-alt">${accentOn ? accentOn.wcag.ratio.toFixed(2) : "—"}:1</span>
            <p class="muted">On-accent ink over primary accent (${accentOn ? accentOn.wcag.label : "AA"})</p>
          </div>
        </div>
      </section>
      <section class="slide" data-title="GPU-only motion discipline">
        <h2>GPU-only motion discipline</h2>
        <p>Animations animate transform, opacity, clip-path, and filter only. Interactive springs settle cleanly with zero bounce, and flavor switches suppress transitions for one frame to prevent smear.</p>
        <p class="muted">Active motion scale: ${state.motionScale}x, Reduced mode: ${escapeHtml(state.motionMode)}, Density: ${escapeHtml(densityMode)}</p>
        ${slide5Extra}
      </section>
      <section class="slide" data-title="Ship anywhere in one export">
        <h2>Ship anywhere in one export</h2>
        <p>Export ready-to-use Tailwind CSS v4 @theme blocks, pure CSS custom properties, machine-readable JSON manifests, React providers, or standalone HTML decks like this one.</p>
        ${slide6Extra}
      </section>
    </div>
  </div>
  <div id="live-status" class="sr-only" aria-live="polite"></div>
  <nav class="controls" aria-label="Slide navigation">
    <button type="button" id="prev">Prev</button>
    <span id="counter">1 / 6</span>
    <button type="button" id="next">Next</button>
  </nav>
  <script>
    const stage = document.getElementById("stage");
    const slides = Array.from(document.querySelectorAll(".slide"));
    const counter = document.getElementById("counter");
    const progress = document.getElementById("progress");
    const liveStatus = document.getElementById("live-status");
    const prevBtn = document.getElementById("prev");
    const nextBtn = document.getElementById("next");
    let idx = 0;
    function fit() {
      const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
      stage.style.transform = "scale(" + s + ")";
    }
    function go(next) {
      idx = Math.max(0, Math.min(slides.length - 1, next));
      slides.forEach((el, i) => el.classList.toggle("active", i === idx));
      counter.textContent = (idx + 1) + " / " + slides.length;
      progress.style.transform = "scaleX(" + ((idx + 1) / slides.length) + ")";
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === slides.length - 1;
      const title = slides[idx] ? (slides[idx].dataset.title || "") : "";
      liveStatus.textContent = "Slide " + (idx + 1) + " of " + slides.length + (title ? ": " + title : "");
    }
    prevBtn.addEventListener("click", () => go(idx - 1));
    nextBtn.addEventListener("click", () => go(idx + 1));
    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); go(idx + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); }
      if (e.key === "Home") { e.preventDefault(); go(0); }
      if (e.key === "End") { e.preventDefault(); go(slides.length - 1); }
    });
    window.addEventListener("resize", fit);
    fit();
    go(0);
  </script>
</body>
</html>
`;
}

export function triggerTextDownload(filename: string, content: string, mime = "text/plain;charset=utf-8"): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/^-+/, "") || "download.txt";
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
