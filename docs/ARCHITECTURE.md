# Architecture Guide — `@carcolacha/signature-style` (`v4.4.0`)

This guide explains how every part of the `signature-style` repository fits together, which contracts are frozen for backward compatibility, and how the automated verification suite keeps CSS, TypeScript, Web Components, and studios aligned.

---

## 1. Mental Model: One Engine, Ten Surfaces

At the center sits a **zero-dependency token & CSS cascade engine** (`tokens.json` + `css/`). Around it live delivery targets for consumers (`./react`, `./wc`, `bin/cli.mjs`), an AI visual auditor (`packages/signature-mcp/`), three interactive showcase/studio apps (`playground/`, `studio-v5/`, `v2/`), and a reference backend (`examples/fastapi-starter/`).

```
tokens.json + css/ (CSS Cascade Lock + GPU Motion Tokens)
  ├── ./css   ──────────────────────────────────────────▶ Any HTML/CSS app
  ├── ./react (react/ + src/motion/) ───────────────────▶ React 18+ apps (peerDeps only)
  ├── ./wc    (wc/src/ -> dist/wc/) ────────────────────▶ Zero-React Custom Elements
  ├── CLI     (bin/cli.mjs, themes.mjs, templates.mjs) ─▶ npx scaffolders
  ├── MCP     (packages/signature-mcp/src/server.ts) ───▶ Playwright Visual Cortex (5 tools, 4 resources)
  ├── Apps    playground/ (:5173) | studio-v5/ (:5174) | v2/ (:5175)
  └── Backend examples/fastapi-starter/ (:8000) ────────▶ Reference FastAPI + SQLite API
```

---

## 2. Package Boundary Contract (`package.json`)

The published npm package (`@carcolacha/signature-style`, `v4.4.0`) enforces a strict boundary so downstream consumers never pull Vite, Tailwind, Playwright, or animation libraries into their runtime graph:

1. **Zero Runtime `dependencies`**: Root `package.json` has **no `dependencies` field**. Tools like `vite`, `tailwindcss`, `@tailwindcss/vite`, `motion`, `animejs`, `playwright`, `axe-core`, `pixelmatch`, and `lucide-react` live strictly in `devDependencies`.
2. **Exact 4-Path `exports` Map**:
   - `"."` → `./tokens.json` (machine-readable token & doctrine manifest, also `"main"`)
   - `"./css"` → `./css/signature-style.css` (compiled stylesheet entry)
   - `"./react"` → `./react/index.js` + `./react/index.d.ts`
   - `"./wc"` → `./dist/wc/signature-wc.es.js` + `./dist/wc/index.d.ts`
3. **Locked `peerDependencies` Order**: Keys stay in exact order `["react", "react-dom", "lucide-react"]`, with `lucide-react` marked optional in `peerDependenciesMeta` so CSS-only and minimal setups never fail installation.
4. **Tarball Whitelist (`files`)**: Ships `bin/`, `css/`, `react/` (compiled `.js` + `.d.ts`, excluding `.tsx`/`.ts` sources), `dist/wc/`, `src/motion/` (compiled `.js` + `.d.ts`), `tokens.json`, `SYSTEM_PROMPT.md`, and `STORYBOOK.md`. Showcase apps (`playground/`, `studio-v5/`, `v2/`) and `examples/` never ride the npm tarball.

---

## 3. Core CSS Cascade & Structural Freeze (`css/`)

### The Cascade Lock (`css/signature-style.css`)
Lines 1–3 of `css/signature-style.css` are a frozen contract:

```css
@layer tokens, base, cascade, overrides;
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap");
@import "./tokens.css";
```

