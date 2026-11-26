#!/usr/bin/env node
/**
 * verify-style-guard.mjs — THE ANTI-SLOP + MOTION-TREATY GUARD (4.2.0).
 *
 * A standalone, ZERO-DEPENDENCY (node built-ins only) static regression
 * gate for the design system's taste doctrine. Two rule families:
 *
 *   sg-slop-01..19  the nineteen anti-slop rules — arrows-on-buttons, dot
 *                   separators, decorative eyebrows, cream surfaces,
 *                   single-word <em> headings, sparkle icons,
 *                   everything-in-a-card, "quiet", 01./02. prefixes, green
 *                   pulse dots, blur orbs, Instrument Serif, border-left
 *                   stripes, 3-column marketing grids, badge-before-h1,
 *                   "real", made-up stats, two-word sentences, scroll
 *                   reveals on sections. Regression gates: several are
 *                   currently CLEAN by construction — they exist so the
 *                   slop cannot re-enter.
 *
 *   sg-motion-*     the motion treaty: no `transition: all` outside the
 *                   pinned tokens.css definitions (sg-motion-all); only
 *                   composited properties animate, with the dated
 *                   owner-approved exceptions (sg-motion-props); every
 *                   motion-bearing stylesheet rides a reduced-motion
 *                   story — in-file or the tokens.css central mercy
 *                   (sg-motion-mercy).
 *
 * Known, dated violations live in BASELINE_SANCTIONS (rule + file + line
 * ±3, a reason, and the chunk that sweeps them). Sanctioned-but-present
 * sites print as INFO, never failures; sanctions matching nothing print
 * as STALE so Chunk 2/4 can prune them. Any UNSANCTIONED violation
 * prints in the violations report and the process exits 1.
 *
 * Usage:
 *   node scripts/verify-style-guard.mjs          (the gate)
 *   import { runStyleGuard } from this module    (embeddable — verify.mjs)
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve, dirname, join, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// ---- BASELINE_SANCTIONS ------------------------------------------------------
// The dated debt ledger. `line` is optional; when present the match window
// is ±3 lines. `removedIn` names the chunk that sweeps the site (null =
// doctrine exception, swept never — it is ALLOWED, not debt).

/** The 4.2.0 audit date every baseline entry inherits. */
const BASELINE_ADDED = "2026-11-26";

/**
 * `transition: all` call sites (literal `all` or via var(--transition-standard)).
 * DATED DEBT — Chunk 2's motion-treaty sweep retargets every one of these
 * onto composited properties and prunes the entries.
 * @type {Array<[string, number]>}
 */
const TRANSITION_ALL_SITES = [
  ["css/cards.css", 125], ["css/cards.css", 606], ["css/cards.css", 661],
  ["css/cascade.css", 41], ["css/cascade.css", 67], ["css/cascade.css", 96], ["css/cascade.css", 125],
  ["css/data.css", 132],
  ["css/editorial.css", 193], ["css/editorial.css", 240], ["css/editorial.css", 356], ["css/editorial.css", 379],
  ["css/forms.css", 164], ["css/forms.css", 191], ["css/forms.css", 226], ["css/forms.css", 240],
  ["css/forms.css", 288], ["css/forms.css", 333], ["css/forms.css", 356], ["css/forms.css", 439],
  ["css/forms.css", 468], ["css/forms.css", 529], ["css/forms.css", 622], ["css/forms.css", 691],
  ["css/forms.css", 715], ["css/forms.css", 758],
  ["css/graph.css", 43], ["css/graph.css", 67],
  ["css/modal.css", 134],
  ["css/nav.css", 78], ["css/nav.css", 147], ["css/nav.css", 228],
  ["css/overrides.css", 39], ["css/overrides.css", 59], ["css/overrides.css", 81],
  ["css/primitives.css", 53],
  ["css/surface.css", 97],
  ["css/timeline.css", 185], ["css/timeline.css", 278], ["css/timeline.css", 329],
  ["css/timeline.css", 355], ["css/timeline.css", 407],
  ["css/viz.css", 280], ["css/viz.css", 294], ["css/viz.css", 334], ["css/viz.css", 345],
  ["playground/styles.css", 977], ["playground/styles.css", 1863], ["playground/styles.css", 2004],
  ["playground/styles.css", 2333], ["playground/styles.css", 2369],
  ["demo/index.html", 52],
  ["bin/cli.mjs", 187], ["bin/cli.mjs", 221], ["bin/cli.mjs", 239], ["bin/cli.mjs", 265],
];

