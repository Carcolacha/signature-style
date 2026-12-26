/**
 * server.ts — @carcolacha/signature-mcp, THE VISUAL CORTEX AS A PRODUCT (3.5.0).
 *
 * This is the standalone promotion of the proven tools/mcp-viz inspector
 * (v1.7.0 server, hardened across v2.2.0 → v3.4.0). The repo-local
 * tools/mcp-viz/ is retired; its logic lives on here, verbatim where it
 * was proven (the bounding-rect mapper, the settled-page helper, the
 * graceful unreachable-URL error with the `npm run playground` hint),
 * plus THREE new tools:
 *
 *   inspect_layout          → structured JSON of every element matching
 *                             the app's known selectors: tag, classes,
 *                             bounding rect, text, visibility — plus a
 *                             per-class coverage summary. (PORTED
 *                             VERBATIM from tools/mcp-viz/server.ts.)
 *
 *   audit_contrast          → NEW. Runtime WCAG 2.x contrast audit: for
 *                             every text-bearing element in the sweep,
 *                             resolve the EFFECTIVE background (walk
 *                             ancestors for the first non-transparent
 *                             background-color; if none, body/html;
 *                             last resort the documented #1E1E2E
 *                             assumption) and the EFFECTIVE text color
 *                             (computed color IS the inherited value),
 *                             then report {selector, fg, bg, ratio,
 *                             pass} per element plus a worst-first
 *                             failure summary against minRatio (3.0:1,
 *                             the doctrine graphical-objects floor).
 *
 *   audit_e1_shadows        → NEW. The e1 treaty OPERATIONALIZED AT
 *                             RUNTIME: sweep every element; any computed
 *                             box-shadow ≠ "none" is reported with its
 *                             selector chain and an `allowed` verdict —
 *                             allowed = the element (or an ancestor)
 *                             matches the sanctioned surface/card
 *                             hooks (.sig-surface-card, .sig-card, the
 *                             [data-elevation] ladder per the (e1)/(elev)
 *                             amendments). Returns the violations list
 *                             (shadows OUTSIDE sanction) + the
 *                             sanctioned count.
 *
 *   audit_motion            → NEW (4.2.0). The MOTION treaty at runtime:
 *                             sweep every element (light DOM + shadow
 *                             roots), collect getAnimations() incl.
 *                             pseudo-elements, hover/focus each
 *                             interactive element to wake :hover/:focus
 *                             transitions, re-collect, then classify
 *                             every animation/transition target against
 *                             the allowlist (transform / opacity /
 *                             clip-path / the enumerated ink quartet /
 *                             display under allow-discrete / registered
 *                             --sig-* custom properties — Chunk 2).
 *                             Violations outside the sanctioned hooks +
 *                             the dated motion baselines are reported as
 *                             {selectorChain, property, source}.
 *
 *   capture_viewport_matrix → NEW. For each viewport in the matrix
 *                             (default 375×812 / 768×1024 / 1440×900 /
 *                             1920×1080): set size, load + settle,
 *                             screenshot to disk (PNG). Returns the flat
 *                             matrix of {viewport, path, bytes}.
 *
 * One headless Chromium is launched lazily and shared for the server's
 * lifetime; it is closed on process shutdown signals.
 *
 * Prerequisite: the playground dev server must be running (`npm run
 * playground` from the repo root, default http://localhost:5173). Every
 * tool returns a graceful error pointing at that command if the URL is
 * unreachable.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { chromium, type Browser, type Page } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/** Fallback dir when the requested path is not writable (e.g. EACCES). */
const FALLBACK_SCREENSHOT_DIR = join(tmpdir(), "visual-cortex");

/** Dashboard URL the tools navigate to when `url` is omitted. */
const DEFAULT_URL = "http://localhost:5173";

/** Default output dir for the viewport matrix (flat — one PNG per viewport). */
const DEFAULT_MATRIX_DIR = join(tmpdir(), "opencode", "viewport-matrix");

/** Last-resort background for audit_contrast, documented: the Mocha base (#1E1E2E). */
const ASSUMED_BG = "rgb(30, 30, 46)";

/**
 * Default selector sweep — everything the app's CSS contract knows about:
 * testid hooks, timeline anatomy, progress bars, the official surface
 * primitives + the hub-local metric/button classes, the data-module
 * contract, the bento + master-index + graphs contracts, and the six
 * zero-react custom elements (the sweep is PORTED VERBATIM from the
 * proven 3.4.0 inspector).
 */