- **Why `@layer` order matters**: Declaring `@layer tokens, base, cascade, overrides;` on line 1 guarantees that consumer overrides in `overrides` always outrank `cascade` component rules and `tokens` defaults, regardless of bundler import ordering. `<ThemeProvider>` also re-injects this layer declaration at runtime when needed.
- **Why `Inter` comes before `./tokens.css`**: CSS specification requires `@import url(...)` font sheets to precede downstream stylesheet rules.
- **Component layers**: Additional component sheets (`./layers/motion-tokens.css` in `layer(tokens)`, plus `./timeline.css`, `./modal.css`, `./nav.css`, `./viz.css`, `./forms.css`, `./toast.css`, `./surface.css`, `./data.css`, `./primitives.css`, `./cards.css`, `./graph.css`, `./motion.css`, `./layers/motion-primitives.css`, `./command.css`, `./skeleton.css`, `./editorial.css`, `./overlays.css` in `layer(cascade)`) join explicitly into named layers.
- **Structural Freeze**: `css/cascade.css` and `css/overrides.css` remain byte-identical to git tag `v0.3.0` (`scripts/verify.mjs` gate `(s1)`).

### Core Surface Themes & Chromatic Rules (`css/tokens.css`, `tokens.json`)
- **3 Core Themes (`data-sig-theme`)**:
  - `mocha` (default / absent): `#1E1E2E` base, `#313244` surface, `#282A36` inset, Flamingo `#F2CDCD` + Teal `#94E2D5`.
  - `oled`: `#000000` base, `#0B0C10` surface, `#12141C` inset, inherits Mocha text & chromatic tokens.
  - `daylight`: `#F8FAFC` base, `#FFFFFF` surface, `#F1F5F9` inset, darkened WCAG-verified ink variants (`>= 3.1:1` on `#FFFFFF`).
- **Orthogonal Radius (`data-sig-radius`)**: `standard` (`8px` UI / `12px` card) or `sharp` (`0px` / `0px`), while `:root` retains legacy `6px` / `12px` defaults when unset.
- **Rule of Engagement**: Structural UI chrome uses Flamingo/Teal (`--color-cake-primary`, `--color-cake-secondary`). The 26 `--sig-*` chromatic tokens are reserved strictly for content (badges, tags, charts, avatars, timelines).
- **Two-Tier Contrast Policy**: Ink-tier tokens clear `4.5:1` for body copy; display-tier tokens (`>= 3.0:1`) are restricted to large headings, borders, fills, and metadata captions.

---

## 4. GPU-Only Motion Treaty

Both the core engine (`css/` + `src/motion/gpuMotion.ts`) and `v2/` follow one motion discipline:

- **Allowed Animated Properties**:
  - Composited properties: `transform`, `opacity`, `clip-path`, `filter` (`blur <= 24px`).
  - Registered `--sig-*` custom properties (driven via `springDrive` in `src/motion/gpuMotion.ts`).
  - The enumerated ink quartet (`color`, `border-color`, `background-color`, `outline-color`) exclusively via bare `var(--transition-standard)` — never `transition: all` and never `<prop> var(--transition-*)`.
  - Explicit dated exceptions documented in `scripts/verify-style-guard.mjs` (such as `grid-template-rows: 0fr -> 1fr` drawers, `stroke-dashoffset` SVG line sweeps, and `background-position` skeleton shimmers).
- **Zero `box-shadow` Transitions**: Elevation shadows on `.sig-surface-card` / `.sig-card` / `[data-elevation]` are static or instant paint swaps, never animated.
- **Time Dilation & Reduced Motion**:
  - `--sig-motion-scale` scales derived duration tokens (`calc(var(--sig-motion-scale, 1) * ...)`).
  - Under `@media (prefers-reduced-motion: reduce)` (when `:root:not([data-sig-motion="force"])`) or explicit `[data-sig-motion="reduced"]`, transforms collapse and durations shrink to `1ms` / `0.01ms` (never `0ms` for evented transitions so `transitionend` still fires).
- **One-Engine-Per-File Rule**: In Graph Studio, `motion/react` animates card nodes (`scale` + `opacity`) and `animejs` animates SVG edges (`strokeDashoffset`). Neither library may be imported into the same file (enforced by static gate).

---

## 5. Surface-by-Surface Breakdown

