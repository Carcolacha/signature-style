import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
/**
 * motion — THE KINETIC PRIMITIVES (3.7.0 "The Intelligent Kinetic Engine,
 * Motion Lab & Live Data Choreography").
 *
 * Three zero-dependency motion primitives wired to the kinetic tokens of
 * css/tokens.css (the linear() springs) and the component styles of
 * css/motion.css. The e1 treaty holds throughout: ONLY transform,
 * opacity, clip-path and CSS custom properties are ever animated —
 * never box-shadow, never top/left geometry.
 *
 *   <AnimatedNumber> — rAF number interpolation. The previous value
 *     rolls to the new value over `duration` (default 480ms, the gentle
 *     spring's feel) with a SPRING-INTERPOLATED easing: an easeOutQuint
 *     arrival plus a damped 2% overshoot peaking at 70% of the timeline,
 *     settling exactly on the final value — the JS cousin of
 *     --ease-spring-gentle (a full spring integrator is needless weight
 *     for a number roll; this is two Math calls per frame). The DOM is
 *     ONE <span class="sig-animated-number"> with tabular-nums, so
 *     digits never jitter while rolling. ARIA: the live region is
 *     deliberately OFF (default) — the interpolation is decorative; the
 *     FINAL value always lands in the DOM, which is what assistive tech
 *     reads. Reduced motion ([data-sig-motion="reduced"] ancestor or
 *     prefers-reduced-motion) sets the value instantly, no rAF.
 *
 *   <MotionReveal> — the once-entrance wrapper. ONE IntersectionObserver
 *     fires a single time (unobserve after reveal — entrance, not
 *     scroll-jacking); the div wrapper is justified: it IS the reveal
 *     target. Variants ride the package tokens: fade-up (opacity +
 *     translateY(16px)), scale-in (opacity + scale(0.96)), clip-reveal
 *     (clip-path inset(0 0 100% 0) → inset(0)). Stagger: the optional
 *     `staggerIndex` becomes --stagger-index and the transition delay
 *     computes as calc(index × 45ms) — the diagonal wave. An optional
 *     `delay` (ms) adds on top. Reduced motion: revealed immediately on
 *     mount (visible before the first paint — no flash of hidden
 *     content, the 1.6.0 lesson), and css/motion.css collapses the
 *     transitions outright. If IntersectionObserver is unavailable the
 *     content reveals immediately (progressive enhancement doctrine).
 *
 *   <KineticSurface> — the cursor-tracking sheen. onPointerMove writes
 *     --ptr-x / --ptr-y (pixel coordinates within the element) through a
 *     rAF-THROTTLED handler (one write per frame — pointermove fires
 *     per-pixel); css/motion.css paints a radial-gradient sheen
 *     (::after) positioned at those coordinates, opacity 0 → 1 on
 *     hover. THE POSITION NEVER ANIMATES — the custom-property writes
 *     repaint the gradient directly; the only transition is opacity.
 *     The paint is localized to one pseudo-element (the GPU note: the
 *     gradient repaints inside the surface's own layer; surrounding
 *     layout never reflows — there is no layout to reflow, the sheen is
 *     position:absolute). accentToken selects the tint (any --sig-*
 *     token, default --sig-cyan); the component is self-contained by
 *     design — no exported tracking hook, the one consumer that needs
 *     raw tracking can read the same pointermove pattern.
 *
 * 3.9.0 THE COLORFUL KINETIC SUITE — four primitives join:
 *   <AuroraBorderCard> (the registered --sig-beam-angle conic border
 *     beam — @property in css/motion.css, mask-composited 2px ring,
 *     NEVER a box-shadow), <TiltSurface> (perspective(600px) pointer
 *     tilt ±tilt° + the shared sheen), <StatusBeacon> (the ping ring —
 *     transform/opacity only, static dot under reduced motion) and
 *     <WaveformBars> (the per-bar-delay equalizer, deterministic
 *     golden-angle heights). All four stand down under reduced motion
 *     — belt and suspenders, both the media query and the subtree
 *     override.
 *
 * Pruning Protocol: AnimatedNumber renders exactly one element;
 * MotionReveal exactly one wrapper; KineticSurface one div + one
 * ::after (css-owned). Zero hex, zero shadows, tokens only.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, } from "react";
/** Layout effect where a DOM exists, plain effect under SSR (the ThemeProvider pattern). */
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
/**
 * THE INSTANT-MOTION PROBE — shared by the kinetic primitives. True when
 * the visitor asked the OS for reduced motion, or when the NEAREST
 * [data-sig-motion] ancestor intent says so: a "reduced" ancestor opts
 * the subtree out (the Motion Lab's preview toggle); a "force" ancestor
 * overrides BOTH the OS signal and a reduced ancestor OUTSIDE it (the
 * 4.2.1 force exemption — the attribute walk is nearest-wins, mirroring
 * how the CSS custom properties resolve). Read at effect-time, not
 * render-time — the attribute can be flipped live and the probe must
 * see the CURRENT tree.
 */
