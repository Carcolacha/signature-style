---
description: Run a comprehensive security review
agent: security-reviewer
subtask: true
---

# Security Review Command

Conduct a comprehensive security review: $ARGUMENTS

## Your Task

Analyze the specified code against OWASP guidance AND this repo's own
enforced treaties. You fix what you find (write/edit enabled) — then prove
the fix with the battery.

## Repo-Specific Checklist (run these FIRST — they are gate-backed)

- [ ] `npm run verify:style` green — sg-sec-01 (no dangerouslySetInnerHTML /
      innerHTML / insertAdjacentHTML) and sg-sec-02 (no eval / new Function /
      string setTimeout-setInterval / document.write) at zero hits
- [ ] Every workspace-JSON path (import + localStorage hydration) passes
      `sanitizeWorkspaceSnapshot` / `hasUnsafeKeys` / the per-item guards
      (shared/schema.ts) — grep for `JSON.parse(... ) as` casts without a
      guard
- [ ] `categoryToken` values ride `SIG_TOKEN_ALLOWLIST` at every hydration
      hop (App, workspace-repository, snapshot.ts, GraphMotionLayer clamp,
      react strokeFor clamp)
- [ ] CSP unchanged: the sig-csp-meta policy in playground/vite.config.ts is
      exactly the shipped policy; no new external origins; the only
      sanctioned external reference remains the Inter font chain
- [ ] The (sch-import) fixture still rejects: run the hostile fixture
      mentally against the guard — pollution key, CSS-inject token,
      `<img onerror>` tags, numeric link ids, wrong version
- [ ] No `JSON.parse(raw) as T` without a validator

## OWASP Sweep (adapted to a client-side design system)

1. **Injection** — no HTML-injection sinks (sg-sec-01); no string-built code
   execution (sg-sec-02); no shell interpolation in gate scripts with
   untrusted input (gates read repo files only).
2. **Broken Access Control** — N/A client-side, but check the MCP server
   (packages/signature-mcp) does not widen its default URL/selector surface
   carelessly.
3. **Sensitive Data Exposure** — the repo carries ZERO secrets by design;
   verify no keys/tokens/telmetry crept in; toasts carry human copy only.
4. **Security Misconfiguration** — the CSP meta present in the BUILT html
   (`playground/dist/index.html` after `npm run playground:build`);
   `object-src 'none'`, `frame-src 'none'`, `base-uri 'self'` intact.
5. **XSS** — textContent/React-text rendering everywhere; imported tags and
   labels render as text nodes.
6. **Insecure Deserialization** — the localStorage + import-file guards
   (the (sch-import) gate is the proof).
7. **Vulnerable Components** — `dependencies` MUST stay empty
   (zero-dependency doctrine); devDependencies are the only installs; flag
   any attempt to add a runtime dep.

## Report Format

### Critical Issues (blockers — fix immediately, in this session)
[issue, file:line, the fix applied]

### Hardened / Verified
[what you checked and found already guarded — cite the guard function]

### Recommendations
[non-blocking improvements]

---

**IMPORTANT**: Security issues are blockers. Re-run `npm run verify` and
`npm run verify:playground` after fixing — the battery must be green before
the review closes.
