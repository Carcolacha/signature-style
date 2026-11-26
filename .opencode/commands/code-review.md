---
description: Review code for quality, security, and gate compliance
agent: code-reviewer
subtask: true
---

# Code Review Command

Review code changes for quality, security, and gate compliance: $ARGUMENTS

## Your Task

1. **Get changed files**: run `git diff --name-only HEAD` (and
   `git status --short` for the untracked).
2. **Analyze each file** against the categories below.
3. **Generate the structured report** (the format at the bottom).
4. **You review only** — write/edit is denied; the requesting session applies
   fixes.

## Check Categories

### Repo Gate Compliance (CRITICAL)
- [ ] The 3-line cascade lock untouched (css/signature-style.css lines 1–3)
- [ ] The motion treaty holds: transform/opacity/clip-path + registered
      `--sig-*` only; no `transition: all`; no `<prop>
      var(--transition-standard)` composites; elevation = ::after static
      shadow + opacity/scale; reduced-motion 0.01ms (never 0ms)
- [ ] JS animation only through src/motion/gpuMotion.ts (CSS.supports
      easing check, no fill:forwards, onfinish+oncancel, transient
      will-change)
- [ ] sg-slop-01..19 clean — no new decorative mid-dots, eyebrows, sparkle
      icons, accent stripes, numbered prefixes, badge-before-h1, "quiet"/
      "real" copy, unmarked invented stats
- [ ] sg-sec-01/02 clean — no HTML-injection sinks, no string-spawned
      execution
- [ ] Workspace JSON paths guarded (sanitizeWorkspaceSnapshot +
      hasUnsafeKeys + SIG_TOKEN_ALLOWLIST) — no unguarded `JSON.parse as T`
- [ ] The ledger discipline: sanctions shrink, never grow; re-pinned lines
      stay within ±3; no new `removedIn` debt
- [ ] (pb1) package boundaries: react/ imports no playground/shared code;
      shared/ stays zero-import
- [ ] Zero new npm dependencies (dependencies stays empty)

### Security Issues (CRITICAL)
- [ ] Hardcoded credentials, API keys, tokens (should be none — ever)
- [ ] XSS vulnerabilities (unescaped user input, injection sinks)
- [ ] Missing input validation on any parsed-JSON path
- [ ] CSP loosened (the sig-csp-meta policy is frozen)

### Code Quality (HIGH)
- [ ] Functions > ~30 lines without a documented reason
- [ ] Deep nesting (> 4 levels)
- [ ] Missing error handling (bare catch without re-raise/comment)
- [ ] Dead code, console.log statements
- [ ] Missing JSDoc on exported APIs

### Consistency (MEDIUM)
- [ ] Token discipline: zero hex in css/ (the sanctioned rgba literals live
      only in surface.css + motion-primitives.css ::after); every color via
      var()/color-mix
- [ ] 8px-grid spacing tokens (no magic paddings)
- [ ] Class naming rides the .sig-* BEM contract
- [ ] Doc comments carry the WHY (the repo's load-bearing prose style)

## Report Format

For each issue:
```
[CRITICAL] Unguarded JSON hydration
File: playground/Foo.tsx:42
Issue: JSON.parse(raw) as T without a validator — a tampered key hydrates junk
Fix: pass the guard — usePersistentState(key, seed, isFooShape)
```

Then the verdict:
- **Approve**: no CRITICAL or HIGH issues; battery green
- **Warning**: MEDIUM issues only (fix before commit, not blocking review)
- **Block**: any CRITICAL/HIGH — list the exact fixes

Finish with: the exact battery commands the author must run
(`npm run verify` + the touched-surface variants) and their PASS/FAIL.