function prefersInstantMotion(el) {
    if (typeof window === "undefined")
        return true;
    let node = el;
    while (node !== null) {
        const intent = node.getAttribute("data-sig-motion");
        if (intent === "force")
            return false;
        if (intent === "reduced")
            return true;
        node = node.parentElement;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
/**
 * SPRING PROGRESS — the AnimatedNumber easing, pure and gate-testable.
 * Input t is linear time 0→1; output is the spring-interpolated
 * progress 0→1 (overshooting to ≈1.02 near t=0.7, settling at exactly 1):
 * easeOutQuint arrival + a damped sine hump (2% amplitude, peak at 70%,
 * decayed to zero at t=1).
 */
export function springProgress(t) {
    if (t >= 1)
        return 1;
    if (t <= 0)
        return 0;
    const base = 1 - Math.pow(1 - t, 5);
    const wobble = 0.02 * Math.sin((Math.PI * t) / 1.4) * ((1 - t) / 0.3);
    return base + wobble;
}
/**
 * `<AnimatedNumber>` — the spring-interpolated number roll.
 *
 * ONE `<span class="sig-animated-number">` (tabular-nums via
 * css/motion.css). On mount and on every `value` change the number
 * rolls from the previously DISPLAYED value to the new one over
 * `duration`, driven by one rAF loop (cleaned up on unmount and on
 * every re-roll — no leaked frames). Formatting is the runtime's
 * toLocaleString with `decimals` fraction digits, so 1250.5 renders
 * "1,250.5" with the prefix/suffix wrapped around it.
 *
 * @example
 * ```tsx
 * <AnimatedNumber value={1740} prefix="$" />
 * <AnimatedNumber value={63.4} suffix="%" decimals={1} />
 * ```
 */
export function AnimatedNumber({ value, prefix = "", suffix = "", decimals = 0, duration = 480, className, }) {
    // The value currently painted. Starts at the FIRST value — the first
    // render is already correct (no roll from zero; rolling from 0 is a
    // lie about the data).
    const [display, setDisplay] = useState(value);
    const spanRef = useRef(null);
    const frameRef = useRef(null);
    useEffect(() => {
        const from = display;
        const delta = value - from;
        // Same value (or the user asked for stillness): land instantly.
        // The SPAN is the probe root — a [data-sig-motion="reduced"] ancestor
        // anywhere above it opts THIS roll out.
        if (delta === 0 || duration <= 0 || prefersInstantMotion(spanRef.current)) {
            setDisplay(value);
            return undefined;
        }
        const startedAt = performance.now();
        const tick = (now) => {
            const t = Math.min(1, (now - startedAt) / duration);
            setDisplay(from + delta * springProgress(t));
            if (t < 1) {
                frameRef.current = requestAnimationFrame(tick);
            }
            else {
                frameRef.current = null;
            }
        };
        frameRef.current = requestAnimationFrame(tick);
        return () => {
            if (frameRef.current !== null)
                cancelAnimationFrame(frameRef.current);
            frameRef.current = null;
        };
        // `display` is deliberately NOT a dependency: the roll always starts
        // from the value painted when THIS effect ran (the closure captured
        // it), and re-running on every frame would restart the roll.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value, duration]);
    const formatted = display.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    });
    return (_jsxs("span", { ref: spanRef, className: className !== undefined ? `sig-animated-number ${className}` : "sig-animated-number", children: [prefix, formatted, suffix] }));
}
/**
 * `<MotionReveal>` — the once-entrance wrapper.
 *
 * ONE `<div class="sig-motion-reveal sig-motion-reveal--{variant}">`
 * (the justified wrapper: it IS the reveal target). An
 * IntersectionObserver (threshold 0.15) flips data-in="true" the first
 * time the wrapper enters the viewport, then disconnects — the
 * entrance plays exactly once per mount; replay = remount (the Motion
 * Lab's Replay key). The stagger wave rides --stagger-index →
 * transition-delay: calc(index × 45ms), plus the optional `delay`.
 * Reduced motion / [data-sig-motion="reduced"] / no-IO environments
 * reveal immediately (visible on the first paint — content is never
 * stranded invisible, the 1.6.0 lesson).
 *
 * @example
 * ```tsx
 * {cards.map((card, index) => (
 *   <MotionReveal variant="fade-up" staggerIndex={index} key={card.id}>
 *     <StatCard {...card} />
 *   </MotionReveal>
 * ))}
 * ```
 */
export function MotionReveal({ variant = "fade-up", staggerIndex, delay, className, children, }) {
    const hostRef = useRef(null);
    const [revealed, setRevealed] = useState(false);
    useEffect(() => {
        const el = hostRef.current;
        if (el === null)
            return undefined;
        // Stillness first: reduced motion reveals BEFORE the first paint.
        if (prefersInstantMotion(el) || typeof IntersectionObserver === "undefined") {
            setRevealed(true);
            return undefined;
        }
        const observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    setRevealed(true);
                    observer.disconnect();
                }
            }
        }, { threshold: 0.15 });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    const stagger = staggerIndex !== undefined && staggerIndex !== 0
        ? `calc(var(--stagger-index, 0) * 45ms)`
        : "0ms";
    const totalDelay = delay !== undefined && delay > 0 ? `calc(${stagger} + ${delay}ms)` : stagger;
    const style = {
        ...(staggerIndex !== undefined
            ? { "--stagger-index": String(staggerIndex) }
            : {}),
        transitionDelay: totalDelay,
    };
    return (_jsx("div", { ref: hostRef, className: `sig-motion-reveal sig-motion-reveal--${variant}${className !== undefined ? ` ${className}` : ""}`, "data-in": revealed ? "true" : undefined, style: style, children: children }));
}
export function KineticSurface({ accentToken = "--sig-cyan", className, children, }) {
    const hostRef = useRef(null);
    const frameRef = useRef(null);
    const pointRef = useRef(null);
    // THE PAINT — one rAF callback applies the latest pointer position as
    // custom properties. Coalesced: pointermove fires per-pixel, the
    // paint runs per-frame.
    const paint = useCallback(() => {
        frameRef.current = null;
        const el = hostRef.current;
        const point = pointRef.current;
        if (el === null || point === null)
            return;
        el.style.setProperty("--ptr-x", `${point.x}px`);
        el.style.setProperty("--ptr-y", `${point.y}px`);
    }, []);
    const handlePointerMove = useCallback((event) => {
        const el = hostRef.current;
        if (el === null)
            return;
        const rect = el.getBoundingClientRect();
        pointRef.current = {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
        };
        if (frameRef.current === null) {
            frameRef.current = requestAnimationFrame(paint);
        }
    }, [paint]);
    useEffect(() => {
        return () => {
            if (frameRef.current !== null)
                cancelAnimationFrame(frameRef.current);
            frameRef.current = null;
        };
    }, []);
    return (_jsx("div", { ref: hostRef, className: className !== undefined ? `sig-kinetic-surface ${className}` : "sig-kinetic-surface", style: { "--sig-kinetic-accent": `var(${accentToken})` }, onPointerMove: handlePointerMove, children: children }));
}
/* ==========================================================================
   THE GPU ESCAPE HATCH — src/motion/gpuMotion.ts, re-exported (4.2.0
   Chunk 2). CSS is the motion system (css/layers/motion-primitives.css);
   these are the sanctioned escape hatches for springs from live values,
   FLIP between measured boxes, imperative one-shots, and (4.2.1) the
   springDrive damped-spring driver writing --sig-x/--sig-y/--sig-scale
   (capability export — no in-tree consumer by doctrine). The
   prefersReducedMotion probe is force-aware; animateGPU enforces the
   GPU-only keyframe treaty (TypeError otherwise) with CSS.supports
   easing validation; flip() is the transform-only First→Last player;
   spring() rides --sig-ease-spring (the bezier fallback mirrored in
   gpuMotion.ts is pin-parity-checked by sg-motion-tokenparity). No
   choreography/stagger here — the cascade owns it.
   ========================================================================== */
