# @carcolacha/signature-style

> One command installs **edwyn's Signature Style** into any project — a Catppuccin-harmonized design engine (`v4.4.0`) with verified surface themes, a multi-flavor Tailwind CSS v4 studio (`v2/`), zero-dependency CSS/Web Components, GPU-only motion, and a 5-tool Playwright Visual Cortex MCP server.

```bash
npx @carcolacha/signature-style init
```

---

## Why @carcolacha/signature-style Exists

- **Zero Runtime Dependency Bloat** — the root package ships **zero `dependencies`**: the CSS core, the 6 Web Components (`./wc`), and the CLI scaffolder (`bin/cli.mjs`) run strictly on platform/Node built-ins. The React library (`./react`) uses `peerDependencies` only (`react`, `react-dom`, and optional `lucide-react`).
- **60fps GPU-Only Motion** — native `linear()` spring curves, FLIP-measured gliding indicators, and `rAF`-batched pointer tracking animate **composited properties only** (`transform`, `opacity`, `clip-path`, `filter`, registered `--sig-*` properties, plus the enumerated ink quartet via `--transition-standard`). `box-shadow` and `transition: all` never animate (gate-enforced). Everything stands down cleanly under `prefers-reduced-motion` and `[data-sig-motion="reduced"]`.
- **Optical 8px Grid & WCAG 2.2 Contrast Discipline** — every spacing step snaps to the 8px grid, and every token pair is contrast-measured against its own theme's surface by automated gates. The 3-theme core (`Mocha`, `OLED`, `Daylight`) and all 4 `v2/` flavors (`Mocha`, `OLED`, `Daylight`, `Editorial Ink`) are verified against WCAG 2.2 AA/UI ratios.
- **Security-Hardened & AI-Ready** — strict Content Security Policies on built bundles and exported HTML decks, prototype-pollution guards (`hasUnsafeKeys`), validated persistence layers, `0` `npm audit` vulnerabilities across root and `packages/signature-mcp`, machine-readable `tokens.json` + `llms.txt` indexes, `SYSTEM_PROMPT.md`, and a 5-tool + 4-resource MCP visual inspector.

---

## What's Inside (`v4.4.0`)

### 1. Multi-Surface Architecture & Studios

| Surface | Path | Dev Port / Command | Purpose |
|---|---|---|---|
| **Core Tokens & CSS** | `tokens.json`, `css/` | `@carcolacha/signature-style`, `/css` | Cascade-locked CSS (`@layer tokens, base, cascade, overrides`), 3 core themes, 26 `--sig-*` content tokens |
| **React Library** | `react/`, `src/motion/` | `npm run build` (`./react`) | 50+ typed React primitives, `ThemeProvider`, and `gpuMotion` spring driver |
| **Web Components** | `wc/`, `dist/wc/` | `npm run build:wc` (`./wc`) | 6 framework-free custom elements (`<sig-surface-card>`, `<sig-badge>`, `<sig-progress-bar>`, `<sig-stat-ring>`, `<sig-callout>`, `<sig-carousel>`) |
| **CLI Scaffolder** | `bin/cli.mjs` | `npx @carcolacha/signature-style init` | Zero-dep scaffolder emitting `signature-tokens.css` + adaptive starters (`minimal`, `bento`, `telemetry`, `microlab`) |
| **Visual Cortex MCP** | `packages/signature-mcp/` | `npm run inspect` | Standalone 5-tool + 4-resource Playwright MCP server (`inspect_layout`, `audit_contrast`, `audit_e1_shadows`, `audit_motion`, `capture_viewport_matrix`) |
| **Playground (v4)** | `playground/` | `npm run playground` (`:5173`) | Canonical 9-view showcase, full-viewport Graph Studio, Motion Lab, Templates Studio, and release verification suite |
| **Studio v5 (Atelier)** | `studio-v5/` | `npm run studio:v5` (`:5174`) | 11-view atelier showcase with rail navigation, aesthetic packs (`Atelier`, `Pixel`, `Sakura OS`), Knowledge Suite, and Ecosystem Hub |
| **Signature Style v2** | `v2/` | `npm run v2` (`:5175`) | React + Tailwind CSS v4 (`@theme inline`) multi-flavor studio: 4 flavors, 6 primitives, 5 interactive views, and 5 export formats |
| **FastAPI Starter** | `examples/fastapi-starter/` | `uvicorn main:app --port 8000` | Reference Python/SQLite backend implementing `docs/SCHEMA_V3.md` with strict CORS, 1 MiB stream limit, and security headers |