const DEFAULT_SELECTORS: readonly string[] = [
  "[data-testid]",
  ".sig-timeline__node",
  ".sig-timeline__item",
  ".sig-timeline__header",
  ".sig-progress",
  ".sig-progress__fill",
  ".sig-surface-card",
  ".sig-shell",
  ".sig-btn",
  ".sig-stat-card",
  ".hub__metric",
  ".hub__btn",
  ".sig-data-table",
  ".sig-tabs__tab",
  ".sig-callout",
  ".sig-carousel__dot",
  ".sig-chronicle__item",
  ".sig-graph__node",
  ".sig-bars__bar",
  ".sig-tmanager__count",
  // THE MOTION LAB (3.7.0): the Copy Card frames + the kinetic sheen
  // surfaces (the s2c navigation probe reads them).
  ".pattern-frame",
  ".sig-kinetic-surface",
  ".sig-motion-reveal",
  // THE ZERO-REACT SURFACE: the six sig-* custom elements (the studio's
  // Set 07 mounts them; the cortex must see the shadow hosts).
  "sig-surface-card",
  "sig-badge",
  "sig-progress-bar",
  "sig-stat-ring",
  "sig-callout",
  "sig-carousel",
];

/** The e1-treaty sanctioned surface/card hooks (element OR ancestor). */
const SANCTIONED_SURFACES = ".sig-surface-card, .sig-card, [data-elevation]";

/** Default viewport matrix for capture_viewport_matrix. */
const DEFAULT_VIEWPORTS: ReadonlyArray<readonly [number, number]> = [
  [375, 812],
  [768, 1024],
  [1440, 900],
  [1920, 1080],
];

/** Settle time after networkidle, letting entry animations finish. */
const SETTLE_MS = 600;

/** One matched element, as reported to the AI session. */
interface LayoutHit {
  selector: string;
  tag: string;
  classes: string[];
  rect: { x: number; y: number; width: number; height: number };
  text: string;
  visible: boolean;
}

/** Per-class visibility accounting across all matched elements. */
interface ClassCoverage {
  [className: string]: { total: number; visible: number; notVisible: number };
}

/** One element verdict from audit_contrast. */
interface ContrastRow {
  selector: string;
  tag: string;
  fg: string;
  bg: string;
  ratio: number;
  pass: boolean;
}

/** One shadow finding from audit_e1_shadows. */
interface ShadowRow {
  selectorChain: string;
  shadow: string;
  allowed: boolean;
}

/** One motion finding from audit_motion. */
interface MotionRow {
  selectorChain: string;
  property: string;
  source: string;
}

/**
 * The e1-treaty sanctioned hooks PLUS the dated motion-treaty baselines
 * (4.2.0). Chunk 2 NARROWED the list: the surface-card hover is
 * transform-only now (its shadow swap is an instant paint change, never
 * a transition) and the progress fill reveals through composited
 * clip-path — both compliant, neither needs a sanction anymore. Still
 * sanctioned: the paint-only skeleton shimmer, the compliant beacon
 * ping, the owner-approved grid-rows drawers and the emulator's width
 * glide. (The runtime allowlist itself — transform / opacity /
 * clip-path / the ink quartet via --transition-standard / display under
 * allow-discrete / registered --sig-* custom properties — lives inside
 * sweepMotion, which is serialized into the page.)
 */
const MOTION_BASELINE_SELECTORS = [
  SANCTIONED_SURFACES,
  ".sig-skeleton",
  ".sig-beacon",
  ".sig-accordion__body",
  ".sig-lab-morph",
  ".sig-ring__detail",
  // THE 3.7.0 PATHLENGTH DRAW (Chunk 2 keeps it sanctioned): the
  // sparkline/area line sweeps draw via stroke-dashoffset — paint-scoped
  // SVG ink, owner-approved, ledger-sanctioned at css/viz.css:406.
  ".sig-spark__line",
  ".sig-area__line",
  ".tpl-studio__stage",
].join(", ");

/** Elements the synthetic state-trigger pass hovers/focuses. */
const MOTION_INTERACTIVE_SELECTOR = "button, a, [role='button'], input, .sig-surface-card--interactive";

/** Shared browser instance — launched on first use, closed on shutdown. */
let browser: Browser | null = null;

/**
 * Get or lazily launch the shared headless Chromium.
 *
 * Returns:
 *   The live Playwright Browser instance for this server process.
 */
async function getBrowser(): Promise<Browser> {
  if (browser === null || !browser.isConnected()) {
    browser = await chromium.launch({ headless: true });
  }
  return browser;
}

/**
 * Open a fresh page on `url`, waiting for network idle plus a settle
 * period so entry animations complete before measurement.
 *
 * Args:
 *   url: Absolute URL to navigate to.
 *
 * Returns:
 *   The loaded, settled page. Caller owns closing it.
 */
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function assertSafeTargetUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Blocked protocol "${parsed.protocol}" — only http: and https: are allowed.`);
  }
  if (process.env.SIGNATURE_MCP_ALLOW_REMOTE !== "1" && !LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Blocked non-loopback host "${parsed.hostname}" — set SIGNATURE_MCP_ALLOW_REMOTE=1 to allow remote targets.`);
  }
  return parsed.toString();
}