export { prefersReducedMotion, animateGPU, flip, spring, springDrive, } from "../src/motion/gpuMotion.js";
/* ==========================================================================
   3.9.0 THE COLORFUL KINETIC SUITE — four primitives join the engine,
   same treaty (ONLY transform/opacity/clip-path/registered custom
   properties animate — never box-shadow; the aurora beam is a conic
   ANGLE, not a shadow):

   <AuroraBorderCard> — the rotating conic border beam. css/motion.css
     REGISTERS --sig-beam-angle (CSS @property, syntax "<angle>") so
     the keyframe rotation interpolates; the card's ::before is a
     conic-gradient cycling the accent tokens, mask-composited to a 2px
     border ring (the standard border-beam technique). trigger "hover"
     (default) runs the spin on hover; "always" runs it constantly.
     Fallback: engines without @property keep a static 4-color conic
     border (unregistered angles cannot interpolate — the ring just
     doesn't rotate). Reduced motion: static ring.

   <TiltSurface> — the 3D pointer tilt. perspective(600px)
     rotateX/rotateY (± tilt deg, default 4) tracking the pointer via
     the SAME rAF-throttled --ptr-x/--ptr-y math as the KineticSurface
     sheen, extended with --tilt-x/--tilt-y; the sheen rides along.
     Reduced motion: the sheen stays (opacity-only), the tilt stands
     down — the JS probe skips the tilt writes and css pins
     transform: none.

   <StatusBeacon> — the pulsing ring beacon. One span (the dot) whose
     ::after ring scales 1 → 2.2 and fades in the status color —
     the classic ping, transform/opacity only. Reduced motion: a
     static dot (the ping ring never renders).

   <WaveformBars> — the spring-animated equalizer. N bars (default 12)
     with per-bar animation-delay (calc(--bar-i × 90ms)) riding
     --ease-spring-snappy; heights come from the data array
     (normalized) or a deterministic pseudo-random curve (golden-angle
     sine — same input, same bars, no Math.random). Reduced motion:
     static mid-height bars.

   Pruning: AuroraBorderCard is one div + one ::before (css-owned);
   TiltSurface one div + the shared sheen ::after; StatusBeacon one
   span + one ::after; WaveformBars one wrapper div + exactly bars
   spans. Zero hex, zero shadows, tokens only.
   ========================================================================== */
