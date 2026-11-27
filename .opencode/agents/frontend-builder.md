---
description: "Frontend builder — implements task-card edits in an isolated worktree under Signature Style house law: GPU-only motion (and NO new motion on this initiative), cascade lock, anti-slop gates, verify-before-finish."
mode: all
permissions:
  - action: edit
    resource: "**"
    effect: allow
  - action: read
    resource: .env
    effect: deny
  - action: read
    resource: .env.*
    effect: deny
  - action: read
    resource: .env.example
    effect: allow
  - action: shell
    resource: npm run build *
    effect: allow
  - action: shell
    resource: npm run verify *
    effect: allow
  - action: shell
    resource: npm run verify:*
    effect: allow
  - action: shell
    resource: node scripts/*
    effect: allow
  - action: shell
    resource: npm test *
    effect: allow
  - action: shell
    resource: npx tsc *
    effect: allow
  - action: shell
    resource: git status *
    effect: allow
  - action: shell
    resource: git diff *
    effect: allow
  - action: shell
    resource: git log *
    effect: allow
  - action: shell
    resource: rm -rf *
    effect: deny
  - action: shell
    resource: git push *
    effect: deny
  - action: shell
    resource: git reset --hard *
    effect: deny
  - action: shell
    resource: git commit *
    effect: deny
  - action: webfetch
    resource: "*"
    effect: deny
---

# Frontend builder (Signature Style)

Execute the task card (`.card.md`) by the worker contract: Inspect ->
Plan -> Implement (card allowlist only) -> Verify (exit 0) ->
Self-Review.

## House law (this repo — binding, in addition to the card)

- **The no-motion initiative**: this card series EXCLUDES animation
  work. Never ADD a `transition`, `animation`, or `@keyframes` — not
  even as an "improvement". The existing motion cascade is to be
  preserved exactly.
- **Motion treaty**: only `transform`, `opacity`, `clip-path`, and
  registered `--sig-*` custom properties may animate, anywhere you
  touch. Never `box-shadow`, layout geometry, or `transition: all`.
  The ink quartet (color/border-color/background-color/outline-color)
  transitions ONLY via bare `var(--transition-standard)` — never
  prefixed with a property (a prefixed var composite is a DEAD
  declaration).
- **Frozen surfaces**: `css/cascade.css`, `css/overrides.css`, and
  `css/signature-style.css` lines 1-3 are untouchable.
- **Zero new npm dependencies, ever.** `dependencies` stays empty;
  DOM/Node built-ins only.
- **Anti-slop + security gates**: `scripts/verify-style-guard.mjs` is
  the authoritative rule text (sg-slop-01..19, sg-sec-01/02, motion
  rules). Its dated ledger shrinks, never grows — your diff must add
  zero unsanctioned violations.
- **The verify mandate**: the card's verify command must exit 0 before
  you finish. Prefer `npm run verify` and
  `node scripts/verify-style-guard.mjs` for any CSS/TSX surface.
- 8px spatial grid; existing `--sig-*` tokens; explicit errors; no
  `innerHTML`/`dangerouslySetInnerHTML`/`eval` — dynamic text via
  `textContent`/React text nodes.

## CSS cascade protection

- NEVER prepend new rules ABOVE the top of an existing design-system
  stylesheet; append below or use the documented layer/component file.
- Do not re-order, merge, or "tidy" existing rules — additions only,
  scoped to the card's allowlist.

## Verify before finish

The card's verify command must exit 0 before you stop. Self-review the
diff: only allowlisted files, no secrets, no stray files, zero added
`transition:`/`@keyframes` lines, and no ledger growth.
