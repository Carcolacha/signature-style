---
paths:
  - "**/*.css"
  - "**/*.tsx"
  - "**/*.ts"
  - "**/*.html"
  - "**/*.mjs"
---

# Signature Design & Security Rules (THE codifying file)

These rules are machine-enforced by `scripts/verify-style-guard.mjs`
(the sg-* rules), `scripts/verify.mjs`, and `playground/verify-playground.mjs`.
This document describes the enforcement EXACTLY — when in doubt, the gate
source is authoritative, never this prose.

## THE ENFORCEMENT CLAUSE (read first, read last)

Every agent session MUST run `npm run verify` (and the relevant `verify:*`
variants for touched surfaces) before declaring ANY task complete. Any diff
that adds a violation must be rejected and fixed before completion — no
exceptions, no "will fix later". The dated-debt ledger in
`scripts/verify-style-guard.mjs` (`BASELINE_SANCTIONS`) shrinks, never grows:
a change that adds a sanctioned pattern without a pre-existing ledger entry
is a hard failure, and pruning an entry is the ONLY direction the ledger moves.

## a) The 3-line CSS cascade lock

`css/signature-style.css` lines 1–3 are byte-frozen:

```css
@layer tokens, base, cascade, overrides;
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap");
@import "./tokens.css";
```

Why load-bearing: line 1 is the static half of the VULN-2 patch (layer order
is claimed by whichever declaration runs first; `verify.mjs` pins it via
`LAYER_STATEMENT`); line 2 MUST be the first `@import` (CSS spec: only
`@charset`/`@layer` may precede imports); line 3 loads the tokens every later
layer reads. NEVER modify, reorder, or prepend anything. New imports join at
line 4+ (e.g. `@import "./layers/motion-tokens.css" layer(tokens);`).

## b) The GPU-only motion treaty

Animate ONLY: `transform`, `opacity`, `clip-path`, and REGISTERED `--sig-*`
custom properties (`@property`).

Banned as animation/transition targets: `box-shadow`, `width`, `height`,
`top`/`left`/`right`/`bottom`, `margin`, `padding`, large `filter: blur`
(> 24px is its own rule), and `transition: all` (sg-motion-all). The
enumerated ink quartet (`color`, `border-color`, `background-color`,
`outline-color`) transitions ONLY through `--transition-standard`
(css/tokens.css) — never prefixed with a property (`background
var(--transition-standard)` is a dead composite; the declaration drops).

Patterns that ARE the treaty:
- **Elevation illusion**: a STATIC `box-shadow` on `::after`, revealed by
  transitioning the pseudo's `opacity` + `transform: scale(1.02 → 1)`
  (`.sig-elevate`, css/layers/motion-primitives.css). The shadow itself never
  transitions. Paint-contained hosts (`.sig-surface-card`) answer with
  transform-only motion — `contain: paint` clips pseudo shadows (measured).
- **Enter/exit**: `@starting-style` + `transition-behavior: allow-discrete`
  (`.sig-motion-enter`). Fallback = appears with no animation. Fail safe.
- **Stagger**: `calc(min(var(--stagger-index, 0), 8) * var(--sig-stagger-step))`
  — the `min()` cap so long lists never animate forever.
- **Reduced motion**: durations collapse to **0.01ms, NEVER 0ms** — a 0ms
  transition fires no `transitionend`/`animationend`, and the JS hatch
  listens for exactly those. One central mercy block
  (css/layers/motion-tokens.css) covers every subtree via inheritance; no
  per-component media queries.
- **The FORCE exemption (4.2.1)**: the OS-reduce collapses — the central
  mercies AND every per-component stand-down block — are gated by
  `:root:not([data-sig-motion="force"])`, with a symmetric
  `[data-sig-motion="force"]` restore after the reduced override. A page
  that sets data-sig-motion="force" on <html> (the Motion Lab's
  OFF/REDUCED/FORCE preview) re-enables motion under an OS-reduced
  desktop; a `[data-sig-motion="reduced"]` subtree stays ungated (nearest
  intent wins). The JS probes (gpuMotion prefersReducedMotion, the react
  instant-motion walk) are force-aware. The JS animation hatch also
  carries `springDrive()` (a damped-spring rAF driver writing
  --sig-x/--sig-y/--sig-scale, settle-snap commit, no in-tree consumer by
  doctrine — see .opencode/rules/gpu-motion.md for the contract).
- **JS escape hatch**: `src/motion/gpuMotion.ts` is the ONLY JS animation
  path. It validates easing through `CSS.supports` BEFORE `element.animate`
  (a `linear()` string throws in WAAPI where CSS degrades), animates GPU
  properties only (TypeError otherwise), never uses `fill: "forwards"`,
  handles `onfinish` AND `oncancel`, catches `.finished` rejections
  (AbortError on cancel is lifecycle, not failure), and promotes
  `will-change` transiently only for non-text one-shots (text loses subpixel
  AA under a persisted layer lease).