/** The aurora default — a four-token chromatic cycle (fill accents). */
const AURORA_DEFAULT_TOKENS = [
    "--sig-cyan",
    "--sig-orchid",
    "--sig-mint",
    "--sig-cobalt",
];
/**
 * `<AuroraBorderCard>` — the rotating conic border beam.
 *
 * ONE `<div class="sig-aurora-card">` whose ::before (css/motion.css)
 * paints a conic-gradient cycling `accentTokens` around a registered
 * `--sig-beam-angle`, masked to a 2px border ring. NO box-shadow is
 * ever animated — the beam is a rotating ANGLE on a gradient, the e1
 * treaty's registered-custom-property clause in its purest form.
 *
 * @example
 * ```tsx
 * <AuroraBorderCard trigger="always" accentTokens={["--sig-cyan", "--sig-magenta"]}>
 *   <p>The beam never sleeps.</p>
 * </AuroraBorderCard>
 * ```
 */
export function AuroraBorderCard({ accentTokens = AURORA_DEFAULT_TOKENS, trigger = "hover", className, children, }) {
    const tokens = accentTokens.length >= 2 ? accentTokens : AURORA_DEFAULT_TOKENS;
    const vars = {
        "--sig-aurora-1": `var(${tokens[0]})`,
        "--sig-aurora-2": `var(${tokens[1]})`,
        "--sig-aurora-3": `var(${tokens[Math.min(2, tokens.length - 1)]})`,
        "--sig-aurora-4": `var(${tokens[Math.min(3, tokens.length - 1)]})`,
    };
    return (_jsx("div", { className: className !== undefined ? `sig-aurora-card ${className}` : "sig-aurora-card", "data-trigger": trigger, style: vars, children: children }));
}
/**
 * `<TiltSurface>` — the 3D pointer tilt + the chromatic sheen.
 *
 * ONE `<div class="sig-tilt-surface sig-kinetic-surface">` — the
 * KineticSurface class rides along so the sheen ::after and its
 * --ptr-x/--ptr-y plumbing are shared verbatim. The tilt writes
 * --tilt-x/--tilt-y (degrees, clamped to ±`tilt`) through the same
 * rAF-throttled setter; css/motion.css transforms
 * `perspective(600px) rotateX(var(--tilt-y)) rotateY(var(--tilt-x))`.
 * Reduced motion ([data-sig-motion="reduced"] ancestor or the OS
 * setting): the tilt writes stop AND css pins transform: none — the
 * sheen stays (opacity is its only animation).
 *
 * @example
 * ```tsx
 * <TiltSurface tilt={6} accentToken="--sig-rose-glow">
 *   <p>Tilt with the cursor.</p>
 * </TiltSurface>
 * ```
 */
