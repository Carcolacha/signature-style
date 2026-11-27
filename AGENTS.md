# AGENTS.md — Signature Style (@carcolacha/signature-style)

A zero-dependency design system: token-driven CSS core + React primitives +
zero-react web components, enforced by ~40 machine gates. Every claim the docs
make is gate-checked; every violation is style-guarded.

## Hard constraints (violating any of these fails the battery)

1. **The 3-line cascade lock** — `css/signature-style.css` lines 1–3
   (`@layer tokens, base, cascade, overrides;` / the Inter font `@import` /
   the tokens `@import`) are byte-untouchable and order-load-bearing. New
   imports join at line 4+. See `.opencode/rules/css-cascade-lock.md`.
2. **Zero npm dependencies** — `dependencies` stays empty; new code uses
   DOM/Node built-ins only. Validation is hand-rolled
   (`shared/schema.ts` guard patterns), never a validator library.
3. **The motion treaty** — only `transform` / `opacity` / `clip-path` +
   registered `--sig-*` custom properties animate. Never `box-shadow`,
   layout geometry, or `transition: all`. See `.opencode/rules/gpu-motion.md`.
   OS-reduced desktop (KDE/XFCE): `data-sig-motion="force"` on `<html>`
   (the Motion Lab's FORCE preview) re-enables motion — every collapse
   gate carries the `:root:not([data-sig-motion="force"])` exemption.
4. **The anti-slop + security guard** — `scripts/verify-style-guard.mjs`
   enforces 19 slop rules + the motion treaty + 2 security rules over the
   fixed manifest. Sanctions (the dated debt ledger) shrink, never grow.
5. **Bundle parity** — tokens.json, css/tokens.css `:root`, and the
   ThemeProvider `TOKEN_KEYS` whitelist move in lockstep; gates (a)/(d)/(b7)
   prove it. Adding a token is a three-write change.

## The verify mandate

`npm run verify` before declaring ANY task complete — plus the touched
surface's variants (`verify:style`, `verify:playground`, `verify:wc`,
`verify:cli`, `verify:contrast`; builds: `build`, `build:wc`, `typecheck`,
`typecheck:wc`). `/verify` runs the full battery. A diff that adds a
violation is rejected and fixed — no exceptions.

## Pointer map

| File | Content |
|---|---|
| `.opencode/rules/signature-design-security.md` | THE codifying rule file: cascade lock, motion treaty, XSS/CSP, all 19 slop rules, enforcement clause |
| `.opencode/rules/css-cascade-lock.md` | Layer doctrine, tokens parity, ledger discipline |
| `.opencode/rules/gpu-motion.md` | The motion treaty as a review checklist |
| `.opencode/rules/security-web.md` | CSP policy, XSS prevention, secrets hygiene |
| `.opencode/instructions/INSTRUCTIONS.md` | Session instructions (security checks, commit battery) |
| `scripts/verify-style-guard.mjs` | The guard itself — the authoritative rule text |
| `SYSTEM_PROMPT.md` / `STORYBOOK.md` | The product doctrine + component docs |
