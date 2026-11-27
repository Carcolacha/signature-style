/**
 * gpuMotion.ts — THE GPU ESCAPE HATCH (4.2.0 Chunk 2).
 *
 * CSS is the motion system (css/layers/motion-tokens.css owns the dial,
 * css/layers/motion-primitives.css owns enter/exit · elevation ·
 * stagger). THIS module is the sanctioned WAAPI escape hatch for the
 * three things CSS cannot express declaratively: springs driven from
 * live JS values, FLIP transitions between measured boxes, and
 * imperative one-shots. It is NOT a framework: no choreography, no
 * sequencing, no stagger — the cascade owns all of that.
 *
 * ZERO IMPORTS — DOM built-ins only (the zero-dependency doctrine).
 * Shared by the react surface (re-exported through react/motion.tsx)
 * and importable directly by any bundler.
 *
 * THE CONTRACT, enforced here so callers cannot drift:
 *   · ONLY transform / opacity / clip-path may animate — a dev-time
 *     TypeError otherwise (the sg-motion treaty, in executable form).
 *   · The easing is validated through CSS.supports BEFORE
 *     element.animate: a linear() string handed to WAAPI in an engine
 *     where CSS degrades throws — detected and fallen back to the
 *     bezier contract (SPRING_BEZIER, byte-mirrored from
 *     css/layers/motion-tokens.css --sig-ease-spring; guard
 *     sg-motion-tokenparity pins the pair).
 *   · NEVER fill: "forwards" — a persisted animation is a leaked
 *     layer lease. One-shots land on explicit end styles.
 *   · will-change promotion is TRANSIENT and opt-in (one-shot
 *     non-text patterns only — text-bearing elements lose subpixel AA
 *     under a persisted layer lease), reset in BOTH handlers.
 *   · animation.finished rejections are caught: a cancel rejects with
 *     AbortError and that is lifecycle, not an error (CI noise).
 *   · Re-entry cancels the element's prior animation (one lease per
 *     element, the newest wins).
 *
 * 4.2.1: prefersReducedMotion is FORCE-AWARE (data-sig-motion="force"
 * on <html> beats the OS reduce signal — the CSS mercy gates carry the
 * same exemption), and springDrive() joins as the damped-spring rAF
 * driver writing --sig-x/--sig-y/--sig-scale (capability only — no
 * in-tree consumer; see its block comment for the contract).
 */

/**
 * The hardcoded bezier fallback for --sig-ease-spring — MUST byte-match
 * the `--sig-ease-spring: cubic-bezier(...)` declaration in
 * css/layers/motion-tokens.css (whitespace-collapsed). The
 * sg-motion-tokenparity style-guard check fails the build on drift.
 */
const SPRING_BEZIER = "cubic-bezier(0.34, 1.56, 0.64, 1)";

/** The only properties this module will ever put in a keyframe. */
const GPU_PROPERTIES: ReadonlySet<string> = new Set(["transform", "opacity", "clip-path"]);

/** Keyframe OPTION keys (not animated properties — always legal). */
const FRAME_OPTIONS: ReadonlySet<string> = new Set(["offset", "easing", "composite"]);

/** The 0.01ms floor — NOT 0ms: a zero-duration animation fires no
 * finish lifecycle, and the handlers below are the contract. */
const REDUCED_DURATION_MS = 0.01;

/** One animation lease per element — re-entry cancels the old one. */
const activeAnimations = new WeakMap<Element, Animation>();

/** A validated keyframe: GPU properties plus the WAAPI frame options. */
export type GPUKeyframe = Record<string, string | number>;

/** Options for animateGPU — duration defaults to the --sig-duration-base dial. */
export interface GPUMotionOptions {
  /** Animation duration in ms. Omit to read --sig-duration-base (fallback 220). */
  duration?: number;
  /** A CSS easing string; validated via CSS.supports, fallback SPRING_BEZIER. */
  easing?: string;
  /** Transient will-change promotion — ONE-SHOT NON-TEXT patterns only. */
  promote?: boolean;
  /** Fired from BOTH onfinish and oncancel — cleanup belongs here. */
  onSettle?: () => void;
}

