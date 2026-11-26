# Signature Style — OpenCode Instructions

Adapted from the ECC harness baseline to this repository's doctrine. The
rules files (.opencode/rules/*) and AGENTS.md carry the binding constraints;
this file is the working session guide.

## Security Guidelines (CRITICAL)

### Mandatory checks before ANY commit

- [ ] No hardcoded secrets (there should be none anywhere — this is a
      client-side design system; the repo carries zero secrets by design)
- [ ] All user inputs validated through the hand-rolled guards
      (`shared/schema.ts`) — no validator libraries
- [ ] Workspace JSON passes `sanitizeWorkspaceSnapshot` + the
      `hasUnsafeKeys` pollution walk (import files AND localStorage reads)
- [ ] XSS prevention holds: no `dangerouslySetInnerHTML` / `innerHTML` /
      `insertAdjacentHTML` / `eval` / `new Function` (sg-sec-01/02) — all
      dynamic text through textContent / React text nodes
- [ ] Category tokens ride `SIG_TOKEN_ALLOWLIST` (the 26 chromatic names)
- [ ] Error messages carry human copy only — no paths, stacks, or storage
      values in UI strings

### Security Response Protocol

If a security issue is found:
1. STOP the current change
2. Invoke the **security-reviewer** agent (it fixes, not just reports)
3. Fix CRITICAL issues before continuing
4. Run `npm run verify` — the sg-sec rules and the (sch-import) gate must
   both be green
5. Look for the same pattern across the codebase before moving on

## Coding Style (this repo's conventions)

- **Type hints / JSDoc everywhere**; explicit errors
  (`throw new TypeError(...)` with the rule name in the message), never
  silent `catch` without re-raise or comment.
- **Vectorized/pure over imperative** in gate scripts; comments carry the
  WHY (the repo's doc style is load-bearing prose).
- **Zero dependencies**: DOM/Node built-ins only. Validation = the
  hand-rolled guard patterns of `shared/schema.ts`; never zod or any
  validator library.
- **Immutability** in React state updaters; causal-only data flow (never
  future data).
- **Many small files**; the existing module map is the organization — extend
  it, do not re-invent it.

## The gates you must never break (the short list)

- The 3-line cascade lock (css/signature-style.css lines 1–3).
- The motion treaty (transform/opacity/clip-path + registered `--sig-*`
  only; 0.01ms reduced-motion; gpuMotion.ts the only JS hatch).
- `transition: all` banned; `--transition-standard` is the enumerated ink
  contract.
- The 19 slop rules + 2 security rules (scripts/verify-style-guard.mjs).
- The ledger shrinks, never grows.
- Frozen surfaces: css/cascade.css, css/overrides.css, the (b7) locked
  prefixes without an authorization.

## Before Committing — THE BATTERY

Run, in order, and paste the tail of each:

```bash
npm run verify            # the umbrella (includes the style guard)
npm run verify:style      # the anti-slop + motion + security guard, standalone
npm run verify:playground # the playground gates (b1)-(b7), (sch-import), (e1)…
npm run verify:wc         # the zero-react WC gate (needs chromium)
npm run verify:cli        # the CLI scenarios + gates (cli1-3, tpl3, b3)
npm run verify:contrast   # WCAG on all three themes
npm run build && npm run typecheck
npm run build:wc && npm run typecheck:wc
```

When the playground dev server is up (`npm run playground`,
http://localhost:5173): also `npm run verify:mcp`, `npm run verify:a11y`,
and — for ANY visual/motion change — `npm run verify:visual-diff`
(regenerate intentionally with `npm run update:snapshots` IN THE SESSION,
never after the fact).

## Orchestration

- Use the **code-reviewer** agent after writing code (read-only; it reviews,
  you fix).
- Use the **security-reviewer** agent for anything touching inputs, the
  snapshot path, CSP, or the guard scripts.
- Use the **visual-critic** agent for any UI or motion diff — it drives the
  signature-mcp audit tools (audit_contrast, audit_motion,
  capture_viewport_matrix) against the running playground and REJECTS diffs
  that fail the motion treaty or the contrast floor.
- Use the **planner** agent before multi-file or frozen-surface changes.

## MCP permissions

`mcp_*` tools are set to `ask` — expect a confirmation prompt the first time
the visual-critic drives the audit tools. This is intentional: the MCP server
launches headless Chromium.