export function TiltSurface({ tilt = 4, accentToken = "--sig-cyan", className, children, }) {
    const hostRef = useRef(null);
    const frameRef = useRef(null);
    const pointRef = useRef(null);
    // THE PAINT — one rAF callback: the sheen coordinates + the tilt
    // angles, coalesced to one custom-property write set per frame.
    const paint = useCallback(() => {
        frameRef.current = null;
        const el = hostRef.current;
        const point = pointRef.current;
        if (el === null || point === null)
            return;
        el.style.setProperty("--ptr-x", `${point.x}px`);
        el.style.setProperty("--ptr-y", `${point.y}px`);
        // THE STILLNESS PROBE runs at paint time: a reduced-motion flip
        // mid-hover stands the tilt down without a re-render.
        const still = prefersInstantMotion(el);
        const maxDeg = still ? 0 : tilt;
        const nx = point.x / Math.max(el.clientWidth, 1) - 0.5; // -0.5..0.5
        const ny = point.y / Math.max(el.clientHeight, 1) - 0.5;
        el.style.setProperty("--tilt-x", `${(nx * 2 * maxDeg).toFixed(2)}deg`);
        el.style.setProperty("--tilt-y", `${(-ny * 2 * maxDeg).toFixed(2)}deg`);
    }, [tilt]);
    const handlePointerMove = useCallback((event) => {
        const el = hostRef.current;
        if (el === null)
            return;
        const rect = el.getBoundingClientRect();
        pointRef.current = {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
        };
        if (frameRef.current === null) {
            frameRef.current = requestAnimationFrame(paint);
        }
    }, [paint]);
    const handlePointerLeave = useCallback(() => {
        const el = hostRef.current;
        pointRef.current = null;
        if (frameRef.current !== null) {
            cancelAnimationFrame(frameRef.current);
            frameRef.current = null;
        }
        if (el === null)
            return;
        el.style.setProperty("--tilt-x", "0deg");
        el.style.setProperty("--tilt-y", "0deg");
    }, []);
    useEffect(() => {
        return () => {
            if (frameRef.current !== null)
                cancelAnimationFrame(frameRef.current);
            frameRef.current = null;
        };
    }, []);
    return (_jsx("div", { ref: hostRef, className: className !== undefined
            ? `sig-tilt-surface sig-kinetic-surface ${className}`
            : "sig-tilt-surface sig-kinetic-surface", style: { "--sig-kinetic-accent": `var(${accentToken})` }, onPointerMove: handlePointerMove, onPointerLeave: handlePointerLeave, children: children }));
}
/**
 * `<StatusBeacon>` — the pulsing ring beacon.
 *
 * ONE `<span class="sig-beacon" role="status">` — the dot in
 * `var(colorToken)`; the ::after ring (css/motion.css) scales 1 → 2.2
 * and fades — the classic ping, transform/opacity only (the e1
 * treaty). Reduced motion: the ping never renders — a static dot.
 *
 * @example
 * ```tsx
 * <StatusBeacon status="live" colorToken="--sig-green" />
 * <StatusBeacon status="syncing" colorToken="--sig-azure" size={12} label="Stream syncing" />
 * ```
 */