/** Hand-curated entries (grouped sites share one reason line). */
const CURATED_SANCTIONS = [
  // sg-motion-props — the dated exceptions the treaty documents.
  { rule: "sg-motion-props", file: "css/viz.css", line: 82,
    reason: "OWNER-MANDATED physics: the progress fill rides `width 0.3s ease-out` (pinned by gate (v1))",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-motion-props", file: "playground/styles.css", line: 2410,
    reason: "the viewport emulator's width glide IS the feature (pinned by verify-playground.mjs:5877)",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-motion-props", file: "css/cards.css", line: 360,
    reason: "OWNER-APPROVED 4.0.0: accordion drawer opens on grid-template-rows 0fr→1fr (no max-height hack)",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-motion-props", file: "css/motion.css", line: 494,
    reason: "OWNER-APPROVED 4.0.0: MotionLab morphing drawer, the same grid-rows technique (Chunk 4 demo sweep candidate)",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-motion-props", file: "css/viz.css", line: 231,
    reason: "OWNER-APPROVED: the StatRing detail strip slides open on grid-template-rows",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-motion-props", file: "css/viz.css", line: 420,
    reason: "the StatRing arc: stroke-dashoffset CHANGES glide on the snappy spring (paint-scoped SVG ink)",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-motion-props", file: "css/skeleton.css", line: 38,
    reason: "skeleton shimmer: background-position sweep is PAINT-ONLY (no layout, no composite)",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-slop-06", file: "playground/components/GraphStudio.tsx", line: 707,
    reason: "the AI Expand Node affordance's Sparkles glyph — Chunk 4 copy/icon pass re-voices it",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-06", file: "playground/components/PatternStudio.tsx", line: 602,
    reason: "pattern demo metadata icon — Chunk 4 sweeps the studio iconography",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  // sg-slop-09 — the three sanctioned numbered systems (Chunk 4 sweep).
  { rule: "sg-slop-09", file: "playground/components/PatternStudio.tsx", line: 87,
    reason: "PatternStudio SET_ORDER (SET 01 → 07) — the studio's frame taxonomy, swept in Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-09", file: "playground/App.tsx", line: 468,
    reason: "App-level SET_ORDER mirror of the PatternStudio taxonomy — swept in Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-09", file: "playground/components/MotionLab.tsx", line: 279,
    reason: "MotionLab frame labels (frames 01-06) — swept in Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-09", file: "playground/components/MotionLab.tsx", line: 323,
    reason: "MotionLab frame labels (frames 01-06) — swept in Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-09", file: "playground/components/MotionLab.tsx", line: 355,
    reason: "MotionLab frame labels (frames 01-06) — swept in Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-09", file: "playground/components/MotionLab.tsx", line: 397,
    reason: "MotionLab frame labels (frames 01-06) — swept in Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  // sg-slop-13 — the 13 functional border-left strips (Chunk 4 sweep).
  { rule: "sg-slop-13", file: "css/toast.css", line: 60,
    reason: "functional status strip: the toast's --status rail (state semantics, not decoration) — Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "css/data.css", line: 181,
    reason: "functional status strip: table row --status rail — Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "css/editorial.css", line: 326,
    reason: "functional status strip: editorial callout --status rail — Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "css/editorial.css", line: 273,
    reason: "the pull-quote rule (a typographic device, not a stripe) — Chunk 4 re-decides",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "css/command.css", line: 106,
    reason: "palette active-state rail (2px transparent → cake on active) — Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "css/command.css", line: 119,
    reason: "palette active-state rail ink (var(--color-cake-primary)) — Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "playground/styles.css", line: 760,
    reason: "playground tab active-state rail — Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "playground/styles.css", line: 773,
    reason: "playground tab active-state rail ink — Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "css/nav.css", line: 168,
    reason: "drawer hairline (1px, muted) — listed for the ledger; the 1px hairline itself is legal",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-slop-13", file: "css/forms.css", line: 568,
    reason: "field-group hairline (1px, muted) — listed for the ledger; the 1px hairline itself is legal",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-slop-13", file: "demo/index.html", line: 211,
    reason: "demo chroma-event status rail (inline-style doctrine exception) — Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "demo/index.html", line: 346,
    reason: "demo event rail ink (inline var(--sig-peach) override) — Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-13", file: "bin/cli.mjs", line: 171,
    reason: "scaffolded callout template's status rail — swept when Chunk 4 re-voices the templates",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  // sg-slop-16 — "real" in shipped copy (Chunk 4 voice pass).
  { rule: "sg-slop-16", file: "playground/App.tsx", line: 1754,
    reason: "benchmark ledger prose ('real traces seed the pairs') — factual claim about the demo data, Chunk 4 re-voices",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-16", file: "bin/cli.mjs", line: 597,
    reason: "CLI next-steps copy ('real state: billing math') — Chunk 4 re-voices",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  { rule: "sg-slop-16", file: "playground/App.tsx", line: 2624,
    reason: "hub copy ('contact with a real org chart') — Chunk 4 re-voices",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  // sg-motion — the wc shadow-DOM mirrors of the sanctioned physics.
  { rule: "sg-motion-all", file: "wc/src/elements.ts", line: 127,
    reason: "the wc :host([interactive]) mirror of the surface hover elevation — Chunk 2 sweeps it with surface.css",
    added: BASELINE_ADDED, removedIn: "chunk-2" },
  { rule: "sg-motion-props", file: "wc/src/elements.ts", line: 306,
    reason: "OWNER-MANDATED physics mirror: the wc progress fill rides `width 0.3s ease-out` (cf. css/viz.css:82, gate (v1))",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-motion-props", file: "wc/src/elements.ts", line: 389,
    reason: "the wc StatRing arc: stroke-dashoffset glides on the spring (cf. css/viz.css:420)",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-motion-props", file: "css/viz.css", line: 388,
    reason: "OWNER-APPROVED 3.7.0: @keyframes sig-line-sweep draws via stroke-dashoffset (the pathLength line sweep)",
    added: BASELINE_ADDED, removedIn: null },
  // sg-slop-04 — the two doctrine whites.
  { rule: "sg-slop-04", file: "css/overlays.css", line: 111,
    reason: "documented doctrine exception #2: destructive-voice #FFFFFF ink on the crimson fill (gates-v400 computes 4.18:1)",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-slop-04", file: "css/tokens.css", line: 305,
    reason: "pinned theme surface: --bg-surface in the Daylight block — theme structure, not an AI cream wash",
    added: BASELINE_ADDED, removedIn: null },
  // sg-slop-09 — the MotionLab frame registry.
  { rule: "sg-slop-09", file: "playground/components/MotionLab.tsx", line: 68,
    reason: "FRAME_IDS registry behind the frame 01-06 labels — swept in Chunk 4",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  // sg-slop-15 — the scaffolded landing hero.
  { rule: "sg-slop-15", file: "bin/templates.mjs", line: 511,
    reason: "scaffolded SaaS-landing hero: rank badge above the callsign h1 — Chunk 4 template re-voice",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
  // sg-slop-17 — a gate-verified claim + by-design mock data.
  { rule: "sg-slop-17", file: "playground/App.tsx", line: 2021,
    reason: "gate-verified claim: the palette IS 100% official (gates (b)/(c) pin every hex) — not a made-up stat",
    added: BASELINE_ADDED, removedIn: null },
  { rule: "sg-slop-17", file: "bin/cli.mjs", line: 529,
    reason: "scaffolded telemetry mock data ('+12% vs last cycle') — invented BY DESIGN; Chunk 4 markers it sig-verified-stat",
    added: BASELINE_ADDED, removedIn: "chunk-4" },
];

/**
 * File-level dated sweeps (no line — the whole file's idiom is debt until
 * Chunk 4 re-voices the copy). Line-level precision is deliberately
 * traded away here: these files churn weekly and the entries die in
 * Chunk 4 anyway.
 * @type {string[]}
 */
const DOT_SEPARATOR_FILES = [
  "playground/App.tsx",
  "playground/components/CodexView.tsx",
  "playground/components/MotionLab.tsx",
  "playground/components/PatternStudio.tsx",
  "playground/components/ThemeCustomizer.tsx",
  "playground/index.html",
  "playground/templates/TelemetryCenterTemplate.tsx",
  "demo/index.html",
  "bin/templates.mjs",
];

/** @type {string[]} */
const EYEBROW_FILES = [
  "playground/App.tsx",
  "playground/components/CodexView.tsx",
  "playground/components/PatternStudio.tsx",
  "playground/components/ThemeCustomizer.tsx",
  "playground/templates/TelemetryCenterTemplate.tsx",
  "bin/templates.mjs",
];

/** @param {string} rule @param {string[]} files @param {string} reason @returns {object[]} */
const fileSweep = (rule, files, reason) =>
  files.map((file) => ({ rule, file, reason, added: BASELINE_ADDED, removedIn: "chunk-4" }));

/**
 * The full ledger: curated entries + the generated transition:all sweep +
 * the file-level copy sweeps.
 * @type {Array<{rule: string, file: string, line?: number, reason: string, added: string, removedIn: string|null}>}
 */
const BASELINE_SANCTIONS = [
  ...CURATED_SANCTIONS,
  ...fileSweep(
    "sg-slop-02",
    DOT_SEPARATOR_FILES,
    "the mid-dot separator is the current view-subtitle/table idiom — Chunk 4 re-voices every site",
  ),
  ...fileSweep(
    "sg-slop-03",
    EYEBROW_FILES,
    "decorative card eyebrows without structured payloads — Chunk 4's metadata pass",
  ),
  ...TRANSITION_ALL_SITES.map(([file, line]) => ({
    rule: "sg-motion-all",
    file,
    line,
    reason: "DATED BASELINE: --transition-standard / literal-all call site — Chunk 2's motion sweep retargets it",
    added: BASELINE_ADDED,
    removedIn: "chunk-2",
  })),
];

// ---- RULE CATALOG ------------------------------------------------------------

/** Rule id → one-line description (the report header per rule). */
const RULES = {
  "sg-slop-01": "trailing arrow glyphs on buttons (>20% of a file's buttons)",
  "sg-slop-02": "inline · / • separators in user-facing strings",
  "sg-slop-03": "decorative eyebrow labels (no count/date/value payload)",
  "sg-slop-04": "cream/off-white hex surfaces (luminance > 0.92, saturation < 0.12)",
  "sg-slop-05": "single-word <em>/<i> wrapping inside h1/h2",
  "sg-slop-06": "sparkle/star/wand icon vocabulary in component code",
  "sg-slop-07": "everything-in-a-card (>70% card-wrapped blocks in a view file)",
  "sg-slop-08": "the word 'quiet' in user-facing strings",
  "sg-slop-09": "decorative 01./02. numbered prefixes",
  "sg-slop-10": "green pulse dots animating non-composited properties",
  "sg-slop-11": "decorative blur orbs (filter: blur > 24px)",
  "sg-slop-12": "'Instrument Serif' anywhere",
  "sg-slop-13": "border-left accent stripes on cards/callouts (>1px or accent var)",
  "sg-slop-14": "3-column icon+heading marketing grids (repeat(3) + centered)",
  "sg-slop-15": "badge/pill element immediately preceding <h1>",
  "sg-slop-16": "the word 'real' in user-facing strings",
  "sg-slop-17": "made-up stats (Nx / N%) without a sig-verified-stat marker",
  "sg-slop-18": "runs of two-word sentences in UI copy",
  "sg-slop-19": "scroll-reveal fades (IntersectionObserver) targeting sections",
  "sg-motion-all": "transition: all / var(--transition-standard) outside tokens.css:100-101",
  "sg-motion-props": "non-composited animated properties (transition/@keyframes targets)",
  "sg-motion-mercy": "motion-bearing CSS without a reduced-motion story",
};

// ---- FILE MANIFEST -----------------------------------------------------------

/** Directories never walked. */
const SKIP_DIRS = new Set(["node_modules", "dist", ".git", ".opencode"]);

/**
 * Recursively collect files under `dir` whose extension is in `exts`.
 * @param {string} dir absolute directory
 * @param {Set<string>} exts extensions to keep (with dot)
 * @param {string[]} out accumulator of absolute paths
 * @returns {string[]} the accumulator
 */
function walk(dir, exts, out) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(join(dir, entry.name), exts, out);
    } else if (exts.has(extname(entry.name))) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

/**
 * The fixed audit manifest: the stylesheets, views, templates and CLI the
 * doctrine governs. Excludes build output (dist/) by construction.
 * @param {string} root repo root
 * @returns {Array<{rel: string, abs: string, kind: "css"|"tsx"|"ts"|"html"|"mjs"}>}
 */
function collectManifest(root) {
  const abs = [];
  for (const name of readdirSync(resolve(root, "css"))) {
    if (name.endsWith(".css")) abs.push(resolve(root, "css", name));
  }
  abs.push(resolve(root, "playground", "styles.css"));
  abs.push(...walk(resolve(root, "playground"), new Set([".tsx", ".html"]), []));
  abs.push(resolve(root, "demo", "index.html"));
  abs.push(resolve(root, "bin", "cli.mjs"), resolve(root, "bin", "templates.mjs"));
  abs.push(...walk(resolve(root, "react"), new Set([".tsx"]), []));
  abs.push(...walk(resolve(root, "wc", "src"), new Set([".ts"]), []));
  const seen = new Set();
  const manifest = [];
  for (const path of abs) {
    if (!statSyncSafe(path) || seen.has(path)) continue;
    seen.add(path);
    const ext = extname(path);
    const kind = ext === ".css" ? "css" : ext === ".tsx" ? "tsx" : ext === ".html" ? "html" : ext === ".mjs" ? "mjs" : "ts";
    manifest.push({ rel: relative(root, path).replaceAll("\\", "/"), abs: path, kind });
  }
  return manifest;
}

/** existsSync + isFile guard. @param {string} p @returns {boolean} */
function statSyncSafe(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

// ---- SOURCE VIEWS ------------------------------------------------------------

/**
 * Build a line-index for O(log n) line lookups.
 * @param {string} text source text
 * @returns {number[]} offsets of each line start
 */
function lineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\n") starts.push(i + 1);
  }
  return starts;
}

/**
 * 1-based line number for a character offset.
 * @param {number[]} starts line-start offsets
 * @param {number} idx character offset
 * @returns {number}
 */
function lineOf(starts, idx) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= idx) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

/**
 * Strip comments while PRESERVING line structure (comments become spaces)
 * and while respecting string/template state so `//` inside URLs or
 * template bodies survives. CSS: block comments. HTML: <!-- -->. JS-likes:
 * block + line comments (string-aware).
 * @param {string} text source
 * @param {string} kind css|html|tsx|ts|mjs
 * @returns {string} comment-free text with identical line numbers
 */
function stripComments(text, kind) {
  if (kind === "css") return replaceRanges(text, blockCommentRanges(text));
  if (kind === "html") return replaceRanges(text, htmlCommentRanges(text));
  return replaceRanges(text, jsCommentRanges(text));
}

/** @param {string} t @returns {Array<[number, number]>} */
function blockCommentRanges(t) {
  const ranges = [];
  for (let i = 0; i < t.length - 1; i++) {
    if (t[i] === "/" && t[i + 1] === "*") {
      const end = t.indexOf("*/", i + 2);
      const stop = end === -1 ? t.length : end + 2;
      ranges.push([i, stop]);
      i = stop - 1;
    }
  }
  return ranges;
}

/** @param {string} t @returns {Array<[number, number]>} */
function htmlCommentRanges(t) {
  const ranges = [];
  for (let i = 0; i < t.length - 3; i++) {
    if (t.slice(i, i + 4) === "<!--") {
      const end = t.indexOf("-->", i + 4);
      const stop = end === -1 ? t.length : end + 3;
      ranges.push([i, stop]);
      i = stop - 1;
    }
  }
  return ranges;
}

/** String-aware JS comment ranges. @param {string} t @returns {Array<[number, number]>} */
function jsCommentRanges(t) {
  const ranges = [];
  let quote = null;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (quote !== null) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
    } else if (ch === "/" && t[i + 1] === "*") {
      const end = t.indexOf("*/", i + 2);
      const stop = end === -1 ? t.length : end + 2;
      ranges.push([i, stop]);
      i = stop - 1;
    } else if (ch === "/" && t[i + 1] === "/") {
      const end = t.indexOf("\n", i + 2);
      const stop = end === -1 ? t.length : end;
      ranges.push([i, stop]);
      i = stop - 1;
    }
  }
  return ranges;
}

/** Blank out [start,end) ranges, keeping newlines. @param {string} t @param {Array<[number,number]>} rs @returns {string} */
function replaceRanges(t, rs) {
  if (rs.length === 0) return t;
  const chars = [...t];
  for (const [start, end] of rs) {
    for (let i = start; i < end; i++) {
      if (chars[i] !== "\n") chars[i] = " ";
    }
  }
  return chars.join("");
}

/**
 * Extract user-facing prose candidates from a comment-stripped source:
 * string literals (', ", ` — with template content de-tagged for .mjs),
 * bare JSX text lines, and user-facing HTML attributes/text.
 * @param {string} src comment-stripped source
 * @param {string} kind file kind
 * @returns {Array<{line: number, text: string, context: string}>}
 */
function proseCandidates(src, kind) {
  const starts = lineIndex(src);
  const out = [];
  if (kind === "css") return out;
  if (kind === "html") return htmlProse(src, starts, out);
  collectStringLiterals(src, starts, kind, out);
  collectBareTextLines(src, starts, out);
  return out;
}

/** HTML prose: element text + copy-bearing attributes. @returns {Array<{line:number,text:string,context:string}>} */
function htmlProse(src, starts, out) {
  const noStyles = src.replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<script[\s\S]*?<\/script>/gi, " ");
  const attrRe = /\s(?:title|aria-label|aria-description|alt|placeholder|label|data-copy)="([^"]*)"/g;
  for (const m of noStyles.matchAll(attrRe)) {
    if (m[1].trim() !== "") out.push({ line: lineOf(starts, m.index), text: m[1], context: "attr" });
  }
  const text = noStyles.replace(/<[^>]*>/g, "\n");
  for (const [i, raw] of text.split("\n").entries()) {
    const line = raw.trim();
    if (line !== "" && /[A-Za-z]/.test(line)) out.push({ line: i + 1, text: line, context: "html-text" });
  }
  return out;
}