/**
 * The central reduced-motion probe. Callers either no-op or clamp under
 * it; the module itself clamps durations to 0.01ms (keeping the finish
 * lifecycle alive — 0ms fires no events).
 *
 * THE FORCE EXEMPTION (4.2.1): when <html> carries
 * data-sig-motion="force", the OS reduce signal is IGNORED — the JS
 * hatch runs at full duration, symmetric with the CSS mercy gate
 * (:root:not([data-sig-motion="force"]) in css/layers/motion-tokens.css
 * and css/signature-style.css). A [data-sig-motion="reduced"] subtree
 * still clamps through the DIAL: readDuration resolves the collapsed
 * token, so subtree intent reaches these APIs without this probe.
 *
 * @returns True when the OS asks for reduced motion and no force
 * attribute is set on <html> (SSR-safe: false where
 * window/matchMedia do not exist).
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  if (typeof document !== "undefined" && document.documentElement?.getAttribute("data-sig-motion") === "force") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Validate a keyframe set: every property must be a GPU property (or a
 * WAAPI frame option).
 *
 * @param keyframes The keyframes about to be handed to element.animate.
 * @throws TypeError on any non-GPU property (dev-time, loud by design).
 */
function assertGPUKeyframes(keyframes: GPUKeyframe[] | GPUKeyframe): void {
  const frames = Array.isArray(keyframes) ? keyframes : [keyframes];
  for (const frame of frames) {
    for (const property of Object.keys(frame)) {
      if (GPU_PROPERTIES.has(property) || FRAME_OPTIONS.has(property)) continue;
      throw new TypeError(
        `[gpuMotion] refused to animate "${property}" — only transform, opacity and clip-path may animate (the sg-motion treaty). Retarget to a transform.`,
      );
    }
  }
}

/**
 * Read a duration custom property off the element and parse it to ms.
 *
 * @param el The element whose computed style carries the dial.
 * @param property The custom property (--sig-duration-base / --sig-duration-exit).
 * @param fallback The hardcoded ms fallback (the token's declared value).
 * @returns The parsed duration, or the fallback when unset/invalid.
 */