function isWithinDir(targetPath: string, baseDir: string): boolean {
  const norm = (p: string) => (process.platform === "win32" ? p.toLowerCase() : p);
  const t = norm(resolve(targetPath));
  const b = norm(resolve(baseDir));
  const sep = process.platform === "win32" ? "\\" : "/";
  return t === b || t.startsWith(b.endsWith(sep) ? b : b + sep);
}

function assertSafeOutputDir(rawDir: string): string {
  const resolved = resolve(rawDir);
  if (!isWithinDir(resolved, tmpdir()) && !isWithinDir(resolved, process.cwd())) {
    throw new Error(`Blocked output path "${rawDir}" — must stay inside OS temp dir or current working directory.`);
  }
  return resolved;
}

async function openSettledPage(url: string): Promise<Page> {
  const safeUrl = assertSafeTargetUrl(url);
  const context = await (await getBrowser()).newContext();
  const page = await context.newPage();
  await page.goto(safeUrl, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(SETTLE_MS);
  return page;
}

/**
 * Uniform graceful failure for an unreachable `url` — the tool degrades
 * into a helpful message instead of an SDK stack trace.
 *
 * Args:
 *   target: The URL that could not be reached.
 *   reason: The underlying error message.
 *
 * Returns:
 *   An MCP isError response pointing at `npm run playground`.
 */
function unreachable(target: string, reason: string) {
  return {
    isError: true,
    content: [{
      type: "text" as const,
      text:
        `Cannot reach ${target} (${reason}).\n` +
        "The Visual Cortex needs the playground running: start it with " +
        "`npm run playground` from the signature-style repo root, then retry.",
    }],
  };
}

/**
 * In-page mapper: every element matching ANY of the selectors becomes one
 * layout hit with selector identity, tag, classes, rect, text, visibility.
 *
 * Args:
 *   selectors: CSS selectors to sweep with.
 *
 * Returns:
 *   Flat array of LayoutHit records, one per (element, selector) match.
 */
function mapLayout(selectors: readonly string[]): LayoutHit[] {
  const hits: LayoutHit[] = [];
  for (const selector of selectors) {
    for (const el of document.querySelectorAll(selector)) {
      const rect = el.getBoundingClientRect();
      hits.push({
        selector,
        tag: el.tagName.toLowerCase(),
        classes: Array.from(el.classList),
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        text: (el.textContent ?? "").trim().slice(0, 40),
        visible: rect.width > 0 && rect.height > 0,
      });
    }
  }
  return hits;
}

/**
 * Summarize per-unique-class visibility across all hits.
 *
 * Args:
 *   hits: The mapped layout hits.
 *
 * Returns:
 *   ClassCoverage: per class name, total/visible/notVisible counts.
 */
function coverage(hits: readonly LayoutHit[]): ClassCoverage {
  const summary: ClassCoverage = {};
  for (const hit of hits) {
    for (const cls of hit.classes) {
      const entry = (summary[cls] ??= { total: 0, visible: 0, notVisible: 0 });
      entry.total += 1;
      if (hit.visible) {
        entry.visible += 1;
      } else {
        entry.notVisible += 1;
      }
    }
  }
  return summary;
}

/**
 * Write the PNG to `outPath`, creating parent dirs. If `outPath` is not
 * writable (EACCES/EPERM/ENOENT on a locked dir), retry under
 * /tmp/visual-cortex/ so the tool degrades instead of dying.
 *
 * Args:
 *   buffer:  PNG bytes to persist.
 *   outPath: Requested absolute file path.
 *
 * Returns:
 *   The path actually written, plus a note when a fallback was used.
 */
async function persistPng(
  buffer: Buffer,
  outPath: string,
): Promise<{ writtenPath: string; note?: string }> {
  try {
    await mkdir(dirname(outPath), { recursive: true });
    await writeFile(outPath, buffer);
    return { writtenPath: outPath };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    const safeName = basename(outPath).replace(/[^a-zA-Z0-9._-]/g, "-");
    const fallbackName = safeName === "" || safeName === "." || safeName === ".." ? "dashboard-mcp.png" : safeName;
    const fallbackPath = join(FALLBACK_SCREENSHOT_DIR, fallbackName);
    await mkdir(dirname(fallbackPath), { recursive: true });
    await writeFile(fallbackPath, buffer);
    return {
      writtenPath: fallbackPath,
      note: `requested path ${outPath} unwritable (${reason}); wrote fallback instead`,
    };
  }
}

/**
 * URL → filesystem slug for matrix screenshot filenames.
 *
 * Args:
 *   url: The absolute URL being captured.
 *
 * Returns:
 *   A lowercase [a-z0-9-] slug, e.g. "localhost-5173" or
 *   "localhost-5173-studio".
 */
function urlSlug(url: string): string {
  const slug = url
    .replace(/^https?:\/\//, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug === "" ? "page" : slug;
}

const targetUrlSchema = z
  .string()
  .url()
  .max(2048)
  .refine((u) => /^https?:\/\//i.test(u), "URL must use http: or https:")
  .optional()
  .describe("App URL (default http://localhost:5173)");

/** The shared McpServer instance advertising the visual cortex tools. */
const server = new McpServer({ name: "visual-cortex", version: "3.5.0" });

server.registerTool(
  "inspect_layout",
  {
    title: "Inspect App Layout",
    description:
      "Measure the rendered Signature Style app: every element matching the given selectors with tag, classes, bounding rect, text and visibility, plus per-class coverage. Requires the playground dev server (`npm run playground`).",
    inputSchema: {
      url: targetUrlSchema,
      selectors: z.array(z.string().min(1).max(512)).max(100).optional().describe(
        "CSS selectors to sweep (default: app anatomy)",
      ),
    },
  },
  async ({ url, selectors }) => {
    const target = url ?? DEFAULT_URL;
    const sweep = selectors ?? DEFAULT_SELECTORS;
    let page: Page;
    try {
      page = await openSettledPage(target);
    } catch (err) {
      return unreachable(target, err instanceof Error ? err.message : String(err));
    }
    try {
      const hits = await page.evaluate(mapLayout, sweep);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({ url: target, hitCount: hits.length, hits, coverage: coverage(hits) }),
        }],
      };
    } finally {
      await page.context().close();
    }
  },
);

