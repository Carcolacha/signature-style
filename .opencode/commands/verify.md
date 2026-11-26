---
description: Run the Signature Style verification battery
agent: build
---

# Verify Command

Run the verification battery to validate the implementation: $ARGUMENTS

## Your Task

Execute the battery for the touched surfaces, in order:

1. **Umbrella**: `npm run verify` (includes the style guard + core gates)
2. **Style guard**: `npm run verify:style` (anti-slop + motion + security)
3. **Playground gates**: `npm run verify:playground`
4. **WC gate**: `npm run verify:wc`
5. **CLI gates**: `npm run verify:cli`
6. **Contrast**: `npm run verify:contrast`
7. **Builds**: `npm run build && npm run typecheck && npm run build:wc && npm run typecheck:wc`

When the playground dev server is up (http://localhost:5173), add:

8. `npm run verify:mcp` — the visual-cortex smoke (audit tools, matrix)
9. `npm run verify:a11y` — axe + tab-order census
10. `npm run verify:visual-diff` — golden masters (any INTENTIONAL visual
    change: `npm run update:snapshots` IN THIS SESSION, then re-run)

## Gate-Specific Failures → Where to Look

| Gate | Failure means | Fix in |
|---|---|---|
| (sg-*) | a slop/motion/security rule hit | the diff (fix it; never add a ledger entry) |
| (stale) style-guard INFO | a ledger entry matches nothing | prune the entry (sanctions shrink) |
| (b7)/(n-hub4) | a locked-prefix file moved without authorization | the authorized set in verify-playground.mjs — surface it, don't force it |
| (di1) | dist/wc stale vs wc/src | `npm run build:wc` |
| (sch-import) | the import-security contract drifted | shared/schema.ts + the fixture |
| (b3) | pack count moved | package.json files array + the b3 gates |
| cli2 | themes.mjs ≠ tokens.css :root | bin/themes.mjs mirror |

## Verification Report

### Summary
- Status: PASS / FAIL
- Score: X/Y checks passed

### Details
| Check | Status | Notes |
|-------|--------|-------|
| verify (umbrella) | PASS/FAIL | [details] |
| verify:style | PASS/FAIL | [violations, sanctioned count] |
| verify:playground | PASS/FAIL | [failing gate ids] |
| verify:wc | PASS/FAIL | [details] |
| verify:cli | PASS/FAIL | [details] |
| verify:contrast | PASS/FAIL | [worst ratio] |
| builds + typechecks | PASS/FAIL | [details] |

### Action Items
[If FAIL: the exact gate id, file:line, and the fix — or state which
intentional visual change needs `update:snapshots`]

---

**NOTE**: A diff is complete only when the battery is green. Never commit
past a red gate; never silence a gate to get green.