Sanctioned motion exceptions (the ledger's motion rows — do NOT add to them):
`grid-template-rows` ×3 (cards.css accordion, motion.css lab morph, viz.css
ring detail), `stroke-dashoffset` transitions ×2 (viz.css StatRing arc,
wc elements.ts mirror) + the `sig-line-sweep` keyframes (viz.css), the
templates-stage width glide (playground/styles.css — layout IS the feature),
and the skeleton shimmer (`background-position`, paint-only).

## c) XSS & CSP rules

- **sg-sec-01** — no `dangerouslySetInnerHTML`, no `innerHTML`/`outerHTML`
  assignment, no `insertAdjacentHTML`. **sg-sec-02** — no `eval`, no
  `new Function`, no `setTimeout`/`setInterval` with a string body, no
  `document.write`. Zero baseline: any hit is a hard failure.
- All dynamic text flows through `textContent` / React text nodes.
- **Workspace JSON imports MUST pass `sanitizeWorkspaceSnapshot`
  (shared/schema.ts)**: version check, array-shape checks, the 5000-item
  cap, per-item exhaustive guards, `categoryToken` locked to
  `SIG_TOKEN_ALLOWLIST` (the 26 chromatic names), tags length/charset-capped,
  and the `hasUnsafeKeys` pollution walk (`__proto__`/`constructor`/
  `prototype` reject the whole payload). localStorage hydration validates
  through the same guard family. Never cast parsed JSON (`as T`) without a
  guard.
- **CSP** (playground build): `default-src 'self'; script-src 'self';
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src
  'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src
  'self'; object-src 'none'; base-uri 'self'; frame-src 'none'` — injected
  by the `sig-csp-meta` vite plugin, BUILD ONLY (dev HMR is the documented
  exemption). `'unsafe-inline'` in style-src exists solely for the
  ThemeProvider's runtime `<style>` re-injection; CSSOM writes never needed
  it. Do not loosen the policy.

## d) The nineteen anti-slop rules (sg-slop-01..19)

Authoritative text: the `RULES` map in `scripts/verify-style-guard.mjs`.

| Rule | Banned pattern |
|---|---|
| sg-slop-01 | trailing arrow glyphs on buttons (> 20% of a file's buttons) |
| sg-slop-02 | inline `·`/`•` separators in user-facing strings |
| sg-slop-03 | decorative eyebrow labels without a count/date/value payload |
| sg-slop-04 | cream/off-white hex surfaces (luminance > 0.92, saturation < 0.12) |
| sg-slop-05 | single-word `<em>`/`<i>` wrapping inside h1/h2 |
| sg-slop-06 | sparkle/star/wand icon vocabulary (Sparkles, Sparkle, Wand2…) |
| sg-slop-07 | everything-in-a-card (> 70% card-wrapped blocks in a view) |
| sg-slop-08 | the word "quiet" in user-facing strings |
| sg-slop-09 | decorative `01.`-style numbered prefixes in rendered copy |
| sg-slop-10 | green pulse dots animating non-composited properties |
| sg-slop-11 | decorative blur orbs (`filter: blur` > 24px) |
| sg-slop-12 | "Instrument Serif" anywhere |
| sg-slop-13 | border-left accent stripes on cards/callouts (> 1px or accent var; 1px muted hairlines are ENDORSED) |
| sg-slop-14 | 3-column centered icon+heading marketing grids |
| sg-slop-15 | badge/pill element immediately preceding `<h1>` |
| sg-slop-16 | the word "real" in user-facing strings |
| sg-slop-17 | made-up stats (Nx / N%) without a `sig-verified-stat` marker |
| sg-slop-18 | runs of two-word sentences in UI copy |
| sg-slop-19 | IntersectionObserver scroll-reveal fades targeting sections |

Remaining doctrine exceptions (the ONLY sanctioned residue): the two
documented whites (slop-04: the Daylight theme surface, the destructive-voice
ink), the App's gate-verified "100% official palette" claim (slop-17 — the
gates ARE the verification), and the two 1px structural hairlines
(slop-13: nav drawer, forms field-group — rule 7 endorses 1px hairlines).

## e) Other standing gates an agent must not break

- **(pb1)** package boundary: `react/` never imports playground/shared code;
  `shared/` stays framework-neutral and zero-import.
- **(di1)** dist freshness: `dist/wc` is rebuilt (`npm run build:wc`) whenever
  `wc/src` changes.
- **(sch-import)** the snapshot-import security gate: the shallow shape
  guards stay retired; imports run `sanitizeWorkspaceSnapshot`; the
  `SIG_TOKEN_ALLOWLIST` mirrors tokens.json `sigPalette` exactly.
- **(b7)/(n-hub4)** the frozen-proof: files under `css/ react/ demo/
  scripts/ tools/ bin/ SYSTEM_PROMPT.md` move only inside the enumerated
  authorized set. Check the set BEFORE editing a locked file; if your task
  requires a new entry, say so explicitly rather than editing blind.
- **Structural freeze**: `css/cascade.css` + `css/overrides.css` are
  byte-identical to v0.3.0. Do not touch them.
