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
export declare function spring(el: HTMLElement, from: GPUKeyframe, to: GPUKeyframe, options?: GPUMotionOptions): Animation | null;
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
export declare function springDrive(el: HTMLElement, targets: Partial<SpringDriveValues>, options?: SpringDriveOptions): () => void;