export function StatusBeacon({ status, colorToken, size = 8, label, }) {
    return (_jsx("span", { className: "sig-beacon", role: "status", "data-status": status, "aria-label": label ?? `Status: ${status}`, style: {
            "--sig-beacon-color": `var(${colorToken})`,
            "--sig-beacon-size": `${size}px`,
        } }));
}
/**
 * `<WaveformBars>` — the spring-animated equalizer.
 *
 * ONE `<div class="sig-waveform" role="img">` holding EXACTLY `bars`
 * `<span class="sig-waveform__bar">`s. Each bar carries --bar-h (the
 * normalized height) and --bar-i (its index); css/motion.css bounces
 * them on --ease-spring-snappy with a per-bar delay
 * (calc(var(--bar-i) × 90ms)) when `active`. Deterministic heights:
 * the omitted-data curve is `0.3 + 0.7·|sin(i·2.399 + 1.2)|` — the
 * golden-angle spread, stable across renders.
 *
 * @example
 * ```tsx
 * <WaveformBars bars={16} colorToken="--sig-mint" label="Stream level" />
 * <WaveformBars data={[0.2, 0.9, 0.4, 0.7]} active={false} />
 * ```
 */
export function WaveformBars({ data, bars = 12, active = true, colorToken = "--sig-cyan", label = "Waveform", }) {
    const heights = waveHeights(data, bars);
    return (_jsx("div", { className: active ? "sig-waveform is-active" : "sig-waveform", role: "img", "aria-label": label, style: { "--sig-wave-color": `var(${colorToken})` }, children: heights.map((height, index) => (_jsx("span", { className: "sig-waveform__bar", style: { "--bar-h": height.toFixed(2), "--bar-i": String(index) } }, index))) }));
}
/** The deterministic heights — data normalized, or the golden-angle curve. */
function waveHeights(data, bars) {
    if (data !== undefined && data.length > 0) {
        const max = Math.max(...data, 0.0001);
        return data.map((value) => Math.min(1, Math.max(0.08, value / max)));
    }
    const count = Math.max(1, bars);
    const heights = [];
    for (let i = 0; i < count; i += 1) {
        heights.push(0.3 + 0.7 * Math.abs(Math.sin(i * 2.399 + 1.2)));
    }
    return heights;
}
/**
 * `useFlipIndicator(activeSelector)` — the FLIP gliding-underline hook.
 *
 * Runs placement on EVERY commit (no dependency array): it measures the
 * element matching `activeSelector` inside the list and no-ops when the
 * box did not move — which is exactly "glide when the active tab/view
 * changes, nothing otherwise". The first placement jumps (no previous
 * box); subsequent changes FLIP. A ResizeObserver on the list recomputes
 * WITHOUT the glide (resize is not navigation). Hidden lists (the 768px
 * bar collapse, w === 0) are skipped entirely.
 *
 * @example
 * ```tsx
 * const { listRef, indicatorRef } = useFlipIndicator('[aria-selected="true"]');
 * return (
 *   <div role="tablist" className="sig-tabs" ref={listRef}>
 *     {tabs.map(...)}
 *     <span aria-hidden="true" className="sig-tabs-indicator" ref={indicatorRef} />
 *   </div>
 * );
 * ```
 */