### 2. Signature Style v2 (`v2/`, `:5175`)

`v2/` is a complete Tailwind CSS v4 (`@tailwindcss/vite`) design studio pairing CSS custom properties (`@theme inline`) with live verification tools:

- **4 Verified Surface Flavors**: `Mocha` (Catppuccin Flamingo/Teal dark default), `OLED` (true `#000000` canvas), `Daylight` (crisp light surfaces with darkened WCAG `>= 3.1:1` inks), and `Editorial Ink` (deep slate, rose-copper, and verdigris). All 4 flavors pass `26/26` contrast checks, and all `SigButton` variants (including `destructive`) clear `>= 4.5:1` AA text contrast.
- **Orthogonal Customization Axes**: 3 corner radii (`Standard 8px`, `Sharp 0px`, `Soft 12px`), 3 density presets (`Compact`, `Comfortable`, `Spacious` with `@container style()` rules), 3 font pairings (`Plus Jakarta Sans`, `Newsreader`, `JetBrains Mono`), and time-dilated motion (`1x`, `0.5x`, `0.25x`, `0.1x`, plus `Live` / `Reduced`).
- **6 Accessible Primitives**: `SigButton`, `SigTabs`, `SigDialog` (native `<dialog>` with `closedby="any"` fallback), `SigToast` (persistent error toasts with icon + label), `SigIconSwap`, and `SigCommandPalette` (ARIA `combobox`/`listbox` with `ArrowUp`/`ArrowDown`/`Home`/`End`/`Enter`).
- **5 Studio Views**:
  1. **Customizer (`CustomizerStudioView`)** — live token editor, flavor switcher, axis controls, and 1-click export (`Tailwind v4 CSS`, `Pure CSS`, `Tokens JSON`, `React Provider TSX`).
  2. **Components (`ComponentWorkbenchView`)** — interactive property inspector for all 5 component demos (Buttons, Native Dialog, Tabs, Accessible Form, Data Table).
  3. **Motion Lab (`MotionLabV2View`)** — zero-bounce spring race, treaty-compliant `grid-template-rows` drawer with live `ResizeObserver` pixel readout, contextual icon swaps, and staggered enter/exit waves.
  4. **A11y Audit (`A11yAuditorView`)** — live WCAG 2.2 ratios, 4-flavor parity summary (`26/26`), 200% reflow sandbox, keyboard focus/target-size inspector (`24x24` AA floor), and JSON audit export.
  5. **Diagrams & Deck (`DiagramsDecksView`)** — 3 accessible editorial SVGs (`role="img"`, `<title>`/`<desc>`, strict orthogonal `r=8` elbow connectors) + scaled `1920x1080` interactive 6-slide presentation stage (`Speaker-led` / `Reading-first` density) with standalone CSP-hardened HTML deck download.

### 3. Visual Cortex MCP (`packages/signature-mcp/`)

AI sessions gain runtime spatial, chromatic, and motion awareness via 5 stdio MCP tools and 4 context resources:

| Kind | Identifier | What It Inspects / Serves |
|---|---|---|
| Tool | `inspect_layout` | Sweeps 29 selector families for bounding rects, visibility, text, and per-class coverage |
| Tool | `audit_contrast` | Computes runtime WCAG 2.x ratios across effective composited ancestor backgrounds |
| Tool | `audit_e1_shadows` | Enforces the `e1` shadow treaty (allows shadows only under `.sig-surface-card`, `.sig-card`, `[data-elevation]`) |
| Tool | `audit_motion` | Sweeps `getAnimations()`, shadow roots, and synthetic `:hover`/`:focus` states against the GPU-only allowlist |
| Tool | `capture_viewport_matrix` | Captures `375x812`, `768x1024`, `1440x900`, and `1920x1080` screenshots into bounded output directories |
| Resources | `signature://tokens`, `signature://agents-md`, `signature://llms-txt`, `signature://ecosystem` | Live token manifest, dual-layer agent rules, LLM discovery index, and curated web-dev ecosystem catalog |

---

## 30-Second Quick Start

### CLI Init

```bash
npx @carcolacha/signature-style init --template bento --theme oled --yes
```

Writes `signature-tokens.css` (your resolved theme) plus a framework-adaptive starter — Next, Vite, or plain HTML. Re-run with `--theme daylight --force` to re-theme.

