#!/usr/bin/env node
/**
 * verify-gpumotion.mjs — the node-side unit battery for
 * src/motion/gpuMotion.ts's springDrive driver (4.2.1) and the
 * force-aware reduced-motion probe. Runs against the COMPILED
 * src/motion/gpuMotion.js (`npm run build` first) with a manual rAF
 * pump and a controllable clock — no DOM, no browser.
 *
 *   (g1) the spring lands: frames drive --sig-x toward the target and
 *        the settle writes the EXACT target (the end-state commit),
 *        firing onSettle exactly once;
 *   (g2) an underdamped config OVERSHOOTS (a real integrator, not an
 *        ease curve mapped onto progress);
 *   (g3) re-entry retargets from the CURRENT animated values (the old
 *        lease is cancelled, the new target is reached);
 *   (g4) cancel() stops the loop (no writes after);
 *   (g5) the reduced-motion probe: OS reduce → reduced; html
 *        data-sig-motion="force" → NOT reduced (the force exemption);
 *        reduced jump commits targets instantly with no frames.
 *
 * Exit 0 = all pass; exit 1 = failures listed.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const failures = [];
const assert = (condition, message) => {
  if (!condition) failures.push(message);
};

/* ---- the controllable clock + rAF pump (BEFORE the import) ---- */
let clockMs = 0;
const realPerformance = globalThis.performance;
Object.defineProperty(globalThis.performance, "now", { value: () => clockMs, configurable: true, writable: true });
const frameQueue = [];
let nextFrameId = 1;
globalThis.requestAnimationFrame = (fn) => {
  frameQueue.push({ id: nextFrameId, fn });
  return nextFrameId++;
};
globalThis.cancelAnimationFrame = (id) => {
  const index = frameQueue.findIndex((f) => f.id === id);
  if (index !== -1) frameQueue[index].fn = null;
};
/** Advance the clock and run every queued frame. Returns frames run. */
function pump(frames) {
  let ran = 0;
  while (ran < frames) {
    const queued = frameQueue.filter((f) => f.fn !== null);
    if (queued.length === 0) break;
    clockMs += 16.67;
    for (const entry of frameQueue.splice(0, frameQueue.length)) {
      if (entry.fn !== null) entry.fn(entry.id === 0 ? clockMs : clockMs);
      ran += 1;
    }
  }
  return ran;
}

const { springDrive, prefersReducedMotion } = await import(
  pathToFileURL(resolve(root, "src/motion/gpuMotion.js")).href
);

/** A fake element that records custom-property writes. */
function fakeElement() {
  const writes = [];
  return {
    el: { style: { setProperty(name, value) { writes.push([name, value]); } } },
    writes,
    lastOf(name) {
      const found = writes.filter(([key]) => key === name);
      return found.length === 0 ? null : found[found.length - 1][1];
    },
  };
}

/* ---- (g5a) probe: no window → SSR-safe false ---- */
assert(prefersReducedMotion() === false, "(g5) the probe is SSR-safe (no window → false)");

/* ---- (g1) the spring lands + commits the exact target ---- */
{
  const { el, writes, lastOf } = fakeElement();
  let settles = 0;
  const cancel = springDrive(el, { x: 120, y: 40 }, { onSettle: () => { settles += 1; } });
  const frames = pump(600);
  assert(frames > 3, `(g1) the spring ran frames (got ${frames})`);
  assert(lastOf("--sig-x") === "120px", `(g1) settle commits the EXACT target (--sig-x = ${lastOf("--sig-x")})`);
  assert(lastOf("--sig-y") === "40px", `(g1) settle commits --sig-y exactly (${lastOf("--sig-y")})`);
  assert(lastOf("--sig-scale") === "1", `(g1) untouched channel keeps its value (--sig-scale = ${lastOf("--sig-scale")})`);
  assert(settles === 1, `(g1) onSettle fired exactly once (got ${settles})`);
  const xValues = writes.filter(([name]) => name === "--sig-x").map(([, v]) => Number.parseFloat(v));
  const first = xValues[0];
  const approached = xValues.some((v) => Math.abs(v - 120) < 12);
  assert(typeof cancel === "function", "(g1) springDrive returns a cancel fn");
  assert(approached, "(g1) values approached the target");
  assert(Math.abs(first) < 130, `(g1) the first write starts near rest (got ${first})`);
}

