---
description: Create an implementation plan with risk assessment
agent: planner
subtask: true
---

# Plan Command

Create a detailed implementation plan for: $ARGUMENTS

## Your Task

1. **Restate Requirements** — clarify what needs to be built/changed
2. **Map the Constraints** — which gates, locks, and ledger rows the change
   touches (this repo is gate-enforced; an unlisted constraint is a planning
   failure)
3. **Create the Step Plan** — phases with per-step file lists
4. **Wait for Confirmation** — MUST receive user approval before proceeding

## Constraint Map (fill for every plan)

- **Frozen surfaces touched?** css/signature-style.css lines 1–3;
  css/cascade.css + css/overrides.css; the (b7)/(n-hub4) locked prefixes
  (css/ react/ demo/ scripts/ tools/ bin/ SYSTEM_PROMPT.md tokens.json).
  If yes: name the authorization entry required.
- **Ledger impact?** Does the change prune sanctions (good) or need a new
  one (forbidden — redesign instead)?
- **Token changes?** Any new/changed custom property = the triple write
  (css/tokens.css :root + tokens.json + TOKEN_KEYS) or a layers/ file.
- **Bundle/wiring?** New files under src/ or react/ = tsc files[] +
  package.json files + the (b3) pack count; wc/src = build:wc + (di1).
- **Visual change?** Name the golden masters that will shift; the plan MUST
  schedule `npm run update:snapshots` in-session.

## Output Format

### Requirements Restatement
[Clear, concise restatement]

### Constraint Map
[The filled checklist above — gates touched, authorizations needed]

### Implementation Phases
[Phase 1: description]
- Step 1.1 (files)
- Step 1.2
...

### Dependencies
[None — this repo adds no npm dependencies. List only repo-internal
prerequisites (e.g. "requires playground running for verify:mcp").]

### Risks
- HIGH: [gate failures that block, doctrine conflicts, frozen-surface needs]
- MEDIUM: [needle re-pins, snapshot shifts, ledger churn]
- LOW: [cosmetic drift]

### Verification Plan
[The exact battery for this change — verify + the touched verify:* variants,
plus visual-diff/update:snapshots if UI moves]

**WAITING FOR CONFIRMATION**: Proceed with this plan? (yes/no/modify)

---

**CRITICAL**: Do NOT write any code until the user explicitly confirms.
Planning is read-only — cite file:line evidence for every constraint claim.
