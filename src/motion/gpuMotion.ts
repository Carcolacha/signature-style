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
 * @returns True when the OS asks for reduced motion (SSR-safe: false
 * where window/matchMedia do not exist).
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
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