server.registerTool(
  "audit_contrast",
  {
    title: "Audit Text Contrast (Runtime WCAG)",
    description:
      "Runtime WCAG 2.x contrast audit of the rendered Signature Style app: for every text-bearing element in the sweep, resolves the effective background (first non-transparent ancestor background-color; else body/html; else the documented #1E1E2E assumption) and the effective text color, computes the ratio, and reports per-element {selector, fg, bg, ratio, pass} plus a worst-first failure summary. Floor defaults to 3.0:1 (the doctrine graphical-objects floor). Requires the playground dev server (`npm run playground`).",
    inputSchema: {
      url: targetUrlSchema,
      selectors: z.array(z.string().min(1).max(512)).max(100).optional().describe(
        "CSS selectors to sweep (default: app anatomy)",
      ),
      minRatio: z.number().min(1).max(21).optional().describe(
        "WCAG ratio floor (default 3.0)",
      ),
    },
  },
  async ({ url, selectors, minRatio }) => {
    const target = url ?? DEFAULT_URL;
    const sweep = selectors ?? DEFAULT_SELECTORS;
    const floor = minRatio ?? 3.0;
    let page: Page;
    try {
      page = await openSettledPage(target);
    } catch (err) {
      return unreachable(target, err instanceof Error ? err.message : String(err));
    }
    try {
      const rows = await page.evaluate(
        (cfg) => {
          const { sweepSelectors, ratioFloor, assumedBg } = cfg;
          /** Parse "rgb(r, g, b)" / "rgba(r, g, b, a)" or "#RRGGBB" into channels. */
          function parseRgb(color: string): { r: number; g: number; b: number; a: number } | null {
            const hex = color.match(/^#([0-9a-f]{6})$/i);
            if (hex !== null) {
              const v = Number.parseInt(hex[1], 16);
              return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255, a: 1 };
            }
            const m = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/i);
            if (m === null) return null;
            return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
          }
          /** WCAG 2.x relative luminance of 0-255 sRGB channels. */
          function relLuminance(r: number, g: number, b: number): number {
            const lin = (c: number): number => {
              const v = c / 255;
              return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
          }
          /** WCAG contrast ratio, order-independent. */
          function ratioOf(fg: string, bg: string): number {
            const f = parseRgb(fg);
            const b = parseRgb(bg);
            if (f === null || b === null) return -1;
            const l1 = relLuminance(f.r, f.g, f.b) + 0.05;
            const l2 = relLuminance(b.r, b.g, b.b) + 0.05;
            return (Math.max(l1, l2)) / (Math.min(l1, l2));
          }
          /** Alpha-blend fg over bg (per-channel, 0-255). */
          function blend(fg: string, bg: string): string {
            const f = parseRgb(fg);
            const b = parseRgb(bg);
            if (f === null || b === null || f.a >= 1) return fg;
            const out = (x: number, y: number): number => Math.round(x * f.a + y * (1 - f.a));
            return `rgb(${out(f.r, b.r)}, ${out(f.g, b.g)}, ${out(f.b, b.b)})`;
          }
          /** Effective background: composite translucent ancestors bottom-up over an opaque base. */
          function effectiveBg(el: Element): string {
            const layers: string[] = [];
            let base: string | null = null;
            let node: Element | null = el;
            while (node !== null) {
              const bg = getComputedStyle(node).backgroundColor;
              const parsed = parseRgb(bg);
              if (parsed !== null && parsed.a > 0) {
                if (parsed.a >= 1) {
                  base = bg;
                  break;
                }
                layers.push(bg);
              }
              node = node.parentElement;
            }
            let acc = base ?? assumedBg;
            for (let i = layers.length - 1; i >= 0; i--) {
              acc = blend(layers[i], acc);
            }
            return acc;
          }
          const rows: Array<{ selector: string; tag: string; fg: string; bg: string; ratio: number; pass: boolean }> = [];
          for (const selector of sweepSelectors) {
            for (const el of document.querySelectorAll(selector)) {
              const text = (el.textContent ?? "").trim();
              if (text === "") continue; // text nodes only
              const rect = el.getBoundingClientRect();
              if (!(rect.width > 0 && rect.height > 0)) continue; // visible only
              const rawFg = getComputedStyle(el).color;
              const bg = effectiveBg(el);
              const fg = blend(rawFg, bg);
              const ratio = ratioOf(fg, bg);
              rows.push({ selector, tag: el.tagName.toLowerCase(), fg, bg, ratio: Math.round(ratio * 1000) / 1000, pass: ratio >= ratioFloor });
            }
          }
          return rows;
        },
        { sweepSelectors: sweep, ratioFloor: floor, assumedBg: ASSUMED_BG },
      );
      const passCount = rows.filter((r) => r.pass).length;
      const failures = rows.filter((r) => !r.pass).sort((a, b) => a.ratio - b.ratio);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            url: target,
            minRatio: floor,
            elements: rows,
            summary: { passCount, failCount: failures.length, failures },
          }),
        }],
      };
    } finally {
      await page.context().close();
    }
  },
);