### React Library (`react/` & `src/motion/`)
- Exposes 50+ typed components across 8 pattern sets (Shell & Nav, Surface & Cards, Forms & Inputs, Telemetry & Graphs, Chronology & Planners, Data/Editorial/Feedback, Web Components bridge, Motion & Kinetics).
- `ThemeProvider` (`react/ThemeProvider.tsx`) checks `CSSLayerBlockRule` support, validates token overrides against a strict 60-token whitelist (blocking `{`, `}`, `;`, `\`), and injects the `@layer` declaration safely via `textContent`.
- `ConfirmDialog` enforces the Destructive Action Norm (Escape/scrim/Cancel safe-close, initial focus on Cancel, focus return to trigger).

### Web Components (`wc/src/` → `dist/wc/`)
- Built via `npm run build:wc` (`vite.wc.config.ts` + `tsc -p wc/tsconfig.json`).
- Six zero-React `HTMLElement` subclasses with shadow DOM (`<sig-surface-card>`, `<sig-badge>`, `<sig-progress-bar>`, `<sig-stat-ring>`, `<sig-callout>`, `<sig-carousel>`).
- Consume `--sig-*` CSS variables straight across shadow DOM boundaries (`color-mix()` + `var()` only, zero hex literals).

### CLI Scaffolder (`bin/`)
- `bin/cli.mjs` + `bin/themes.mjs` + `bin/templates.mjs`: pure ESM using Node built-ins only (`node:fs`, `node:path`, `node:readline`, `node:process`).
- Detects `vite-react`, `next`, `html`, or `fresh` projects; resolves single-theme `:root` CSS into `signature-tokens.css`; scaffolds `minimal`, `bento`, `telemetry`, or `microlab` templates without clobbering existing files unless `--force` is passed.
- `scripts/verify-cli.mjs` verifies that `bin/themes.mjs` never drifts from `css/tokens.css`.

### Visual Cortex MCP (`packages/signature-mcp/`)
- Standalone private package (`@carcolacha/signature-mcp`, `McpServer` metadata `3.5.0`) using `@modelcontextprotocol/sdk`, `zod ^4.6.7`, and `playwright 1.65.0` (pinned to the root repo's Playwright version so one shared Chromium binary is reused).
- Serves 5 tools (`inspect_layout`, `audit_contrast`, `audit_e1_shadows`, `audit_motion`, `capture_viewport_matrix`) and 4 resources (`signature://tokens`, `signature://agents-md`, `signature://llms-txt`, `signature://ecosystem`).

### Playground (`playground/`, `:5173`)
- True package consumer importing `@carcolacha/signature-style/css` and `@carcolacha/signature-style/react` through `package.json` `exports`.
- 9 views including Dashboard, Pattern Studio, Templates Studio (`telemetry` & `microlab`), Graph Studio, Motion Lab, Analytics & Planner, Chronicle, AI Codex, and Master Index.
- Generates machine-readable `playground/public/llms.txt` and `llms-full.txt` via `npm run llms`.

### Studio v5 (`studio-v5/`, `:5174`)
- Architectural left-rail workstation with 11 views (`Workbench`, `Graph Studio`, `Analytics & Planner`, `Math, Docs & Sheets`, `Motion Lab`, `Pattern Studio`, `Templates`, `Media & Decks`, `Master Index`, `AI Codex`, `API & Tool Hub`).
- Features 3 aesthetic packs (`Atelier`, `Pixel`, `Sakura OS / Anime` with Waybar HUD), an interactive `KnowledgeSuiteView` (LaTeX-to-MathML renderer and safe spreadsheet formula evaluator), and `studio-v5/public/` context artifacts generated via `npm run studio:v5:context`.

### Signature Style v2 (`v2/`, `:5175`)
- **Tailwind CSS v4 Engine**: `v2/src/styles/signature-v2.css` binds CSS custom properties into Tailwind v4 utilities via `@theme inline` (`bg-canvas`, `bg-surface`, `bg-inset`, `text-ink`, `text-ink-bright`, `text-ink-muted`, `bg-accent`, `text-on-accent`, plus all `--color-sig-*` utilities).
- **4 Surface Flavors** (`v2/src/engine/tokens.ts`): `Mocha`, `OLED`, `Daylight`, and `Editorial Ink`, managed by `SignatureV2Provider` (`v2/src/engine/SignatureV2Context.tsx`) with frame-synchronized `data-sig-switching="true"` smear suppression and unified `motionMode` (`data-sig-motion="force"` vs `"reduced"` + `<MotionConfig reducedMotion=...>`).
- **Live Contrast Auditor** (`v2/src/engine/contrast.ts`): Computes 26 core + chromatic pairs (`10` core + `16` chromatic) across all 4 flavors.
- **5 Exporters** (`v2/src/engine/exporters.ts`): Tailwind CSS v4 `@theme inline` CSS, Pure CSS variables, Audited Tokens JSON, React `SignatureProvider.tsx`, and Standalone 1920x1080 HTML Deck (`Speaker-led` or `Reading-first`).
- **6 UI Primitives & 5 Studio Views**: `SigButton`, `SigTabs`, `SigDialog`, `SigToast`, `SigIconSwap`, `SigCommandPalette`; `CustomizerStudioView`, `ComponentWorkbenchView`, `MotionLabV2View`, `A11yAuditorView`, `DiagramsDecksView`.

### FastAPI Starter (`examples/fastapi-starter/`, `:8000`)
- Mirrors `shared/schema.ts` and `docs/SCHEMA_V3.md` 1:1 with Pydantic v2 (`models.py`), parameterized in-memory SQLite (`database.py`), and FastAPI routes (`main.py`) using integer cents (`allocation_cents`, `amount_cents`) and `--sig-*` token validation.

---

## 6. Verification & Gate Suite

All scripts live in `scripts/` and `playground/`:

| Command | Script | What It Enforces |
|---|---|---|
| `npm run verify` | `scripts/verify.mjs` | Master release gate: token parity, frozen `cascade.css`/`overrides.css`, 4-path `exports`, React/WC/CLI/security checks |
| `npm run verify:style` | `scripts/verify-style-guard.mjs` | Anti-slop rules (`sg-slop-*`), motion treaty (`sg-motion-*`), and static XSS/eval sink scan (`sg-sec-01/02`) |
| `npm run verify:motion` | `scripts/verify-gpumotion.mjs` | Node-side `rAF` unit suite for `springDrive` physics and `prefersReducedMotion` (`data-sig-motion="force"`) |
| `npm run verify:contrast` | `playground/verify-contrast.mjs` | Two-tier WCAG contrast check across `Mocha`, `OLED`, and `Daylight` (`tokens.json` parity) |
| `npm run verify:standalone` | `scripts/verify-standalone.mjs` | Working-tree purity scan across `.md` and code files (zero banned legacy domain vocabulary) |
| `npm run verify:cli` | `scripts/verify-cli.mjs` | CLI scaffold behavior, `--force` safety, and `bin/themes.mjs` parity vs `css/tokens.css` |
| `npm run verify:wc` | `scripts/verify-wc.mjs` | Playwright Chromium tests for all 6 Web Components (`./wc`) |
| `npm run verify:playground` | `playground/verify-playground.mjs` | Playground structural, bundle, `peerDependencies` key-order, and version-parity gates |
| `npm run verify:mcp` | `scripts/verify-mcp.mjs` | JSON-RPC smoke test against `packages/signature-mcp` (requires `:5173` playground running) |
| `npm run verify:a11y` | `scripts/verify-a11y.mjs` | `axe-core`, keyboard tab-walk, focus-halo, live-region, and `inert` sweep (requires `:5173` running) |
| `npm run verify:visual-diff` | `scripts/verify-visual-diff.mjs` | Pixelmatch screenshot diff against `scripts/goldens/` (`1440x900`, 0.1% tolerance; requires `:5173`) |
| `npm run verify:examples` | `scripts/verify-examples.mjs` | Python `py_compile` + FastAPI contract & tarball-exclusion checks |
| `npm run typecheck` / `typecheck:wc` / `v2:typecheck` | `tsc --noEmit` | Strict TypeScript verification across React, Web Components, and `v2/` |
| `npm run build` / `build:wc` / `playground:build` / `studio:v5:build` / `v2:build` | `tsc` / `vite build` | Production builds across all deliverables |
