import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Copy, Lock, Pause, Play, RotateCcw, Unlock } from "lucide-react";
import { useSignatureV2 } from "../engine/SignatureV2Context";
import { MOTION_SCALES } from "../engine/tokens";
import type { MotionScale } from "../engine/tokens";
import { SigButton } from "../components/ui/SigButton";
import { SigIconSwap } from "../components/ui/SigIconSwap";

interface RaceLane {
  id: string;
  label: string;
  spec: string;
  durationSec: number;
  kind: "spring" | "css-linear";
  colorVar: string;
}

const RACE_LANES: ReadonlyArray<RaceLane> = [
  {
    id: "swap",
    label: "Micro swap",
    spec: "spring, 0.30s, bounce 0",
    durationSec: 0.3,
    kind: "spring",
    colorVar: "var(--color-cake-primary)",
  },
  {
    id: "tab",
    label: "Tab glide",
    spec: "spring, 0.40s, bounce 0",
    durationSec: 0.4,
    kind: "spring",
    colorVar: "var(--color-cake-secondary)",
  },
  {
    id: "drawer",
    label: "Panel settle",
    spec: "spring, 0.45s, bounce 0",
    durationSec: 0.45,
    kind: "spring",
    colorVar: "var(--sig-cobalt)",
  },
  {
    id: "css-lin",
    label: "CSS linear()",
    spec: "linear(), 0.38s, native",
    durationSec: 0.38,
    kind: "css-linear",
    colorVar: "var(--sig-mint)",
  },
];

const STAGGER_ITEMS = [
  { id: "a", title: "Token layer", desc: "CSS custom properties hold semantic colors and radii." },
  { id: "b", title: "Spring layer", desc: "Zero-bounce springs settle cleanly without wobbling." },
  { id: "c", title: "Exit layer", desc: "Exits leave in 150ms with a short -12px shift." },
];