server.registerTool(
  "audit_e1_shadows",
  {
    title: "Audit E1 Shadow Treaty (Runtime)",
    description:
      "Operationalizes the e1 treaty at runtime: sweeps EVERY element of the rendered Signature Style app and reports each computed box-shadow with an `allowed` verdict — allowed = the element (or an ancestor) matches the sanctioned surface/card hooks (.sig-surface-card / .sig-card / the [data-elevation] ladder). Returns the violations list (shadows OUTSIDE sanction) plus the sanctioned count. Requires the playground dev server (`npm run playground`).",
    inputSchema: {
      url: targetUrlSchema,
    },
  },
  async ({ url }) => {
    const target = url ?? DEFAULT_URL;
    let page: Page;
    try {
      page = await openSettledPage(target);
    } catch (err) {
      return unreachable(target, err instanceof Error ? err.message : String(err));
    }
    try {
      const report = await page.evaluate(
        (sanctionedSelector) => {
          /** Human-readable chain for a found element (trimmed to depth 4). */
          function chainOf(el: Element): string {
            const parts: string[] = [];
            let node: Element | null = el;
            while (node !== null && parts.length < 4) {
              let part = node.tagName.toLowerCase();
              if (node.id !== "") part += `#${node.id}`;
              for (const cls of Array.from(node.classList)) part += `.${cls}`;
              parts.unshift(part);
              node = node.parentElement;
            }
            return parts.join(" < ");
          }
          const shadows: Array<{ selectorChain: string; shadow: string; allowed: boolean }> = [];
          for (const el of document.querySelectorAll("*")) {
            const shadow = getComputedStyle(el).boxShadow;
            if (shadow === "" || shadow === "none") continue;
            shadows.push({
              selectorChain: chainOf(el),
              shadow,
              allowed: el.closest(sanctionedSelector) !== null,
            });
          }
          return {
            swept: document.querySelectorAll("*").length,
            sanctionedCount: shadows.filter((s) => s.allowed).length,
            violations: shadows.filter((s) => !s.allowed),
            shadows,
          };
        },
        SANCTIONED_SURFACES,
      );
      return {
        content: [{
          type: "text",
          text: JSON.stringify({ url: target, ...report }),
        }],
      };
    } finally {
      await page.context().close();
    }
  },
);

/**
 * The audit_motion evaluate payload: ONE full motion sweep of the rendered
 * page (light DOM + every shadow root). Collects getAnimations() (pseudo
 * elements included via the effect's pseudoElement), then reads every
 * element's computed transition-property/animation-name (idle transitions
 * with a 0s duration are inert and skipped), classifying each target
 * against the composited allowlist. Returns { swept, animationsChecked,
 * violations }.
 */