function readDuration(el: HTMLElement, property: string, fallback: number): number {
  const raw = window.getComputedStyle(el).getPropertyValue(property).trim();
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

/**
 * Resolve the spring easing: the element's computed --sig-ease-spring
 * (the cascade resolves to the linear() spring where supported, the
 * bezier where not), falling back to SPRING_BEZIER. Any value
 * CSS.supports rejects — a linear() on a degrading engine — falls back
 * to the bezier contract BEFORE WAAPI can throw.
 *
 * @param el The element to read the dial from.
 * @param requested An explicit easing, or undefined to read the token.
 * @returns An easing string element.animate accepts.
 */
function resolveEasing(el: HTMLElement, requested?: string): string {
  const candidate = (requested ?? (window.getComputedStyle(el).getPropertyValue("--sig-ease-spring").trim() || SPRING_BEZIER)).trim();
  const accepted =
    typeof CSS !== "undefined" && typeof CSS.supports === "function"
      ? CSS.supports("transition-timing-function", candidate) || CSS.supports("animation-timing-function", candidate)
      : true;
  return accepted ? candidate : SPRING_BEZIER;
}

/**
 * THE ONE-SHOT. Animates `el` through `keyframes` under the treaty:
 * GPU properties only (TypeError otherwise), easing validated against
 * CSS.supports, no fill forwards, handlers on finish AND cancel,
 * finished rejections caught, prior animation cancelled on re-entry,
 * optional transient will-change promotion reset in both handlers.
 * Reduced motion clamps the duration to 0.01ms (the lifecycle stays).
 *
 * @param el The element to animate.
 * @param keyframes One keyframe or a list; transform/opacity/clip-path only.
 * @param options Duration / easing / promotion / settle handler.
 * @returns The Animation (caller may cancel), or null when the element
 * cannot animate (no WAAPI in this engine).
 */
export function animateGPU(
  el: HTMLElement,
  keyframes: GPUKeyframe[] | GPUKeyframe,
  options: GPUMotionOptions = {},
): Animation | null {
  if (typeof el.animate !== "function") return null;
  assertGPUKeyframes(keyframes);
  const prior = activeAnimations.get(el);
  if (prior !== undefined) prior.cancel();
  const duration = options.duration ?? readDuration(el, "--sig-duration-base", 220);
  const animation = el.animate(keyframes, {
    duration: prefersReducedMotion() ? REDUCED_DURATION_MS : Math.max(duration, REDUCED_DURATION_MS),
    easing: resolveEasing(el, options.easing),
    fill: "none",
  });
  activeAnimations.set(el, animation);
  if (options.promote === true) {
    el.style.willChange = "transform, opacity, clip-path";
  }
  const settle = (): void => {
    if (options.promote === true) el.style.willChange = "";
    activeAnimations.delete(el);
    options.onSettle?.();
  };
  animation.onfinish = settle;
  animation.oncancel = settle;
  // A cancel rejects .finished with AbortError — lifecycle, not failure.
  animation.finished.catch(() => undefined);
  return animation;
}

/**
 * FLIP — First·Last·Invert·Play between measured boxes, transform-only.
 * Call this AFTER the layout change with the element's FIRST rect (the
 * box you measured before the move): the module measures LAST,
 * inverts the delta into the starting transform, and plays to identity
 * on the snap bezier. Reduced motion: a no-op (the element is already
 * at its final box — an honest jump). The element must carry NO
 * persistent transform of its own (this plays the identity end state).
 *
 * @param el The element that moved.
 * @param firstRect The element's bounding rect BEFORE the layout change.
 * @returns The Animation, or null (no-op under reduced motion / no
 * WAAPI / nothing moved).
 */
export function flip(el: HTMLElement, firstRect: DOMRect): Animation | null {
  if (prefersReducedMotion() || typeof el.animate !== "function") return null;
  const lastRect = el.getBoundingClientRect();
  const dx = firstRect.left - lastRect.left;
  const dy = firstRect.top - lastRect.top;
  const sx = lastRect.width === 0 ? 1 : firstRect.width / lastRect.width;
  const sy = lastRect.height === 0 ? 1 : firstRect.height / lastRect.height;
  if (dx === 0 && dy === 0 && sx === 1 && sy === 1) return null;
  el.style.transformOrigin = "top left";
  return animateGPU(
    el,
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      { transform: "none" },
    ],
    { duration: readDuration(el, "--sig-duration-base", 220), easing: SPRING_BEZIER },
  );
}

/**
 * THE SPRING — the sanctioned escape hatch riding --sig-ease-spring.
 * Animates `el` from the explicit `from` state to the explicit `to`
 * state on the CSS spring (the cascade hands back linear() where the
 * engine supports it, the mirrored bezier where it does not — see
 * resolveEasing). Duration reads --sig-duration-base. Reduced motion
 * clamps to 0.01ms: the end state lands, the lifecycle stays.
 *
 * THE END-STATE CONTRACT (4.2.1, the fill:none audit): `fill: "none"`
 * means the element snaps back to its CASCADE state the instant the
 * animation finishes. `flip()` is safe by construction — its end
 * keyframe IS `transform: none`, the resting cascade state (and it
 * documents that the element must carry no persistent transform).
 * `spring()` makes NO such guarantee: if the caller wants the element
 * to REST at `to`, the caller must commit it — set the end styles or
 * toggle the class that paints `to` BEFORE/AFTER calling (use
 * `options.onSettle` to commit exactly when the animation lands, or
 * set the end state first and animate from the old one for the classic
 * enter glide). An uncommitted `to` is a snap-back to frame zero.
 *
 * @param el The element to spring.
 * @param from The starting keyframe (GPU properties only).
 * @param to The ending keyframe (GPU properties only).
 * @param options The standard GPUMotionOptions.
 * @returns The Animation, or null where WAAPI is unavailable.
 */