/* ---- (g2) underdamped config overshoots ---- */
{
  const { el, writes } = fakeElement();
  springDrive(el, { x: 100 }, { stiffness: 170, damping: 8 });
  pump(600);
  const xValues = writes.filter(([name]) => name === "--sig-x").map(([, v]) => Number.parseFloat(v));
  const overshoot = Math.max(...xValues);
  assert(overshoot > 100.5, `(g2) underdamped spring overshoots (peak ${overshoot.toFixed(2)} > 100.5)`);
}

/* ---- (g3) re-entry retargets from the current values ---- */
{
  const { el, lastOf } = fakeElement();
  let settles = 0;
  const first = springDrive(el, { x: 200 }, { onSettle: () => { settles += 1; } });
  pump(20); // mid-flight toward 200
  const midFlight = Number.parseFloat(lastOf("--sig-x"));
  assert(midFlight > 0.5 && midFlight < 199, `(g3) mid-flight state exists (x=${midFlight})`);
  const second = springDrive(el, { x: 0 }, { onSettle: () => { settles += 1; } });
  assert(typeof first === "function" && typeof second === "function", "(g3) re-entry returns a cancel fn");
  pump(600);
  assert(lastOf("--sig-x") === "0px", `(g3) retarget lands on the NEW target (${lastOf("--sig-x")})`);
  assert(settles === 1, `(g3) only the SECOND lease settles (first was cancelled; got ${settles})`);
}

/* ---- (g4) cancel() stops the loop ---- */
{
  const { el, writes } = fakeElement();
  const cancel = springDrive(el, { y: 90 });
  pump(5);
  cancel();
  const countAtCancel = writes.length;
  pump(300);
  assert(writes.length === countAtCancel, `(g4) cancel stops all writes (${countAtCancel} → ${writes.length})`);
}

/* ---- (g5b) the force exemption + the reduced-motion jump ---- */
{
  const reducedWindow = { matchMedia: () => ({ matches: true }) };
  const realWindow = globalThis.window;
  const realDocument = globalThis.document;
  globalThis.window = reducedWindow;
  globalThis.document = { documentElement: { getAttribute: () => null } };
  assert(prefersReducedMotion() === true, "(g5) OS reduce → the probe is true");
  globalThis.document = { documentElement: { getAttribute: (name) => (name === "data-sig-motion" ? "force" : null) } };
  assert(prefersReducedMotion() === false, "(g5) html[data-sig-motion=force] beats OS reduce (the force exemption)");

  const { el, writes, lastOf } = fakeElement();
  let settles = 0;
  // Restore the neutral document FIRST — the force mock above would
  // keep the probe force-exempt and turn this jump into a real loop.
  globalThis.document = { documentElement: { getAttribute: () => null } };
  springDrive(el, { x: 55, scale: 1.5 }, { onSettle: () => { settles += 1; } });
  assert(settles === 1, "(g5) the reduced jump settles synchronously");
  assert(lastOf("--sig-x") === "55px" && lastOf("--sig-scale") === "1.5", `(g5) the jump commits exact targets (${lastOf("--sig-x")}, ${lastOf("--sig-scale")})`);
  assert(frameQueue.filter((f) => f.fn !== null).length === 0, "(g5) the jump queued no frames");
  globalThis.window = realWindow;
  globalThis.document = realDocument;
}

/* ---- the parity pin: SPRING_BEZIER must byte-match the CSS token ---- */
{
  const css = readFileSync(resolve(root, "css/layers/motion-tokens.css"), "utf8");
  const compiled = readFileSync(resolve(root, "src/motion/gpuMotion.js"), "utf8");
  const cssMatch = css.match(/--sig-ease-spring: (cubic-bezier\([^)]*\))/);
  const jsMatch = compiled.match(/SPRING_BEZIER = "(cubic-bezier\([^)]*\))"/);
  assert(cssMatch !== null && jsMatch !== null, "(parity) both declarations found");
  if (cssMatch !== null && jsMatch !== null) {
    assert(cssMatch[1] === jsMatch[1], `(parity) SPRING_BEZIER drift: css ${cssMatch[1]} vs js ${jsMatch[1]}`);
  }
}

if (failures.length > 0) {
  console.log(`FAIL — ${failures.length} gpumotion failure(s):`);
  for (const message of failures) console.log(`  ✗ ${message}`);
  process.exit(1);
}
console.log("PASS — springDrive lands, commits, retargets, cancels; the force exemption + parity pin hold");