export function MotionLabV2View() {
  const { state, setMotionMode, setMotionScale } = useSignatureV2();
  const reduced = useReducedMotion();

  const [launched, setLaunched] = useState(false);
  const [raceRunId, setRaceRunId] = useState(0);

  // Icon cross-fade states
  const [copiedDemo, setCopiedDemo] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [locked, setLocked] = useState(true);

  // Measured height accordion (ResizeObserver on inner wrapper, never height: "auto")
  const [accOpen, setAccOpen] = useState(true);
  const [accExtra, setAccExtra] = useState(false);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [measuredHeight, setMeasuredHeight] = useState(112);

  // Staggered enter / short exit
  const [listVisible, setListVisible] = useState(true);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setMeasuredHeight(Math.ceil(entry.contentRect.height));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isReduced = state.motionMode === "reduced" || Boolean(reduced);
  const dilation = isReduced ? 0.001 : 1 / state.motionScale;
  const formatScaledMs = (baseMs: number) =>
    isReduced ? "1ms" : `${Math.round(baseMs * dilation)}ms`;

  const replayRace = () => {
    setLaunched(false);
    setRaceRunId((n) => n + 1);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setLaunched(true);
      });
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Motion & physics lab
          </h1>
          <p className="mt-2 text-base text-ink-muted">
            Zero-bounce springs, measured-height accordions, contextual icon swaps, and true time dilation so you can inspect every frame.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {MOTION_SCALES.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={state.motionScale === m.value}
              onClick={() => setMotionScale(m.value as MotionScale)}
              className={[
                "cursor-pointer rounded-ui border px-3 py-1.5 text-xs font-medium",
                "transition-[background-color,border-color,color] duration-150 ease-out",
                state.motionScale === m.value
                  ? "border-accent bg-accent text-on-accent"
                  : "border-hairline bg-surface text-ink hover:border-hairline-strong",
              ].join(" ")}
            >
              {m.label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={state.motionMode === "reduced"}
            onClick={() =>
              setMotionMode(state.motionMode === "reduced" ? "live" : "reduced")
            }
            className={[
              "cursor-pointer rounded-ui border px-3 py-1.5 text-xs font-medium",
              "transition-[background-color,border-color,color] duration-150 ease-out",
              state.motionMode === "reduced"
                ? "border-accent-alt bg-accent-alt text-on-accent"
                : "border-hairline bg-surface text-ink",
            ].join(" ")}
          >
            {state.motionMode === "reduced" ? "Reduced: ON" : "Reduced: OFF"}
          </button>
        </div>
      </div>

      {/* Zero-bounce spring race */}
      <section className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink-bright">Zero-bounce spring race</h2>
            <p className="text-sm text-ink-muted">
              Every spring runs with bounce set to 0 at {state.motionScale}x speed ({dilation.toFixed(isReduced ? 3 : 0)}x duration, 150ms token resolves to {formatScaledMs(150)}).
            </p>
          </div>
          <SigButton variant="primary" size="sm" onClick={replayRace}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Replay race
          </SigButton>
        </div>

        <div className="flex flex-col gap-3">
          {RACE_LANES.map((lane) => {
            const effDuration = Math.max(0.001, lane.durationSec * dilation);
            return (
              <div
                key={`${lane.id}-${raceRunId}`}
                className="grid grid-cols-1 items-center gap-3 rounded-ui border border-hairline bg-canvas px-4 py-3 sm:grid-cols-[170px_minmax(0,1fr)_165px]"
              >
                <span className="text-sm font-medium text-ink-bright">{lane.label}</span>
                <div className="relative h-8 overflow-hidden rounded-ui bg-inset">
                  <div
                    className="pointer-events-none absolute top-0 right-10 bottom-0 w-px bg-hairline-strong"
                    aria-hidden="true"
                  />
                  {lane.kind === "spring" ? (
                    <motion.div
                      initial={false}
                      animate={{ x: launched ? "calc(100% - 40px)" : "0px" }}
                      transition={
                        isReduced
                          ? { duration: 0.001 }
                          : { type: "spring", duration: effDuration, bounce: 0 }
                      }
                      className="flex h-8 w-full items-center px-1"
                    >
                      <span
                        className="h-6 w-8 rounded-ui"
                        style={{ backgroundColor: lane.colorVar }}
                        aria-hidden="true"
                      />
                    </motion.div>
                  ) : (
                    <div
                      className="flex h-8 w-full items-center px-1"
                      style={{
                        transform: launched ? "translateX(calc(100% - 40px))" : "translateX(0px)",
                        transitionProperty: "transform",
                        transitionDuration: `${isReduced ? 1 : Math.round(effDuration * 1000)}ms`,
                        transitionTimingFunction: "var(--sig-ease-spring)",
                      }}
                    >
                      <span
                        className="h-6 w-8 rounded-ui"
                        style={{ backgroundColor: lane.colorVar }}
                        aria-hidden="true"
                      />
                    </div>
                  )}
                </div>
                <span className="font-mono text-xs text-ink-muted sm:text-right">{lane.spec}</span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Contextual Icon Cross-Fade */}
        <section className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad">
          <div>
            <h2 className="text-lg font-semibold text-ink-bright">Contextual icon cross-fade</h2>
            <p className="text-sm text-ink-muted">
              Swaps scale from 0.25 to 1, opacity from 0 to 1, and blur from 4px to 0px. Branches to opacity-only under reduced motion.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <SigButton variant="secondary" onClick={() => setCopiedDemo((v) => !v)}>
              <SigIconSwap iconKey={copiedDemo ? "copied" : "copy"}>
                {copiedDemo ? (
                  <Check className="h-4 w-4 text-accent-alt" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
              </SigIconSwap>
              <span>{copiedDemo ? "Copied" : "Copy token"}</span>
            </SigButton>
            <SigButton variant="secondary" onClick={() => setPlaying((v) => !v)}>
              <SigIconSwap iconKey={playing ? "pause" : "play"}>
                {playing ? (
                  <Pause className="h-4 w-4 text-accent" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </SigIconSwap>
              <span>{playing ? "Pause" : "Play"}</span>
            </SigButton>
            <SigButton variant="secondary" onClick={() => setLocked((v) => !v)}>
              <SigIconSwap iconKey={locked ? "lock" : "unlock"}>
                {locked ? (
                  <Lock className="h-4 w-4 text-sig-citron" aria-hidden="true" />
                ) : (
                  <Unlock className="h-4 w-4 text-sig-mint" aria-hidden="true" />
                )}
              </SigIconSwap>
              <span>{locked ? "Locked" : "Unlocked"}</span>
            </SigButton>
          </div>
        </section>

        {/* GPU-Only Grid-Rows Drawer with Live ResizeObserver Readout */}
        <section className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-ink-bright">Treaty-compliant grid drawer</h2>
              <p className="text-sm text-ink-muted">
                Expands via grid-template-rows (zero height animation) with ResizeObserver readout ({accOpen ? measuredHeight : 0}px visible, {measuredHeight}px content).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <SigButton variant="ghost" size="sm" onClick={() => setAccExtra((e) => !e)}>
                {accExtra ? "Less text" : "More text"}
              </SigButton>
              <SigButton
                variant="secondary"
                size="sm"
                aria-expanded={accOpen}
                aria-controls="motion-measured-drawer"
                onClick={() => setAccOpen((o) => !o)}
              >
                <ChevronDown
                  className="h-4 w-4 transition-[transform] duration-200 ease-out"
                  style={{ transform: accOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                  aria-hidden="true"
                />
                <span>{accOpen ? "Collapse" : "Expand"}</span>
              </SigButton>
            </div>
          </div>

          <div
            id="motion-measured-drawer"
            data-open={accOpen ? "true" : "false"}
            aria-hidden={!accOpen}
            className="sig-drawer rounded-ui border border-hairline bg-canvas"
          >
            <div className="sig-drawer-inner">
              <div ref={innerRef} className="p-4 text-sm leading-relaxed text-ink">
                <p>
                  Instead of animating layout height, the drawer opens via CSS grid-template-rows (0fr to 1fr) and opacity, while ResizeObserver reports live inner pixel height.
                </p>
                {accExtra && (
                  <p className="mt-3 text-ink-muted">
                    Toggling extra text changes the inner height dynamically, and the grid track smoothly accommodates the content without violating the GPU-only motion treaty.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Staggered Enter vs Short Exit */}
      <section className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink-bright">
              Staggered enter (100ms) vs short exit (150ms)
            </h2>
            <p className="text-sm text-ink-muted">
              Entrances stage semantic chunks 100ms apart over 300ms ease-out. Exits leave faster at 150ms with a -12px vertical shift.
            </p>
          </div>
          <SigButton variant="secondary" size="sm" onClick={() => setListVisible((v) => !v)}>
            {listVisible ? "Trigger exit" : "Replay enter"}
          </SigButton>
        </div>

        <div className="grid min-h-[104px] grid-cols-1 gap-3 md:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {listVisible &&
              STAGGER_ITEMS.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={
                    isReduced ? { opacity: 0 } : { opacity: 0, y: 12, filter: "blur(4px)" }
                  }
                  animate={
                    isReduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }
                  }
                  exit={
                    isReduced
                      ? { opacity: 0, transition: { duration: 0.001 } }
                      : {
                          opacity: 0,
                          y: -12,
                          filter: "blur(4px)",
                          transition: { duration: 0.15 * dilation, ease: [0.22, 1, 0.36, 1] },
                        }
                  }
                  transition={{
                    duration: isReduced ? 0.001 : 0.3 * dilation,
                    delay: isReduced ? 0 : idx * 0.1 * dilation,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="rounded-ui border border-hairline bg-canvas p-4"
                >
                  <h3 className="text-sm font-semibold text-ink-bright">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{item.desc}</p>
                </motion.div>
              ))}
          </AnimatePresence>
        </div>
      </section>

      {/* Motion Treaty Summary & Dilated Timings */}
      <section className="rounded-card border border-hairline bg-surface p-5">
        <h2 className="text-sm font-semibold text-ink-bright">Active motion treaty</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 text-sm text-ink-muted sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-ui bg-canvas p-3">
            <div className="font-medium text-ink-bright">Allowed properties</div>
            <div className="mt-1 font-mono text-xs">transform, opacity, filter, clip-path</div>
          </div>
          <div className="rounded-ui bg-canvas p-3">
            <div className="font-medium text-ink-bright">Banned patterns</div>
            <div className="mt-1 font-mono text-xs">transition: all, height, box-shadow</div>
          </div>
          <div className="rounded-ui bg-canvas p-3">
            <div className="font-medium text-ink-bright">Scaled durations</div>
            <div className="mt-1 font-mono text-xs tabular-nums">
              fast {formatScaledMs(150)} / enter {formatScaledMs(300)} / panel {formatScaledMs(450)}
            </div>
          </div>
          <div className="rounded-ui bg-canvas p-3">
            <div className="font-medium text-ink-bright">Flavor switching</div>
            <div className="mt-1 font-mono text-xs">1-frame transition suppression</div>
          </div>
        </div>
      </section>
    </div>
  );
}
