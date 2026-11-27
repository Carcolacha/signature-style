---
paths:
  - "**/*.css"
  - "**/*.tsx"
  - "**/*.ts"
---

# GPU-Only Motion Treaty — the review checklist

Only `transform`, `opacity`, `clip-path`, and registered `--sig-*` custom
properties animate. Everything below is gate-enforced
(sg-motion-all / sg-motion-props / sg-motion-mercy / sg-motion-tokenparity)
AND reviewed by hand — the guard cannot see intent.

## The checklist (run it on every motion diff)

- [ ] Every `transition`/`@keyframes` target is `transform` / `opacity` /
      `clip-path` / a registered `--sig-*` custom property.
- [ ] No `transition: all` anywhere; no `<prop> var(--transition-standard)`
      composites (the var expands to a full list — the declaration drops).
- [ ] No `box-shadow`, `width`, `height`, `top/left/right/bottom`,
      `margin`, `padding`, or `filter: blur > 24px` in any transition or
      keyframe.
- [ ] Elevation = a STATIC shadow on `::after`, revealed by transitioning
      the pseudo's `opacity` + `scale(1.02 → 1)`. `border-radius: inherit`
      on the pseudo; the host carries `isolation: isolate`. NEVER transition
      the shadow itself.
- [ ] Enter/exit rides `@starting-style` + `allow-discrete`
      (`.sig-motion-enter`); the no-`@starting-style` fallback is "appears
      unanimated" — never a stranded invisible element.
- [ ] Stagger = `calc(min(var(--stagger-index, 0), 8) *
      var(--sig-stagger-step))` — the `min()` cap present.
- [ ] Reduced motion collapses durations to **0.01ms, NOT 0ms** (0ms fires
      no `transitionend`/`animationend`; the JS hatch listens for those).
      One central mercy block (css/layers/motion-tokens.css), both triggers
      (`prefers-reduced-motion` + `[data-sig-motion="reduced"]`); no
      per-component media queries.
- [ ] **THE FORCE EXEMPTION (4.2.1)**: every OS-reduce collapse is gated by
      `:root:not([data-sig-motion="force"])` (the mercies in motion-tokens.css,
      tokens.css, signature-style.css AND every per-component stand-down
      block), with a symmetric `[data-sig-motion="force"]` restore
      re-declaring the canonical ladder after the reduced override. A page
      (or the Motion Lab's FORCE preview) that sets the attribute on `<html>`
      re-enables motion even while the OS says reduce — the answer to the
      audited "static page on a KDE/XFCE desktop". A
      `[data-sig-motion="reduced"]` subtree override stays ungated: nearest
      intent wins. The JS probes respect it too (see below). Scope notes:
      `css/cascade.css` is byte-frozen (its `.skeleton` stand-down stays
      OS-driven), `no-preference`-gated ENHANCEMENTS keep their OS gate
      (they add motion, never strand content), and shadow sheets (wc) honor
      OS reduce via their own blankets — the attribute cannot reach shadow
      selectors, only the inherited dial crosses the boundary.
- [ ] JS animation goes ONLY through `src/motion/gpuMotion.ts`.

## The gpuMotion.ts contract (what reviewers enforce)

- `CSS.supports` validates the easing BEFORE `element.animate` — a
  `linear()` string throws in WAAPI on engines where CSS degrades; fall
  back to the mirrored bezier (`SPRING_BEZIER` must byte-equal
  `--sig-ease-spring`; gate sg-motion-tokenparity).
- GPU properties only — a `TypeError` on anything else (loud, dev-time).
- NEVER `fill: "forwards"` (a persisted animation is a leaked layer lease).
- `flip()` is commit-safe by construction — its end keyframe IS
  `transform: none`, the resting cascade state. `spring()` is NOT: with
  `fill: none` the element snaps back to its cascade state on finish, so
  the CALLER must commit the end state (styles/class) — via `onSettle`
  or beforehand. An uncommitted `to` is a snap-back to frame zero.
- `springDrive()` (4.2.1) — the damped-spring rAF driver writing
  `--sig-x`/`--sig-y`/`--sig-scale`; the transform formula lives
  permanently in the CONSUMER's CSS
  (`translate3d(var(--sig-x,0px),var(--sig-y,0px),0) scale(var(--sig-scale,1))`).
  One lease per element; re-entry RETARGETS from the current animated
  values with velocities carried (the driver's reason to exist); the
  settle writes the EXACT targets (the commit — no fill lease); reduced
  motion is an honest jump (targets written immediately, `onSettle` still
  fires); returns a cancel fn (unmount paths must call it). Capability
  only — NO forced consumer (KineticSurface/TiltSurface already smooth
  via their 120ms transform transition; the graph drag commits on
  pointerup). Unit battery: scripts/verify-gpumotion.mjs (`verify:motion`,
  wired into `npm run verify` as gate (gdrive)).
- `prefersReducedMotion()` is FORCE-AWARE: html
  `data-sig-motion="force"` beats the OS reduce signal (the react
  probes' ancestor walk is nearest-intent: force > reduced > OS).
- Handlers on `onfinish` AND `oncancel`; `.finished` rejections caught
  (AbortError on cancel is lifecycle, not an error — swallowing it is
  correct, not a bug).
- Re-entry cancels the element's prior animation (one lease per element).
- `will-change` promotion is transient and opt-in — never on text-bearing
  elements (a persisted layer lease costs subpixel AA); reset in BOTH
  handlers.
- No choreography/sequencing/stagger in JS — the cascade owns it.

## The sanctioned exceptions (do not add; prune only via the ledger)

- `grid-template-rows` ×3 — cards.css accordion, motion.css `.sig-lab-morph`,
  viz.css `.sig-ring__detail` (the 0fr→1fr drawers).
- `stroke-dashoffset` — viz.css StatRing arc + wc elements.ts mirror
  (paint-scoped SVG ink) and the `sig-line-sweep` keyframes (pathLength draw).
- `width` on `.tpl-studio__stage` (playground/styles.css) — the viewport
  emulator; the layout work IS the feature.
- Skeleton shimmer `background-position` — paint-only.
- The enumerated ink quartet via bare `var(--transition-standard)` — legal,
  not an exception.

## Jester-sourced gotchas (the ones that bite)

1. WAAPI throws on `linear()` where CSS degrades — always gate through
   `CSS.supports` first.
2. 0.01ms, never 0ms — the event lifecycle is the contract.
3. `will-change` on text = subpixel AA loss — one-shots promote transiently
   and reset in both handlers; persistent promotion is allowed ONLY on empty
   pseudo-elements in a hover loop.
4. `contain: paint` clips pseudo-element shadows — contained hosts
   (`.sig-surface-card`) answer with transform-only motion; the
   `.sig-elevate` illusion is for uncontained hosts.
5. A prefixed `var(--transition-*)` is a DEAD COMPOSITE —
   `transform var(--transition-transform)` doubles the keyword, the
   declaration drops at computed-value time, and the hover transform
   SNAPS (computed transition fell back to all/0s — measured). The var
   is the whole segment or nothing; sg-motion-all now fails the build
   on any `<prop> var(--transition-*)` prefix.
6. Prefer `clip-path: inset()` over `scaleX` when the animated element has a
   `border-radius` — scaleX squashes the cap (the ProgressBar retarget).