function sweepMotion(cfg: { allowed: string[] }): {
  swept: number;
  animationsChecked: number;
  violations: MotionRow[];
} {
  // NOTE: this function is SERIALIZED into the page — everything it uses
  // must be defined inside it (module constants are not captured).
  const COMPOSITED = new Set(["transform", "opacity", "clip-path"]);
  // 4.2.0 Chunk 2 — the ENUMERATED INK QUARTET: paint-only color motion
  // through --transition-standard (layout never rides it). display /
  // overlay are legal under the enter/exit primitive's allow-discrete.
  const INK = new Set(["color", "border-color", "background-color", "outline-color"]);
  const DISCRETE_ALLOWED = new Set(["display", "overlay"]);
  const CUSTOM_PROP_PREFIX = "--sig-";
  /** Comma-split a computed list, dropping the none/noop entries. */
  function listOf(value: string): string[] {
    return value.split(",").map((s) => s.trim()).filter((s) => s !== "" && s !== "none" && s !== "initial" && s !== "normal");
  }
  /** camelCase → kebab-case (strokeDashoffset → stroke-dashoffset); custom props pass through. */
  function kebab(name: string): string {
    return name.startsWith("--") ? name : name.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  }
  /** Human-readable ancestor chain, trimmed to depth 4. */
  function chainOf(el: Element): string {
    const parts: string[] = [];
    let node: Element | null = el;
    while (node !== null && parts.length < 4) {
      let part = node.tagName.toLowerCase();
      if (node.id !== "") part += `#${node.id}`;
      for (const cls of Array.from(node.classList)) part += `.${cls}`;
      parts.unshift(part);
      node = node.parentElement;
    }
    return parts.join(" < ");
  }
  /** Light DOM + every shadow root, depth-first. */
  function deepAll(root: Document | ShadowRoot): Element[] {
    const out: Element[] = [];
    for (const el of Array.from(root.querySelectorAll("*"))) {
      out.push(el);
      if (el.shadowRoot !== null) out.push(...deepAll(el.shadowRoot));
    }
    return out;
  }
  /** Every shadow root attached anywhere under `root`. */
  function shadowRoots(root: Document | ShadowRoot): ShadowRoot[] {
    const out: ShadowRoot[] = [];
    for (const el of Array.from(root.querySelectorAll("*"))) {
      if (el.shadowRoot !== null) {
        out.push(el.shadowRoot);
        out.push(...shadowRoots(el.shadowRoot));
      }
    }
    return out;
  }
  /** @keyframes name → animated property list, from the CSSOM (same-origin sheets only). */
  function keyframeProps(): Map<string, string[]> {
    const map = new Map<string, string[]>();
    function walk(rules: CSSRuleList): void {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSKeyframesRule) {
          const props = new Set<string>();
          for (const frame of Array.from(rule.cssRules)) {
            if (frame instanceof CSSKeyframeRule) {
              for (const prop of Array.from(frame.style)) {
                if (prop !== "animation-timing-function") props.add(prop);
              }
            }
          }
          map.set(rule.name, Array.from(props));
        } else if (rule instanceof CSSMediaRule || rule instanceof CSSSupportsRule || rule instanceof CSSLayerBlockRule) {
          walk(rule.cssRules);
        }
      }
    }
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        walk(sheet.cssRules);
      } catch {
        // cross-origin sheet (the fonts @import) — unreadable by design
      }
    }
    return map;
  }
  function isAllowed(el: Element): boolean {
    for (const sel of cfg.allowed) {
      try {
        if (el.matches(sel) || el.closest(sel) !== null) return true;
      } catch {
        // an invalid caller selector must never crash the audit
      }
    }
    return false;
  }
  const violations: MotionRow[] = [];
  const seen = new Set<string>();
  function report(el: Element | null, property: string, source: string): void {
    if (el === null || isAllowed(el)) return;
    const key = `${chainOf(el)}|${property}|${source}`;
    if (seen.has(key)) return;
    seen.add(key);
    violations.push({ selectorChain: chainOf(el), property, source });
  }
  function nonComposited(el: Element | null, prop: string, source: string, suffix = ""): void {
    if (COMPOSITED.has(prop) || INK.has(prop) || DISCRETE_ALLOWED.has(prop) || prop.startsWith(CUSTOM_PROP_PREFIX)) return;
    report(el, prop + suffix, source);
  }
  let animationsChecked = 0;
  // (1) live animations — the document sweep covers pseudo-elements; the
  //     shadow roots are walked explicitly (subtree where supported).
  let anims: Animation[];
  const docAnimations = ((document as unknown as {
    getAnimations: (options?: { subtree?: boolean }) => Animation[];
  }).getAnimations).bind(document);
  try {
    anims = docAnimations({ subtree: true });
  } catch {
    anims = docAnimations();
  }
  for (const shadow of shadowRoots(document)) {
    const shadowAnimations = ((shadow as unknown as {
      getAnimations: (options?: { subtree?: boolean }) => Animation[];
    }).getAnimations).bind(shadow);
    try {
      anims.push(...shadowAnimations({ subtree: true }));
    } catch {
      anims.push(...shadowAnimations());
    }
  }
  for (const anim of anims) {
    animationsChecked++;
    const effect = anim.effect as KeyframeEffect | null;
    const el = effect !== null && effect.target !== null ? (effect.target as Element) : null;
    const pseudo = effect !== null && effect.pseudoElement !== null && effect.pseudoElement !== "" ? ` (on ${effect.pseudoElement})` : "";
    const frames = effect !== null && typeof effect.getKeyframes === "function" ? effect.getKeyframes() : [];
    for (const frame of frames) {
      for (const key of Object.keys(frame)) {
        // offset/easing/composite/computedOffset are keyframe METADATA, not
        // animated properties
        if (key === "offset" || key === "easing" || key === "composite" || key === "computedOffset") continue;
        nonComposited(el, kebab(key), "web-animation", pseudo);
      }
    }
  }
  // (2) declared transitions + named animations per element (idle 0s
  //     transitions are inert — invalid shorthands fall back to them).
  const keys = keyframeProps();
  const elements = deepAll(document);
  for (const el of elements) {
    const cs = getComputedStyle(el);
    const props = listOf(cs.transitionProperty);
    const durations = listOf(cs.transitionDuration);
    for (const [i, prop] of props.entries()) {
      if (durations.length === 0) continue;
      const rawDur = durations[i % durations.length] ?? "0s";
      if ((Number.parseFloat(rawDur) || 0) <= 0) continue;
      animationsChecked++;
      nonComposited(el, prop, "transition");
    }
    for (const name of listOf(cs.animationName)) {
      for (const prop of keys.get(name) ?? []) {
        animationsChecked++;
        nonComposited(el, prop, `animation:${name}`);
      }
    }
  }
  return { swept: elements.length, animationsChecked, violations };
}

