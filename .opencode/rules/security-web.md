---
paths:
  - "**/*.css"
  - "**/*.tsx"
  - "**/*.ts"
  - "**/*.html"
  - "**/*.mjs"
---

# Web Security Rules (Signature Style)

Adapted from the ECC web-security baseline to THIS repo's shipped policy.
Where the generic baseline and this file disagree, this file wins — it
describes what the gates actually enforce.

## Content Security Policy — the SHIPPED policy

The playground ships this exact policy (the `sig-csp-meta` vite plugin,
build-only injection; `npm run playground` dev mode is the documented
exemption — HMR streams inline scripts/styles a strict policy would block):

```text
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  img-src 'self' data:;
  connect-src 'self';
  object-src 'none';
  base-uri 'self';
  frame-src 'none';
```

- `script-src 'self'` with NO nonce/CDN grants — the build emits exactly one
  external module script; inline scripts are banned by policy AND by the
  zero-dependency doctrine.
- `'unsafe-inline'` in style-src is the ONE deliberate grant: the
  ThemeProvider re-injects a `<style>` element at runtime (the VULN-2 layer
  patch); `style-src` gates `<style>` elements. CSSOM writes
  (`style.setProperty`) are not CSP-governed. Do not cargo-cult changes into
  this block; do not loosen it.
- The playground makes ZERO runtime fetches — `connect-src 'self'` stays.
  (The only `fetch(` in playground source is a copyable teaching string,
  never executed.)

## XSS prevention (sg-sec-01 — zero baseline, hard fail)

- NEVER `dangerouslySetInnerHTML`, `innerHTML`/`outerHTML` assignment, or
  `insertAdjacentHTML` — anywhere in react/, wc/src/, playground/, bin/,
  demo/.
- NEVER `eval`, `new Function`, `setTimeout`/`setInterval` with a string
  body, or `document.write` (sg-sec-02).
- All dynamic text renders through `textContent` / React text nodes. There
  is no sanitizer to reach for because there is no HTML-injection path —
  keep it that way.

## Input validation & deserialization

- Workspace JSON (import files AND localStorage hydration) MUST pass the
  hand-rolled guards in `shared/schema.ts` — `sanitizeWorkspaceSnapshot`
  for payloads, `hasUnsafeKeys` (`__proto__`/`constructor`/`prototype`
  walk) before any hydration, `isSnapshotGraphNode`/`isSnapshotTimelineItem`
  per item, `categoryToken` against `SIG_TOKEN_ALLOWLIST`.
- NO validator libraries (zod et al.) — the zero-dependency doctrine.
  Extend the hand-rolled guard patterns instead.
- Never cast parsed JSON (`JSON.parse(raw) as T`) without a guard — a
  tampered-but-valid-JSON key falls back to the seed like a parse failure.

## External references

- The Inter font `@import` (Google Fonts) in css/signature-style.css line 2
  is the ONE sanctioned external reference (CSP-pinned to
  fonts.googleapis.com + fonts.gstatic.com). It loads offline-safe
  (`--font-sans` falls back to system-ui).
- NO other CDN scripts, styles, or fonts. No unpinned URLs. New external
  references require a CSP change — which makes the change reviewable.

## Secrets hygiene

- No hardcoded API keys, tokens, or passwords — there are no secrets in this
  repo by design (a client-side design system; the MotionLab teaches the
  zero-key fallback-first pattern).
- No telemetry, no analytics, no network beacons.
- Error messages never leak paths, stack traces, or storage values into the
  UI; toasts carry human copy only.