| Flag | Values | What it does |
|---|---|---|
| `--template` | `minimal` \| `bento` \| `telemetry` \| `microlab` | tokens only, bento 12-column starter, or full-page blueprint |
| `--theme` | `mocha` \| `oled` \| `daylight` | surface theme resolved into `signature-tokens.css` |
| `--dir` | any safe directory path | target directory (created when missing) |
| `--force` | — | overwrite existing generated files |
| `--yes` | — | skip interactive prompts (CI-safe) |

### React Usage

```tsx
import "@carcolacha/signature-style/css";
import { ThemeProvider, SigBadge } from "@carcolacha/signature-style/react";

export function Root() {
  return (
    <ThemeProvider>
      <SigBadge label="Shipped" colorToken="--sig-green" />
    </ThemeProvider>
  );
}
```

### Zero-React Web Component Usage

```html
<link rel="stylesheet" href="node_modules/@carcolacha/signature-style/css/signature-style.css" />
<script type="module">
  import "@carcolacha/signature-style/wc";
</script>

<sig-stat-ring value="85" accent-token="--sig-cobalt" show-value="true"></sig-stat-ring>
<sig-badge label="Confirmed" variant="green"></sig-badge>
```

Four package import paths, one contract:

| Import | Resolves to | Peers needed |
|---|---|---|
| `@carcolacha/signature-style` | `tokens.json` — machine-readable token manifest | never |
| `@carcolacha/signature-style/css` | `css/signature-style.css` — compiled CSS cascade | never |
| `@carcolacha/signature-style/react` | `react/index.js` — React component library + `ThemeProvider` | `react`, `react-dom` (`lucide-react` optional) |
| `@carcolacha/signature-style/wc` | `dist/wc/signature-wc.es.js` — 6 zero-React custom elements + types | never (link CSS once for tokens) |

---

## Documentation & Guides

- **[Architecture Guide (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)** — all 10 surfaces, npm package boundaries, CSS `@layer` cascade lock, GPU-only motion treaty, `v2/` Tailwind v4 engine, and verification gates.
- **[Security Audit & Hardening (`docs/SECURITY_AUDIT.md`)](./docs/SECURITY_AUDIT.md)** — threat model, 7-point security rubric, `npm audit` dependency upgrades (`0` advisories), and code-level hardening across all surfaces.
- **[AI Design Workflow (`docs/AI_DESIGN_WORKFLOW.md`)](./docs/AI_DESIGN_WORKFLOW.md)** — how `signature-style` (`tokens.json`, `SYSTEM_PROMPT.md`, `llms.txt`, `signature-mcp`) pairs with AI design and engineering skills (`hallmark`, `better-motion`, `better-accessibility`, `diagram-design`, `frontend-slides`, `ui-ux-pro-max`, `modern-web-guidance`, `gemini-frontend-design`).
- **[Storybook Manual (`STORYBOOK.md`)](./STORYBOOK.md)** — human-readable philosophy, color glossary, and React component API reference.
- **[System Prompt (`SYSTEM_PROMPT.md`)](./SYSTEM_PROMPT.md)** — Universal AI Replication Contract, Destructive Action Norm, and Pruning Protocol.
- **[Migration Guide (`docs/MIGRATION.md`)](./docs/MIGRATION.md)** — upgrade paths across `v3.x` / `v4.x` scope and vocabulary changes.
- **[Schema v3 (`docs/SCHEMA_V3.md`)](./docs/SCHEMA_V3.md)** & **[Publishing Runbook (`docs/PUBLISHING.md`)](./docs/PUBLISHING.md)** — backend wire contract and tag-driven release flow.

---

## Accessibility & License

- **Keyboard-first** — visible focus rings ride `var(--color-cake-primary)`, `?` opens the keyboard map, native `<dialog>` and modal traps restore focus on close, and roving `tabIndex` + `combobox`/`listbox` patterns govern tabs and command palettes.
- **Reduced-motion compliance** — every CSS transition/animation, `motion/react` tree, and `gpuMotion` spring honors `prefers-reduced-motion` and `[data-sig-motion="reduced"]`.
- **Contrast verified** — automated gates measure ink (`>= 4.5:1`), display/UI (`>= 3.0:1`), and chromatic tokens across themes and `v2/` flavors; `verify:a11y` audits live views with `axe-core` and keyboard tab-walks.
- **MIT** — free to use, fork, and ship. See [LICENSE](./LICENSE).