/** String literals from JS-like source. @returns {void} */
function collectStringLiterals(src, starts, kind, out) {
  const re = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  for (const m of src.matchAll(re)) {
    const raw = m[1] ?? m[2] ?? m[3] ?? "";
    const line = lineOf(starts, m.index);
    if (m[3] !== undefined) {
      emitTemplate(raw, line, kind, out);
    } else if (raw.trim() !== "") {
      out.push({ line, text: raw, context: "string" });
    }
  }
}

/** Template-literal content: .mjs templates are HTML output — de-tag them; tsx templates shed code-ish lines. @returns {void} */
function emitTemplate(raw, line, kind, out) {
  const content = kind === "mjs" ? raw.replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]*>/g, "\n") : raw;
  let ln = line;
  for (const rawLine of content.split("\n")) {
    const t = rawLine.trim();
    ln++;
    if (t === "" || !/[A-Za-z]/.test(t)) continue;
    if (kind === "mjs") {
      // generated-output lines that are authorial comments or CSS/code
      // blocks are not user-facing copy
      if (/^[\/*]|^\s*\*|[{};]\s*$|^\.[\w-]+|^\s*<[^>]*>\s*$/.test(t)) continue;
      out.push({ line: ln - 1, text: t, context: "template-text" });
      continue;
    }
    const codeish = /[$]{|className|=>|var\(--|;|\{|\}|<|>|=/.test(t);
    if (!codeish) out.push({ line: ln - 1, text: t, context: "template" });
  }
}

/** Bare JSX text lines: no quotes, no code punctuation, has words. @returns {void} */
function collectBareTextLines(src, starts, out) {
  const lines = src.split("\n");
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim();
    if (line === "" || /["'`]/.test(line)) continue;
    if (/[=;{}<>()]|=>|^\s*(import|export|const|let|var|function|return|class)\b/.test(line)) continue;
    if (!/\w \w/.test(line)) continue;
    if (line.startsWith("*") || line.startsWith("//")) continue;
    out.push({ line: i + 1, text: line, context: "jsx-text" });
  }
}

// ---- COLOR MATH --------------------------------------------------------------

/** WCAG relative luminance of a 6-digit hex (no #). @param {string} hex @returns {number} */
function hexLuminance(hex) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** HSL saturation (0-1) of a 6-digit hex (no #). @param {string} hex @returns {number} */
function hexSaturation(hex) {
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const light = (max + min) / 2;
  return (max - min) / (1 - Math.abs(2 * light - 1));
}

// ---- GUARD STATE -------------------------------------------------------------

/** @typedef {{rule: string, file: string, line: number, snippet: string}} Violation */
/** @typedef {{rule: string, file: string, line: number, reason: string, removedIn: string|null}} SanctionedHit */

/** Mutable collector handed to every rule. */
class Report {
  constructor() {
    /** @type {Violation[]} */
    this.violations = [];
    /** @type {SanctionedHit[]} */
    this.sanctioned = [];
    /** @type {string[]} */
    this.infos = [];
  }

  /**
   * Record a finding; sanctioned sites are absorbed as INFO, the rest are
   * hard violations.
   * @param {string} rule rule id
   * @param {string} file repo-relative file
   * @param {number} line 1-based line
   * @param {string} snippet trimmed source line
   * @returns {void}
   */
  add(rule, file, line, snippet) {
    const hit = matchSanction(rule, file, line);
    if (hit !== null) {
      this.sanctioned.push({ rule, file, line, reason: hit.reason, removedIn: hit.removedIn });
      return;
    }
    this.violations.push({ rule, file, line, snippet: snippet.slice(0, 100) });
  }

  /** @param {string} msg */
  info(msg) {
    this.infos.push(msg);
  }
}

/**
 * Find the baseline sanction covering rule+file(+line ±3).
 * @param {string} rule @param {string} file @param {number} line
 * @returns {{reason: string, removedIn: string|null} | null}
 */
function matchSanction(rule, file, line) {
  for (const s of BASELINE_SANCTIONS) {
    if (s.rule !== rule || s.file !== file) continue;
    if (s.line === undefined || Math.abs(s.line - line) <= 3) {
      return { reason: s.reason, removedIn: s.removedIn };
    }
  }
  return null;
}

// ---- SHARED PARSERS ----------------------------------------------------------

/** Split on a delimiter at paren-depth 0. @param {string} v @param {string} d @returns {string[]} */
function splitTopLevel(v, d) {
  const parts = [];
  let depth = 0;
  let cur = "";
  for (const ch of v) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === d && depth === 0) {
      parts.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur.trim() !== "") parts.push(cur);
  return parts;
}

/** @returns {Array<{name: string, decls: string[]}>} */
function keyframesOf(src) {
  const out = [];
  const re = /@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g;
  for (const m of src.matchAll(re)) {
    const decls = [];
    for (const body of m[2].match(/\{([^{}]*)\}/g) ?? []) {
      for (const d of body.matchAll(/([a-zA-Z-][\w-]*)\s*:/g)) decls.push(d[1]);
    }
    out.push({ name: m[1], decls });
  }
  return out;
}

/** @returns {Array<{prop: string, value: string, index: number}>} */
function transitionDecls(src) {
  const out = [];
  const re = /(?:^|[;{])\s*transition\s*:\s*([^;{}]*?)\s*(?=[;}])/g;
  for (const m of src.matchAll(re)) {
    for (const seg of splitTopLevel(m[1], ",")) {
      const prop = resolveTransitionProp(seg.trim().split(/\s+/)[0] ?? "");
      if (prop !== "") out.push({ prop, value: seg.trim(), index: m.index });
    }
  }
  return out;
}

/**
 * Resolve a transition property token: `none`/globals drop out (""), and
 * the tokens.css var shortcuts resolve to their documented property
 * (--transition-transform is transform-based). Unknown vars stay verbatim.
 * @param {string} raw first token of a transition segment
 * @returns {string} the resolved property ("" = skip)
 */
function resolveTransitionProp(raw) {
  if (/^(none|initial|inherit|unset|revert|revert-layer)$/i.test(raw)) return "";
  const varMatch = raw.match(/^var\(--transition-(transform|standard)\)/);
  if (varMatch !== null) return varMatch[1] === "standard" ? "all" : "transform";
  return raw;
}

const COMPOSITED = new Set(["transform", "opacity", "clip-path"]);
const DATED_ALLOWED = new Set(["stroke-dashoffset", "grid-template-rows", "width", "background-position"]);

// ---- RULES: sg-slop ----------------------------------------------------------

/** sg-slop-01: trailing arrows on buttons. @returns {void} */
function checkArrows(src, starts, file, report) {
  const bodies = [...src.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)];
  const real = bodies.filter((m) => !/←\s*\/\s*→|→\s*\/\s*←/.test(m[1]));
  if (real.length === 0) return;
  const arrowed = real.filter((m) => /(?:→|⟶|->)\s*$/.test(m[1].replace(/<[^>]*>/g, " ").trim()));
  const ratio = arrowed.length / real.length;
  if (ratio > 0.2) {
    report.add("sg-slop-01", file, lineOf(starts, real[0].index), `${arrowed.length}/${real.length} buttons end with an arrow glyph (${Math.round(ratio * 100)}%)`);
  }
}

/** sg-slop-02: inline · / • separators. @returns {void} */
function checkDotSeparators(candidates, file, report) {
  for (const c of candidates) {
    const seps = c.text.match(/ · | • /g) ?? [];
    if (seps.length === 0) continue;
    const structured = /\d/.test(c.text) || c.context === "attr";
    if (seps.length >= 2 || !structured) {
      report.add("sg-slop-02", file, c.line, c.text.slice(0, 80));
    }
  }
}

/** sg-slop-03: decorative eyebrows — only the prop/field form (eyebrow: "X"). @returns {void} */
function checkEyebrows(src, starts, file, report) {
  for (const m of src.matchAll(/\beyebrow\s*[:=]{1,2}\s*["'`]([^"'`]+)["'`]/g)) {
    const content = m[1];
    if (/[\d$%]|\b\d{4}\b/.test(content)) continue; // structured payload: allowed
    if (/__|^sig-|^\s*$/.test(content)) continue; // BEM naming, not copy
    report.add("sg-slop-03", file, lineOf(starts, m.index), content.slice(0, 80));
  }
}

/** sg-slop-04: cream hex surfaces. @returns {void} */
function checkCreamHexes(src, starts, file, report) {
  for (const m of src.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
    const lum = hexLuminance(m[1]);
    const sat = hexSaturation(m[1]);
    if (lum > 0.92 && sat < 0.12) {
      report.add("sg-slop-04", file, lineOf(starts, m.index), `#${m[1]} (L=${lum.toFixed(2)} S=${sat.toFixed(2)})`);
    }
  }
}

/** sg-slop-05: single-word em/i inside h1/h2. @returns {void} */
function checkEmHeadings(src, starts, file, report) {
  const re = /<h[12]\b[^>]*>[^<]*<(em|i)>(\s*)([\w-]+)(\s*)<\/\1>/gi;
  for (const m of src.matchAll(re)) {
    report.add("sg-slop-05", file, lineOf(starts, m.index), m[0].replace(/\s+/g, " ").slice(0, 80));
  }
}

/** sg-slop-06: sparkle/star/wand vocabulary. @returns {void} */
function checkSparkles(src, starts, file, report) {
  const re = /\b(Sparkles|Sparkle|Wand2)\b|(?:class|className|id|name)=["'`][^"'`]*(?:sparkle|magic-wand)[^"'`]*["'`]/g;
  for (const m of src.matchAll(re)) {
    report.add("sg-slop-06", file, lineOf(starts, m.index), m[0].slice(0, 80));
  }
}

/** sg-slop-07: everything-in-a-card (view files only). @returns {void} */
function checkEverythingInCard(src, starts, file, report) {
  if (!file.startsWith("playground/")) return;
  const cards = (src.match(/className=\{?[`"'][^`"']*\b(?:sig-card|sig-surface-card)\b/g) ?? []).length;
  const blocks = (src.match(/<h[1-4]\b|<p[ >]|<ul\b|<button\b|<table\b/g) ?? []).length;
  if (cards >= 3 && cards / (cards + blocks) > 0.7) {
    report.add("sg-slop-07", file, 1, `${cards} card-wrapped blocks vs ${blocks} content blocks (${Math.round((cards / (cards + blocks)) * 100)}%)`);
  }
}

/** sg-slop-08 + sg-slop-16: banned voice words. @returns {void} */
function checkVoiceWords(candidates, file, report) {
  for (const c of candidates) {
    if (/\bquiet\b/i.test(c.text)) report.add("sg-slop-08", file, c.line, c.text.slice(0, 80));
    if (/\breal\b/i.test(c.text)) report.add("sg-slop-16", file, c.line, c.text.slice(0, 80));
  }
}

/** sg-slop-09: decorative 01. prefixes. @returns {void} */
function checkNumberedPrefixes(src, starts, file, report) {
  const re = /["'`]0[1-9]\.(\s|["'`])|frame="0[1-9]"|\["0[1-9]"(?:,\s*"0[1-9]")+\]/g;
  for (const m of src.matchAll(re)) {
    report.add("sg-slop-09", file, lineOf(starts, m.index), m[0].slice(0, 80));
  }
}

/** sg-slop-10: green pulse dots animating non-composited properties. @returns {void} */
function checkGreenPulses(src, file, report) {
  const keys = keyframesOf(src);
  if (keys.length === 0) return;
  for (const m of src.matchAll(/(?:^|[;{])\s*animation\s*:\s*([^;{}]+);/g)) {
    const value = m[1];
    const name = keys.find((k) => new RegExp(`\\b${k.name}\\b`).test(value));
    if (name === undefined) continue;
    const context = src.slice(Math.max(0, m.index - 400), m.index + value.length + 100);
    const green = /var\(--sig-green\)|var\(--sig-mint\)|#A6E3A1|#a6e3a1|beacon|pulse|ping/i.test(context);
    if (!green) continue;
    const bad = name.decls.filter((d) => d !== "animation-timing-function" && !COMPOSITED.has(d));
    if (bad.length > 0) {
      report.add("sg-slop-10", file, 1, `@keyframes ${name.name} animates ${bad.join(", ")} on a green pulse`);
    }
  }
}

/** sg-slop-11: decorative blur orbs. @returns {void} */
function checkBlurOrbs(src, starts, file, report) {
  for (const m of src.matchAll(/(?<!-)filter\s*:\s*blur\((\d+(?:\.\d+)?)px/g)) {
    if (Number.parseFloat(m[1]) > 24) {
      report.add("sg-slop-11", file, lineOf(starts, m.index), m[0].slice(0, 80));
    }
  }
}

/** sg-slop-12: Instrument Serif. @returns {void} */
function checkInstrumentSerif(src, starts, file, report) {
  for (const m of src.matchAll(/Instrument Serif/g)) {
    report.add("sg-slop-12", file, lineOf(starts, m.index), m[0]);
  }
}

/** sg-slop-13: border-left accent stripes. @returns {void} */
function checkBorderStripes(src, starts, file, report) {
  for (const m of src.matchAll(/border-left(?:-color|-width)?\s*:\s*([^;{}]+)[;}]/g)) {
    const value = m[1];
    const px = value.match(/(\d+(?:\.\d+)?)px/);
    const wide = px !== null && Number.parseFloat(px[1]) > 1;
    const accent = /var\(--(sig|color|status)[-\w]*\)/.test(value);
    if (wide || accent) {
      report.add("sg-slop-13", file, lineOf(starts, m.index), m[0].replace(/\s+/g, " ").slice(0, 90));
    }
  }
}

/** sg-slop-14: 3-column centered marketing grids. @returns {void} */
function checkMarketingGrids(src, starts, file, report) {
  const re = /([^{}]+)\{([^{}]*grid-template-columns\s*:\s*repeat\(3\s*,[^}]*)\}/g;
  for (const m of src.matchAll(re)) {
    if (/text-align\s*:\s*center/.test(m[2])) {
      report.add("sg-slop-14", file, lineOf(starts, m.index), `${m[1].trim().slice(-60)} — repeat(3) + centered`);
    }
  }
}

/** sg-slop-15: badge immediately preceding h1. @returns {void} */
function checkBadgeBeforeH1(src, starts, file, report) {
  const lines = src.split("\n");
  for (const [i, raw] of lines.entries()) {
    if (!/<h1\b/.test(raw)) continue;
    const prev = lines.slice(Math.max(0, i - 2), i).join(" ");
    if (/badge|SigBadge|pill/i.test(prev)) {
      report.add("sg-slop-15", file, i + 1, raw.trim().slice(0, 80));
    }
  }
}

/** sg-slop-17: made-up stats without the verification marker. @returns {void} */
function checkMadeUpStats(src, candidates, starts, file, report) {
  const marked = (line) => {
    const lines = src.split("\n");
    return lines.slice(Math.max(0, line - 3), line + 2).join("\n").includes("sig-verified-stat");
  };
  for (const c of candidates) {
    const wordy = (c.text.match(/[A-Za-z]{2,}/g) ?? []).length >= 3;
    if (!wordy) continue;
    const hit = c.text.match(/\b\d+x\b|\b\d+(?:\.\d+)?%/);
    if (hit === null || /color-mix|calc\(|var\(|viewBox|srgb/.test(c.text)) continue;
    if (!marked(c.line)) report.add("sg-slop-17", file, c.line, c.text.slice(0, 80));
  }
}

/** sg-slop-18: runs of two-word sentences. @returns {void} */
function checkTwoWordSentences(candidates, file, report) {
  for (const c of candidates) {
    if (c.text.length <= 40 || c.context === "template-text" || c.context === "attr") continue;
    const sentences = c.text.split(/[.!?]\s+|\n/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length > 0 && s !== "");
    let run = 0;
    for (const s of sentences) {
      run = s.split(/\s+/).length <= 2 ? run + 1 : 0;
      if (run >= 2) {
        report.add("sg-slop-18", file, c.line, c.text.slice(0, 80));
        break;
      }
    }
  }
}

/** sg-slop-19: IntersectionObserver fades targeting sections. @returns {void} */
function checkScrollReveals(src, starts, file, report) {
  if (!/new\s+IntersectionObserver/.test(src)) return;
  if (!/opacity\s*:\s*0(?![.\d])|opacity:\s*"0"|opacity:\s*0\s*[,}]/.test(src)) return;
  if (!/<section\b|["'`][^"'`]*\bsection\b[^"'`]*["'`]/i.test(src)) return;
  report.add("sg-slop-19", file, lineOf(starts, src.search(/new\s+IntersectionObserver/)), "IntersectionObserver + opacity-0 initial state on section elements");
}

// ---- RULES: sg-motion --------------------------------------------------------

/**
 * sg-motion-all + sg-motion-props over one stylesheet-ish source.
 * @returns {void}
 */
function checkMotionProps(src, starts, file, report) {
  for (const d of transitionDecls(src)) {
    const line = lineOf(starts, d.index);
    if (d.prop === "all" || /var\(--transition-standard\)/.test(d.value)) {
      if (!(file === "css/tokens.css" && (line === 100 || line === 101))) {
        report.add("sg-motion-all", file, line, `transition: ${d.value.slice(0, 70)}`);
      }
      continue;
    }
    if (COMPOSITED.has(d.prop) || d.prop.startsWith("--")) continue;
    report.add("sg-motion-props", file, line, `transition: ${d.value.slice(0, 70)}`);
  }
  for (const kf of keyframesOf(src)) {
    const bad = kf.decls.filter((d) => d !== "animation-timing-function" && !COMPOSITED.has(d) && !d.startsWith("--"));
    if (bad.length === 0) continue;
    const idx = src.indexOf(`@keyframes ${kf.name}`);
    report.add("sg-motion-props", file, lineOf(starts, idx), `@keyframes ${kf.name} animates ${bad.join(", ")}`);
  }
}

/** sg-motion-mercy: reduced-motion story per motion-bearing stylesheet. @returns {void} */
function checkMotionMercy(src, file, report, tokensMercy) {
  const hasMotion = /transition\s*:|@keyframes|animation\s*:/.test(src);
  if (!hasMotion) return;
  const inFile = /prefers-reduced-motion/.test(src);
  if (!inFile && !tokensMercy) {
    report.add("sg-motion-mercy", file, 1, "animates but declares no reduced-motion story (and tokens.css central mercy missing)");
  } else if (!inFile) {
    report.info(`sg-motion-mercy ${file}: no in-file reduced-motion block — covered by the css/tokens.css central mercy (--dur-* → 1ms + [data-sig-motion="reduced"])`);
  }
}

// ---- ORCHESTRATION -----------------------------------------------------------

/**
 * Run every rule over one manifest entry.
 * @returns {void}
 */
function auditFile(entry, report, tokensMercy) {
  const src = stripComments(readFileSync(entry.abs, "utf8"), entry.kind);
  const starts = lineIndex(src);
  const candidates = proseCandidates(src, entry.kind);

  checkMotionProps(src, starts, entry.rel, report);
  if (entry.kind === "css") checkMotionMercy(src, entry.rel, report, tokensMercy);
  if (entry.kind === "css" || entry.kind === "html" || entry.kind === "mjs") {
    checkCreamHexes(src, starts, entry.rel, report);
    checkBorderStripes(src, starts, entry.rel, report);
    checkMarketingGrids(src, starts, entry.rel, report);
    checkGreenPulses(src, entry.rel, report);
  }
  if (entry.kind === "css") {
    checkBlurOrbs(src, starts, entry.rel, report);
  }
  if (entry.kind === "tsx" || entry.kind === "html" || entry.kind === "mjs") {
    checkArrows(src, starts, entry.rel, report);
    checkEmHeadings(src, starts, entry.rel, report);
    checkSparkles(src, starts, entry.rel, report);
    checkEyebrows(src, starts, entry.rel, report);
    checkNumberedPrefixes(src, starts, entry.rel, report);
    checkBadgeBeforeH1(src, starts, entry.rel, report);
    checkDotSeparators(candidates, entry.rel, report);
    checkVoiceWords(candidates, entry.rel, report);
    checkMadeUpStats(src, candidates, starts, entry.rel, report);
    checkTwoWordSentences(candidates, entry.rel, report);
  }
  if (entry.kind === "tsx" || entry.kind === "ts") {
    checkEverythingInCard(src, starts, entry.rel, report);
    checkScrollReveals(src, starts, entry.rel, report);
  }
  if (entry.kind === "css" || entry.kind === "html" || entry.kind === "tsx" || entry.kind === "ts") {
    checkInstrumentSerif(src, starts, entry.rel, report);
  }
}

/**
 * THE GUARD. Runs all 19 anti-slop rules + the 3 motion-treaty checks over
 * the fixed manifest.
 * @param {string} [rootDir] repo root (defaults to this script's repo)
 * @returns {{
 *   violations: Violation[],
 *   sanctioned: SanctionedHit[],
 *   infos: string[],
 *   staleSanctions: string[],
 *   scanned: number,
 * }}
 */
export function runStyleGuard(rootDir = REPO_ROOT) {
  const report = new Report();
  const manifest = collectManifest(rootDir);
  const tokensSrc = stripComments(readFileSync(resolve(rootDir, "css", "tokens.css"), "utf8"), "css");
  const tokensMercy = /prefers-reduced-motion/.test(tokensSrc);
  for (const entry of manifest) auditFile(entry, report, tokensMercy);

  const stale = BASELINE_SANCTIONS
    .filter((s) => !report.sanctioned.some((h) => h.rule === s.rule && h.file === s.file && (s.line === undefined || Math.abs(s.line - h.line) <= 3)))
    .map((s) => s.removedIn === null
      ? `(inactive) ${s.rule} ${s.file}${s.line !== undefined ? `:${s.line}` : ""} — matches nothing today; kept for the ledger (${s.reason})`
      : `(stale) ${s.rule} ${s.file}${s.line !== undefined ? `:${s.line}` : ""} matches nothing — prune the entry (${s.reason})`);

  return {
    violations: report.violations,
    sanctioned: report.sanctioned,
    infos: report.infos,
    staleSanctions: stale,
    scanned: manifest.length,
  };
}

// ---- CLI ---------------------------------------------------------------------

/**
 * Print the grouped human report.
 * @param {ReturnType<typeof runStyleGuard>} result
 * @returns {void}
 */
function printReport(result) {
  console.log(`style-guard: ${result.scanned} files scanned`);
  const byRule = new Map();
  for (const v of result.violations) {
    if (!byRule.has(v.rule)) byRule.set(v.rule, []);
    byRule.get(v.rule).push(v);
  }
  for (const [rule, list] of byRule) {
    console.error(`\n${rule} — ${RULES[rule] ?? "unknown rule"}`);
    for (const v of list) console.error(`  ${v.file}:${v.line}  ${v.snippet}`);
  }
  for (const s of result.sanctioned) {
    console.log(`INFO ${s.rule} ${s.file}:${s.line} — ${s.removedIn ?? "doctrine exception"}: ${s.reason}`);
  }
  for (const msg of result.infos) console.log(`INFO ${msg}`);
  for (const msg of result.staleSanctions) console.log(`INFO ${msg}`);
  console.log(`\nviolations: ${result.violations.length}, sanctioned hits: ${result.sanctioned.length}, stale sanctions: ${result.staleSanctions.length}`);
}

/** CLI entry. @returns {void} */
function main() {
  const result = runStyleGuard();
  printReport(result);
  if (result.violations.length > 0) {
    console.error("FAIL — style guard found unsanctioned violations");
    process.exit(1);
  }
  console.log("PASS — style guard: zero unsanctioned violations");
  process.exit(0);
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
