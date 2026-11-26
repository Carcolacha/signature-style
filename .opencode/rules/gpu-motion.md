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
- [ ] JS animation goes ONLY through `src/motion/gpuMotion.ts`.

## The gpuMotion.ts contract (what reviewers enforce)

- `CSS.supports` validates the easing BEFORE `element.animate` — a
  `linear()` string throws in WAAPI on engines where CSS degrades; fall
  back to the mirrored bezier (`SPRING_BEZIER` must byte-equal
  `--sig-ease-spring`; gate sg-motion-tokenparity).
- GPU properties only — a `TypeError` on anything else (loud, dev-time).
- NEVER `fill: "forwards"` (a persisted animation is a leaked layer lease).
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
5. Prefer `clip-path: inset()` over `scaleX` when the animated element has a
   `border-radius` — scaleX squashes the cap (the ProgressBar retarget).