server.registerTool(
  "audit_motion",
  {
    title: "Audit Motion Treaty (Runtime)",
    description:
      "Operationalizes the motion treaty at runtime: sweeps EVERY element of the rendered Signature Style app (light DOM + every shadow root), collects document.getAnimations() (pseudo-elements included), then synthetically hovers/focuses each interactive element (button, a, [role=button], input, .sig-surface-card--interactive) to activate :hover/:focus transitions and re-collects. Every animation/transition target is classified through its keyframes + computed transition-property/animation-name against the allowlist (transform / opacity / clip-path / the enumerated ink quartet via --transition-standard / display under allow-discrete / registered --sig-* custom properties — the 4.2.0 Chunk-2 contract). Violations OUTSIDE the sanctioned selectors (the e1 hooks + the dated motion baselines) are reported as {selectorChain, property, source}. Requires the playground dev server (`npm run playground`).",
    inputSchema: {
      url: targetUrlSchema,
      selectors: z.array(z.string().min(1).max(512)).max(100).optional().describe(
        "Extra selectors treated as sanctioned (merged into the default set)",
      ),
      sanctioned: z.array(z.string().min(1).max(512)).max(100).optional().describe(
        "Override the sanctioned selector list (default: e1 hooks + .sig-surface-card--interactive + the dated motion baselines)",
      ),
    },
  },
  async ({ url, selectors, sanctioned }) => {
    const target = url ?? DEFAULT_URL;
    const allowed = sanctioned ?? [
      ...MOTION_BASELINE_SELECTORS.split(", "),
      ...(selectors ?? []),
    ];
    let page: Page;
    try {
      page = await openSettledPage(target);
    } catch (err) {
      return unreachable(target, err instanceof Error ? err.message : String(err));
    }
    try {
      const first = await page.evaluate(sweepMotion, { allowed });
      // Synthetic state triggering: hover, then focus, each interactive
      // element briefly to activate :hover/:focus transitions. Budgeted so
      // a page with hundreds of controls cannot stall the audit.
      const startedAt = Date.now();
      let hovered = 0;
      const handles = await page.$$(MOTION_INTERACTIVE_SELECTOR);
      for (const handle of handles) {
        if (hovered >= 150 || Date.now() - startedAt > 15000) break;
        try {
          await handle.hover({ timeout: 500 });
          hovered++;
        } catch {
          // offscreen/hidden/detached — not a page defect
        }
      }
      for (const handle of handles) {
        if (hovered >= 300 || Date.now() - startedAt > 20000) break;
        try {
          await handle.focus();
          hovered++;
        } catch {
          // not focusable — not a page defect
        }
      }
      const second = await page.evaluate(sweepMotion, { allowed });
      const merged = [...first.violations, ...second.violations.filter((v) => !first.violations.some((f) => f.selectorChain === v.selectorChain && f.property === v.property && f.source === v.source))];
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            url: target,
            swept: Math.max(first.swept, second.swept),
            animationsChecked: first.animationsChecked + second.animationsChecked,
            hovered,
            violations: merged,
          }),
        }],
      };
    } finally {
      await page.context().close();
    }
  },
);