export function spring(
  el: HTMLElement,
  from: GPUKeyframe,
  to: GPUKeyframe,
  options: GPUMotionOptions = {},
): Animation | null {
  return animateGPU(el, [{ ...from }, { ...to }], {
    ...options,
    easing: resolveEasing(el, options.easing),
    duration: options.duration ?? readDuration(el, "--sig-duration-base", 220),
  });
}

/* ==========================================================================
   SPRING DRIVE — the damped-spring driver (4.2.1, the capability the
   external review proposed, shipped INSIDE the sanctioned hatch).

   WHY THIS SHAPE: CSS easing cannot retarget mid-flight — every value
   change restarts the curve. Pointer-driven motion (drag follow, live
   position springs) needs a real integrator that steers toward a
   MOVING target without restarting. This driver runs one rAF loop per
   element, integrates a damped spring per frame, and writes the result
   as THREE custom properties: --sig-x / --sig-y (px) and --sig-scale
   (unitless). THE TRANSFORM FORMULA LIVES PERMANENTLY IN THE
   CONSUMER'S CSS — the treaty's registered-custom-property clause:

     transform: translate3d(var(--sig-x, 0px), var(--sig-y, 0px), 0)
                scale(var(--sig-scale, 1));

   The driver never touches `transform` itself (custom-property writes
   only — the sg-motion treaty in executable form), never touches
   layout, and never sets will-change (the consumer owns promotion).

   THE CONTRACT:
   · RE-ENTRANCY — one lease per element (a WeakMap of the running
     frame). Calling springDrive again CANCELS the prior loop and
     RETARGETS from the CURRENT animated values with velocities
     carried over — mid-flight steering, the whole point of a spring.
   · SETTLE-SNAP IS THE COMMIT — when every channel lands inside its
     precision (|Δ| < precision and |v| < 10×precision per second),
     the loop writes the EXACT target values once and stops: the end
     state is committed by the driver, no fill lease, no snap-back.
   · REDUCED MOTION IS AN HONEST JUMP — the probe (force-aware) skips
     the loop entirely and writes the targets immediately; onSettle
     still fires (callers can rely on it symmetrically).
   · Returns a cancel fn — stops the loop and releases the lease
     WITHOUT writing (the caller owns the element then). Unmount paths
     must cancel (a leaked rAF is a leaked battery).
   · No choreography: one element, three channels, zero sequencing —
     the cascade owns everything else.

   NO IN-TREE CONSUMER (deliberate): KineticSurface/TiltSurface already
   smooth their pointer writes through a 120ms transform transition
   (css/motion.css), and the graph drag commits positions on pointerup
   — neither needs a physics integrator. This ships as capability +
   tests (scripts/verify-gpumotion.mjs) until a genuine interactive
   use lands; wiring a forced consumer is banned by the doctrine.
   ========================================================================== */

/** The three channels the driver writes, with their settle precisions. */
export interface SpringDriveValues {
  /** --sig-x in px. */
  x: number;
  /** --sig-y in px. */
  y: number;
  /** --sig-scale (unitless). */
  scale: number;
}

/** Options for springDrive — Hooke's law dials + the settle handler. */
export interface SpringDriveOptions {
  /** Spring stiffness (default 170 — near-critical with the default damping). */
  stiffness?: number;
  /** Damping coefficient (default 26 — a hair of overshoot, no wobble). */
  damping?: number;
  /** Settle threshold for the px channels (default 0.1px). Scale settles at precisionPx / 100. */
  precisionPx?: number;
  /** Fired ONCE when the spring lands (or immediately after the reduced-motion jump). */
  onSettle?: () => void;
}

/** One element's live spring state — positions, velocities, frame stamp. */
interface DriveState {
  pos: SpringDriveValues;
  vel: SpringDriveValues;
  last: number;
  frame: number;
}

/** One running loop per element — re-entry cancels the prior frame. */
const driveLeases = new WeakMap<HTMLElement, DriveState>();

/** The defaults, named so the docstring and the tests agree. */
const DRIVE_STIFFNESS = 170;
const DRIVE_DAMPING = 26;
const DRIVE_PRECISION_PX = 0.1;
/** Velocity settle floor: 10× the position precision, per second. */
const DRIVE_VELOCITY_FACTOR = 10;
/** Frame-time clamp (s) — a background-tab delta must not explode the integrator. */
const DRIVE_MAX_DT = 0.032;

