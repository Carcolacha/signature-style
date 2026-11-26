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
export declare function prefersReducedMotion(): boolean;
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
export declare function animateGPU(el: HTMLElement, keyframes: GPUKeyframe[] | GPUKeyframe, options?: GPUMotionOptions): Animation | null;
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
export declare function flip(el: HTMLElement, firstRect: DOMRect): Animation | null;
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
export declare function spring(el: HTMLElement, from: GPUKeyframe, to: GPUKeyframe, options?: GPUMotionOptions): Animation | null;