export function useFlipIndicator(activeSelector) {
    const listRef = useRef(null);
    const indicatorRef = useRef(null);
    const prevBoxRef = useRef(null);
    // MEASURE + INVERT + PLAY, every commit. Placement is a layout read
    // per commit — cheap at nav/tablist scale, and the no-deps form means
    // the hook needs no cooperation from the consumer's state.
    useIsomorphicLayoutEffect(() => {
        const list = listRef.current;
        const el = indicatorRef.current;
        if (list === null || el === null)
            return;
        const active = list.querySelector(activeSelector);
        if (!(active instanceof HTMLElement))
            return;
        const next = { x: active.offsetLeft, w: active.offsetWidth };
        if (next.w === 0)
            return; // collapsed (mobile bar) — nothing to place
        const prev = prevBoxRef.current;
        if (prev === null || (prev.x === next.x && prev.w === next.w)) {
            // FIRST placement (or nothing moved): jump straight to the box.
            el.style.transition = "none";
            el.style.width = `${next.w}px`;
            el.style.transform = `translate3d(${next.x}px, 0, 0)`;
            void el.offsetWidth; // lock before the css transition rule resumes
            el.style.transition = "";
        }
        else {
            // FLIP — invert to the previous box, then play to the new one.
            el.style.transition = "none";
            el.style.width = `${next.w}px`;
            el.style.transform = `translate3d(${prev.x}px, 0, 0) scaleX(${prev.w / next.w})`;
            void el.offsetWidth; // THE INVERT: lock the old-geometry frame
            el.style.transition = ""; // THE PLAY: the css glide takes over
            el.style.transform = `translate3d(${next.x}px, 0, 0)`;
        }
        prevBoxRef.current = next;
    });
    // Resize recompute — jump, never glide (a breakpoint collapse is not
    // a navigation the visitor should see fly).
    useEffect(() => {
        const list = listRef.current;
        const el = indicatorRef.current;
        if (list === null || el === null || typeof ResizeObserver === "undefined") {
            return undefined;
        }
        const observer = new ResizeObserver(() => {
            const active = list.querySelector(activeSelector);
            if (!(active instanceof HTMLElement))
                return;
            const next = { x: active.offsetLeft, w: active.offsetWidth };
            if (next.w === 0)
                return;
            el.style.transition = "none";
            el.style.width = `${next.w}px`;
            el.style.transform = `translate3d(${next.x}px, 0, 0)`;
            void el.offsetWidth;
            el.style.transition = "";
            prevBoxRef.current = next;
        });
        observer.observe(list);
        return () => observer.disconnect();
    }, [activeSelector]);
    return { listRef, indicatorRef };
}