/**
 * THE DAMPED SPRING DRIVER. Steers --sig-x / --sig-y / --sig-scale
 * toward `targets` with a rAF-integrated spring; re-entry retargets
 * mid-flight; the settle writes the exact targets (the commit);
 * reduced motion jumps instantly. See the block comment above for the
 * full contract and the CSS formula the consumer must carry.
 *
 * @param el The element whose custom properties the spring drives.
 * @param targets The channel targets (omitted channels keep their current value).
 * @param options Stiffness / damping / precision / settle handler.
 * @returns A cancel function (stops the loop, releases the lease, writes nothing).
 */
export function springDrive(
  el: HTMLElement,
  targets: Partial<SpringDriveValues>,
  options: SpringDriveOptions = {},
): () => void {
  const stiffness = options.stiffness ?? DRIVE_STIFFNESS;
  const damping = options.damping ?? DRIVE_DAMPING;
  const precisionPx = options.precisionPx ?? DRIVE_PRECISION_PX;
  const commit = (): void => {
    el.style.setProperty("--sig-x", `${state.pos.x}px`);
    el.style.setProperty("--sig-y", `${state.pos.y}px`);
    el.style.setProperty("--sig-scale", `${state.pos.scale}`);
  };
  // Retarget continuity: continue from wherever the element actually is.
  const prior = driveLeases.get(el);
  if (prior !== undefined) cancelAnimationFrame(prior.frame);
  const base = prior?.pos ?? { x: 0, y: 0, scale: 1 };
  const state: DriveState = {
    // THE POSITION starts at the element's CURRENT animated values —
    // never at the target (a spring from the target has no distance
    // to travel and settles before it starts, the single-frame bug).
    pos: { x: base.x, y: base.y, scale: base.scale },
    vel: prior?.vel ?? { x: 0, y: 0, scale: 0 },
    last: performance.now(),
    frame: 0,
  };
  const target: SpringDriveValues = {
    x: targets.x ?? state.pos.x,
    y: targets.y ?? state.pos.y,
    scale: targets.scale ?? state.pos.scale,
  };

  const finish = (): void => {
    driveLeases.delete(el);
    commit();
    options.onSettle?.();
  };
  const step = (): void => {
    const now = performance.now();
    const dt = Math.min((now - state.last) / 1000, DRIVE_MAX_DT);
    state.last = now;
    let settled = true;
    const channels: Array<{ key: keyof SpringDriveValues; precision: number }> = [
      { key: "x", precision: precisionPx },
      { key: "y", precision: precisionPx },
      { key: "scale", precision: precisionPx / 100 },
    ];
    for (const { key, precision } of channels) {
      const delta = target[key] - state.pos[key];
      const velocity = state.vel[key];
      if (Math.abs(delta) > precision || Math.abs(velocity) > precision * DRIVE_VELOCITY_FACTOR) {
        // Hooke toward the target: delta = target - pos, so the spring
        // term is POSITIVE delta (the pull accelerates toward the
        // target); damping opposes velocity. Negative stiffness here is
        // runaway divergence — the e+26 signature.
        const accel = stiffness * delta - damping * velocity;
        state.vel[key] = velocity + accel * dt;
        state.pos[key] += state.vel[key] * dt;
        settled = false;
      } else {
        state.pos[key] = target[key];
        state.vel[key] = 0;
      }
    }
    if (settled) {
      finish();
      return;
    }
    commit();
    state.frame = requestAnimationFrame(step);
  };

  // Reduced motion (force-aware probe): no loop, honest jump — land ON
  // the targets (the end-state commit), settle fires synchronously.
  if (prefersReducedMotion() || typeof requestAnimationFrame !== "function") {
    state.pos = { ...target };
    finish();
    return () => undefined;
  }
  driveLeases.set(el, state);
  state.frame = requestAnimationFrame(step);
  return () => {
    if (driveLeases.get(el) === state) driveLeases.delete(el);
    cancelAnimationFrame(state.frame);
  };
}