server.registerTool(
  "capture_viewport_matrix",
  {
    title: "Capture Viewport Matrix",
    description:
      "Screenshots the rendered Signature Style app at each viewport of a matrix (default 375x812, 768x1024, 1440x900, 1920x1080) and writes one PNG per viewport to a flat directory. Returns the flat matrix of {viewport, path, bytes}. Requires the playground dev server (`npm run playground`).",
    inputSchema: {
      url: targetUrlSchema,
      viewports: z.array(z.tuple([z.number().int().min(100).max(7680), z.number().int().min(100).max(4320)])).min(1).max(12).optional().describe(
        "Viewport matrix as [width, height] pairs (default the 4-view doctrine matrix)",
      ),
      fullPage: z.boolean().optional().describe(
        "Capture the full scrollable page per viewport (default false — viewport-exact)",
      ),
      path: z.string().min(1).max(512).optional().describe(
        "Output directory (default: OS temp dir / opencode / viewport-matrix)",
      ),
    },
  },
  async ({ url, viewports, fullPage, path }) => {
    const target = url ?? DEFAULT_URL;
    const matrix = viewports ?? DEFAULT_VIEWPORTS;
    let outDir: string;
    try {
      outDir = assertSafeOutputDir(path ?? DEFAULT_MATRIX_DIR);
    } catch (err) {
      return {
        isError: true,
        content: [{ type: "text" as const, text: err instanceof Error ? err.message : String(err) }],
      };
    }
    let page: Page;
    try {
      page = await openSettledPage(target);
    } catch (err) {
      return unreachable(target, err instanceof Error ? err.message : String(err));
    }
    try {
      const slug = urlSlug(target);
      const shots: Array<{ viewport: string; path: string; bytes: number; note?: string }> = [];
      for (const pair of matrix) {
        const width = pair[0];
        const height = pair[1];
        if (width === undefined || height === undefined) continue;
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(SETTLE_MS);
        const buffer = await page.screenshot({
          fullPage: fullPage ?? false,
          type: "png",
        });
        const requested = join(outDir, `${slug}-${width}x${height}.png`);
        const { writtenPath, note } = await persistPng(buffer, requested);
        shots.push(note === undefined
          ? { viewport: `${width}x${height}`, path: writtenPath, bytes: buffer.length }
          : { viewport: `${width}x${height}`, path: writtenPath, bytes: buffer.length, note });
      }
      return {
        content: [{
          type: "text",
          text: JSON.stringify({ url: target, matrix: shots }),
        }],
      };
    } finally {
      await page.context().close();
    }
  },
);

async function readContextFile(candidates: readonly string[]): Promise<string> {
  for (const rel of candidates) {
    try {
      return await readFile(resolve(REPO_ROOT, rel), "utf8");
    } catch {
      // Try next fallback candidate.
    }
  }
  return "";
}

server.registerResource(
  "signature-tokens",
  "signature://tokens",
  {
    title: "Signature Style Tokens",
    description: "Canonical 60-token whitelist, themes, and chromatic palette from tokens.json",
    mimeType: "application/json",
  },
  async (uri) => ({
    contents: [{
      uri: uri.href,
      mimeType: "application/json",
      text: await readContextFile(["tokens.json"]),
    }],
  }),
);

server.registerResource(
  "signature-agents-md",
  "signature://agents-md",
  {
    title: "Signature Style AGENTS.md",
    description: "Dual-layer AI coding agent rules, token constraints, and ecosystem guidelines",
    mimeType: "text/markdown",
  },
  async (uri) => ({
    contents: [{
      uri: uri.href,
      mimeType: "text/markdown",
      text: await readContextFile(["studio-v5/public/AGENTS.md", "SYSTEM_PROMPT.md"]),
    }],
  }),
);

server.registerResource(
  "signature-llms-txt",
  "signature://llms-txt",
  {
    title: "Signature Style llms.txt",
    description: "Machine-readable LLM discovery index for Studio v5 views and specs",
    mimeType: "text/plain",
  },
  async (uri) => ({
    contents: [{
      uri: uri.href,
      mimeType: "text/plain",
      text: await readContextFile(["studio-v5/public/llms.txt", "playground/public/llms.txt"]),
    }],
  }),
);

server.registerResource(
  "signature-ecosystem",
  "signature://ecosystem",
  {
    title: "Signature Style Web Dev Ecosystem",
    description: "Structured JSON catalog of 24 curated Web Dev APIs & tools with AI rules",
    mimeType: "application/json",
  },
  async (uri) => ({
    contents: [{
      uri: uri.href,
      mimeType: "application/json",
      text: await readContextFile(["studio-v5/public/ecosystem.json"]),
    }],
  }),
);

/**
 * Entrypoint: connect the stdio transport and arm shutdown handlers so the
 * shared Chromium never outlives the server process.
 */
async function main(): Promise<void> {
  await server.connect(new StdioServerTransport());
  let shuttingDown = false;
  const shutdown = async (): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (browser !== null) {
      await browser.close().catch(() => undefined);
    }
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
  process.stdin.on("end", () => void shutdown());
  process.stdin.on("close", () => void shutdown());
  process.on("exit", () => void browser?.close().catch(() => undefined));
}

main().catch((err: unknown) => {
  console.error("signature-mcp fatal:", err);
  process.exit(1);
});
