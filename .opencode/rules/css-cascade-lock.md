---
paths:
  - "css/**"
  - "react/**"
  - "wc/src/**"
  - "playground/**"
  - "shared/**"
  - "scripts/**"
---

# CSS Cascade & Ledger Discipline

## The layer order is load-bearing

`@layer tokens, base, cascade, overrides;` (css/signature-style.css line 1)
claims the layer ranking for the whole document — unlayered host CSS can
only outrank layers, never reorder them. The Inter font `@import` (line 2)
must precede every other `@import` (CSS spec). The tokens import (line 3)
must come first among the layer files. New imports join at line 4+:

```css
@import "./layers/motion-tokens.css" layer(tokens);      /* joins tokens */
@import "./layers/motion-primitives.css" layer(cascade); /* joins cascade */
```

A layer file must carry NO internal `@layer` block — the import's
`layer(...)` destination IS the layer; an internal block nests
(`tokens.tokens`) and loses the slot.

## Tokens parity — the triple-write warning

Adding or changing a token is a THREE-write change, gate-proven:

1. `css/tokens.css` `:root` (the engine),
2. `tokens.json` (the shipped manifest — `shared.tokens` is frozen except
   authorized deltas),
3. `react/ThemeProvider.tsx` `TOKEN_KEYS` (+ its `.d.ts` emit).

Gates (a)/(d)/(b7)/(mo1) cross-check the three. Motion tokens live in
`css/layers/motion-tokens.css` (the tokens LAYER, not tokens.css) precisely
so they stay outside the whitelist contract — do not move them into
tokens.css without intending the triple-write.

## Theme rules the gates pin

- `--transition-standard` is the ENUMERATED INK CONTRACT (color,
  border-color, background-color, outline-color — 0.15s ease-out). Never
  re-broaden it to `all`; never prefix a property before the var.
- The 9 kinetic tokens (`--ease-*` / `--dur-*` / `--sig-motion-scale`) keep
  their exact `linear()` samplings and dial derivations (gate mo1).
- `bin/themes.mjs` must mirror tokens.css `:root` value-for-value (gate
  cli2) — a token edit without the mirror fails verify:cli.
- `bin/themes.mjs` is a pure data module: no imports, ever (gate cli1).

## Ledger discipline (BASELINE_SANCTIONS)

The dated-debt ledger in `scripts/verify-style-guard.mjs` holds only
ALLOWED doctrine exceptions. Rules:

- Sanctions shrink, never grow. A new violation without a ledger entry = hard
  fail; adding a ledger entry for your own new violation is FORBIDDEN.
- Pruning an entry requires the underlying pattern to be gone — the guard
  prints `(stale)` for entries matching nothing; prune those on sight.
- `removedIn: null` rows are doctrine exceptions (allowed forever), not debt.
- Line-number pins use a ±3 match window — if your edit shifts a pinned
  line, re-pin the entry in the same change.

## Frozen surfaces (do not touch without explicit authorization)

- `css/signature-style.css` lines 1–3 (the cascade lock).
- `css/cascade.css` + `css/overrides.css` (byte-frozen since v0.3.0, gate s1).
- The (b7)/(n-hub4) locked prefixes: `css/ react/ demo/ scripts/ tools/ bin/
  SYSTEM_PROMPT.md tokens.json` — moves must land inside the enumerated
  authorized set in `playground/verify-playground.mjs`. If your task needs a
  new authorization, surface it; do not edit blind.
