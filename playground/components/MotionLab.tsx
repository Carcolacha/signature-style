/**
 * MotionLab — KINETIC PLAYGROUND v2 (4.3.0).
 *
 * Six interactive showcases wired to the package's kinetic tokens,
 * springDrive() rAF physics engine, and auto-FORCE OS reduced-motion
 * bypass so animations stay alive even on Windows desktops with
 * animation effects disabled.
 *
 * All motion is strictly GPU-only (transform, opacity, clip-path,
 * registered --sig-* custom properties) and deterministic.
 */
import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import {
  AnimatedNumber,
  AreaChart,
  AuroraBorderCard,
  Button,
  KineticSurface,
  StatRing,
  StatusBeacon,
  Tabs,
  TiltSurface,
  WaveformBars,
  springDrive,
} from "@carcolacha/signature-style/react";
import { PatternFrame } from "./PatternFrame.js";
import { MOTION_SNIPPETS } from "../motion-snippets.js";
import { SET_NAMES } from "../snippets.js";

/** The six frame ids — the Play registry + the testids key on these. */
const FRAME_IDS = ["01", "02", "03", "04", "05", "06"] as const;
type FrameId = (typeof FRAME_IDS)[number];

type SpeedMode = "normal" | "slow" | "fast";
type WaveMode = "wave" | "flip" | "pop" | "clip";

/** One per-frame Play button — bumps THAT frame's remount key. */
function PlayEffectButton({ frame, label, onPlay }: { frame: FrameId; label: string; onPlay: (frame: FrameId) => void }): ReactNode {
  return (
    <Button
      size="sm"
      variant="secondary"
      leftIcon="Play"
      data-testid={`motion-play-${frame}`}
      onClick={() => onPlay(frame)}
    >
      {label}
    </Button>
  );
}

/** The stagger wave's six tiles — token-tinted, content-labeled. */
const WAVE_TILES: Array<{ label: string; token: string; glyph: string }> = [
  { label: "Signal", token: "--sig-cyan", glyph: "◆" },
  { label: "Flux", token: "--sig-violet-glow", glyph: "▲" },
  { label: "Pulse", token: "--sig-rose-glow", glyph: "●" },
  { label: "Grow", token: "--sig-mint", glyph: "■" },
  { label: "Sunny", token: "--sig-citron", glyph: "★" },
  { label: "Dream", token: "--sig-lavender", glyph: "✦" },
];

const WAVE_MODES: Array<{ id: WaveMode; label: string }> = [
  { id: "wave", label: "Wave Rise" },
  { id: "flip", label: "3D Flip" },
  { id: "pop", label: "Elastic Pop" },
  { id: "clip", label: "Shutter Clip" },
];

/** The sheen trio — accent token + caption (inside the aurora frame). */
const SHEEN_CARDS: Array<{ title: string; copy: string; token: string }> = [
  {
    title: "Cyan sheen",
    copy: "Move the cursor across the card — the 240px sheen tracks it live.",
    token: "--sig-cyan",
  },
  {
    title: "Violet sheen",
    copy: "The position repaints per frame; only the fade is a transition.",
    token: "--sig-violet-glow",
  },
  {
    title: "Rose sheen",
    copy: "Paint stays local to the pseudo-element — layout never reflows.",
    token: "--sig-rose-glow",
  },
];

/** Spring physics presets for the interactive springDrive() arena. */
const SPRING_PRESETS: Array<{ id: string; label: string; stiffness: number; damping: number; token: string }> = [
  { id: "bouncy", label: "Bouncy", stiffness: 170, damping: 8, token: "--sig-cyan" },
  { id: "snappy", label: "Snappy", stiffness: 300, damping: 18, token: "--sig-mint" },
  { id: "elastic", label: "Elastic", stiffness: 240, damping: 5, token: "--sig-orchid" },
  { id: "heavy", label: "Heavy", stiffness: 110, damping: 22, token: "--sig-citron" },
];

/** The FLIP tabs' five stops + per-tab stage descriptions. */
const FLIP_TABS = [
  { id: "overview", label: "Overview" },
  { id: "motion", label: "Motion" },
  { id: "tokens", label: "Tokens" },
  { id: "primitives", label: "Primitives" },
  { id: "lab", label: "Lab" },
];

const TAB_COPY: Record<string, { heading: string; detail: string; token: string }> = {
  overview: { heading: "Shared Element Glide", detail: "One indicator measures bounds before and after render, then inverts via transform.", token: "--sig-cyan" },
  motion: { heading: "Composited Physics", detail: "Native linear() springs drive position and scale without touching layout geometry.", token: "--sig-mint" },
  tokens: { heading: "Time-Dilation Dial", detail: "A single --sig-motion-scale variable slows or accelerates every spring on stage.", token: "--sig-orchid" },
  primitives: { heading: "Zero-Dependency Core", detail: "Custom properties, @starting-style, and rAF springDrive run directly on the platform.", token: "--sig-citron" },
  lab: { heading: "Interactive Proving Ground", detail: "Click tabs, cycle automatically, or flip the 3D card below to inspect live states.", token: "--sig-rose-glow" },
};

/** The equalizer's three rows — one --sig-* voice per row. */
const EQ_ROWS: Array<{ label: string; token: string; bars: number }> = [
  { label: "Bass", token: "--sig-cyan", bars: 14 },
  { label: "Mid", token: "--sig-mint", bars: 12 },
  { label: "Air", token: "--sig-orchid", bars: 10 },
];

const EQ_TEMPOS: Array<{ id: string; label: string; scale: number }> = [
  { id: "chill", label: "Chill", scale: 1.5 },
  { id: "pulse", label: "Pulse", scale: 1 },
  { id: "hyper", label: "Hyper", scale: 0.55 },
];

/** The sonar's ring roster — one --sig-* per ring, firing in sequence. */
const SONAR_RINGS: Array<{ token: string; index: number }> = [
  { token: "--sig-cyan", index: 0 },
  { token: "--sig-orchid", index: 1 },
  { token: "--sig-mint", index: 2 },
];

/** The spike roster — fixed, deterministic (no Math.random). */
const SPIKE_VALUES = [1840, 2210, 1975, 2560, 2130] as const;
const RATING_SEED = 1280;
const RING_SEED = 24;
const SERIES_SEED: number[] = [128, 132, 129, 136, 141, 138, 145, 149, 144, 152, 158, 154];

/**
 * Isolated Showcase 03 — owns Auto-Race & springDrive() arena state so
 * 2.6s race ticks never re-render the rest of MotionLabView.
 */
const SpringDetentsShowcase = memo(function SpringDetentsShowcase({
  frameKey,
  speedMode,
  reduced,
  onManualPlay,
}: {
  frameKey: number;
  speedMode: SpeedMode;
  reduced: boolean;
  onManualPlay: (frame: FrameId) => void;
}) {
  const [autoRace, setAutoRace] = useState(true);
  const [raceTick, setRaceTick] = useState(0);
  useEffect(() => {
    if (!autoRace || reduced) return undefined;
    const ms = speedMode === "slow" ? 5200 : speedMode === "fast" ? 1400 : 2600;
    const id = window.setInterval(() => setRaceTick((t) => t + 1), ms);
    return () => window.clearInterval(id);
  }, [autoRace, reduced, speedMode]);

  const [presetId, setPresetId] = useState<string>("bouncy");
  const [targetPos, setTargetPos] = useState<{ x: number; y: number }>({ x: 140, y: 72 });
  const orbRef = useRef<HTMLDivElement | null>(null);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const cancelSpringRef = useRef<(() => void) | null>(null);
  const scaleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const el = orbRef.current;
    if (el !== null) {
      el.style.setProperty("--sig-x", `${targetPos.x}px`);
      el.style.setProperty("--sig-y", `${targetPos.y}px`);
      el.style.setProperty("--sig-scale", "1");
    }
    return () => {
      if (cancelSpringRef.current !== null) cancelSpringRef.current();
      if (scaleTimerRef.current !== null) window.clearTimeout(scaleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!reduced) return;
    if (cancelSpringRef.current !== null) {
      cancelSpringRef.current();
      cancelSpringRef.current = null;
    }
    if (scaleTimerRef.current !== null) {
      window.clearTimeout(scaleTimerRef.current);
      scaleTimerRef.current = null;
    }
    if (orbRef.current !== null) {
      orbRef.current.style.setProperty("--sig-scale", "1");
    }
  }, [reduced]);

  const launchOrbTo = useCallback(
    (x: number, y: number, overridePresetId?: string) => {
      const el = orbRef.current;
      if (el === null) return;
      const activePreset = SPRING_PRESETS.find((p) => p.id === (overridePresetId ?? presetId)) ?? SPRING_PRESETS[0];
      setTargetPos({ x, y });
      if (cancelSpringRef.current !== null) cancelSpringRef.current();
      if (scaleTimerRef.current !== null) window.clearTimeout(scaleTimerRef.current);
      cancelSpringRef.current = springDrive(
        el,
        { x, y, scale: 1.18 },
        { stiffness: activePreset.stiffness, damping: activePreset.damping },
      );
      if (!reduced) {
        scaleTimerRef.current = window.setTimeout(() => {
          scaleTimerRef.current = null;
          if (orbRef.current !== null) {
            cancelSpringRef.current = springDrive(
              orbRef.current,
              { x, y, scale: 1 },
              { stiffness: activePreset.stiffness, damping: activePreset.damping },
            );
          }
        }, 220);
      } else {
        el.style.setProperty("--sig-scale", "1");
      }
    },
    [presetId, reduced],
  );

  const handleArenaPointer = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const arena = arenaRef.current;
      if (arena === null) return;
      const rect = arena.getBoundingClientRect();
      const clampedX = Math.max(24, Math.min(rect.width - 24, e.clientX - rect.left));
      const clampedY = Math.max(24, Math.min(rect.height - 24, e.clientY - rect.top));
      launchOrbTo(Math.round(clampedX), Math.round(clampedY));
    },
    [launchOrbTo],
  );

  const activePresetObj = SPRING_PRESETS.find((p) => p.id === presetId) ?? SPRING_PRESETS[0];

  return (
    <PatternFrame
      setId="08"
      setName={SET_NAMES["08"]}
      componentName="Tactile Spring Detents"
      snippet={MOTION_SNIPPETS.SpringPucks}
      note="Three linear() springs race continuously across the track past the dashed finish marker. Below, click anywhere inside the Physics Arena to retarget the springDrive() orb mid-flight with preserved velocity."
    >
      <div className="motion-lab__frame-tools" data-testid="motion-tools-03">
        <Button
          size="sm"
          variant={autoRace ? "primary" : "secondary"}
          leftIcon={autoRace ? "Pause" : "Repeat"}
          onClick={() => setAutoRace((v) => !v)}
        >
          {autoRace ? "Auto-Race On" : "Auto-Race Off"}
        </Button>
        <PlayEffectButton frame="03" label="Trigger Spring" onPlay={onManualPlay} />
      </div>
      <div key={`${frameKey}-${raceTick}`} data-testid="motion-detents">
        <div className="sig-lab-track" data-testid="motion-pucks">
          <div className="sig-lab-track__lane">
            <span
              className="sig-lab-puck"
              style={{
                "--puck-ease": "var(--ease-spring-snappy, cubic-bezier(0.34, 1.56, 0.64, 1))",
                "--puck-ink": "var(--sig-cyan)",
              } as CSSProperties}
            >
              Snappy
            </span>
          </div>
          <div className="sig-lab-track__lane">
            <span
              className="sig-lab-puck"
              style={{
                "--puck-ease": "var(--ease-spring-gentle, cubic-bezier(0.25, 1.25, 0.45, 1))",
                "--puck-ink": "var(--sig-orchid)",
              } as CSSProperties}
            >
              Gentle
            </span>
          </div>
          <div className="sig-lab-track__lane">
            <span
              className="sig-lab-puck"
              style={{
                "--puck-ease": "var(--ease-kinetic-out, cubic-bezier(0.16, 1, 0.3, 1))",
                "--puck-ink": "var(--sig-mint)",
              } as CSSProperties}
            >
              Kinetic Out
            </span>
          </div>
        </div>
        <p className="motion-lab__flip-copy">
          Three springs, same 950ms — compare snappy overshoot, gentle harmonic settle, and kinetic deceleration.
        </p>
      </div>
      <div className="motion-lab__arena-wrap">
        <div className="motion-lab__presets" role="group" aria-label="Spring physics presets">
          <span className="motion-lab__seg-label">springDrive()</span>
          {SPRING_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="motion-lab__seg-btn"
              aria-pressed={presetId === p.id}
              onClick={() => {
                setPresetId(p.id);
                const nextX = targetPos.x > 180 ? 72 : 240;
                const nextY = targetPos.y > 75 ? 46 : 96;
                launchOrbTo(nextX, nextY, p.id);
              }}
            >
              {p.label}
            </button>
          ))}
          <span className="motion-lab__metric-note">
            k={activePresetObj.stiffness} c={activePresetObj.damping}
          </span>
        </div>
        <div
          ref={arenaRef}
          className="motion-lab__arena"
          data-testid="motion-arena"
          role="button"
          tabIndex={0}
          aria-label="Click anywhere in the arena to retarget mid-flight and launch the damped spring orb"
          onPointerDown={handleArenaPointer}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              launchOrbTo(targetPos.x > 180 ? 80 : 260, targetPos.y > 75 ? 48 : 96);
            }
          }}
        >
          <span
            className="motion-lab__target"
            style={{
              transform: `translate3d(${targetPos.x}px, ${targetPos.y}px, 0) translate3d(-50%, -50%, 0)`,
            }}
          />
          <div
            ref={orbRef}
            className="motion-lab__orb"
            style={{ "--orb-color": `var(${activePresetObj.token})` } as CSSProperties}
          />
          <span className="motion-lab__arena-hint">
            Click anywhere in the arena to retarget mid-flight
          </span>
        </div>
      </div>
    </PatternFrame>
  );
});

/**
 * Isolated Showcase 06 — owns Live Stream spike state so 2.4s telemetry
 * ticks never re-render the other 5 showcases.
 */
const TelemetryShowcase = memo(function TelemetryShowcase({
  frameKey,
  speedMode,
  reduced,
}: {
  frameKey: number;
  speedMode: SpeedMode;
  reduced: boolean;
}) {
  const [rating, setRating] = useState(RATING_SEED);
  const [lastDelta, setLastDelta] = useState(0);
  const [ringPct, setRingPct] = useState(RING_SEED);
  const [series, setSeries] = useState<number[]>(SERIES_SEED);
  const [spikeIndex, setSpikeIndex] = useState(-1);
  const [streaming, setStreaming] = useState(true);

  const simulateSpike = useCallback(() => {
    setSpikeIndex((prev) => {
      const nextIndex = (prev + 1) % SPIKE_VALUES.length;
      const value = SPIKE_VALUES[nextIndex];
      setRating((prevRating) => {
        setLastDelta(value - prevRating);
        return value;
      });
      setRingPct(Math.min(100, RING_SEED + (nextIndex + 1) * 16));
      setSeries((current) => [...current.slice(1), Math.round(value / 12)]);
      return nextIndex;
    });
  }, []);

  useEffect(() => {
    if (!streaming || reduced) return undefined;
    const ms = speedMode === "slow" ? 4800 : speedMode === "fast" ? 1300 : 2400;
    const id = window.setInterval(simulateSpike, ms);
    return () => window.clearInterval(id);
  }, [streaming, reduced, speedMode, simulateSpike]);

  return (
    <PatternFrame
      setId="08"
      setName={SET_NAMES["08"]}
      componentName="Live Telemetry Sweep & Rolling Numbers"
      snippet={MOTION_SNIPPETS.TelemetrySweep}
      note="Live Stream pulses deterministic spikes automatically across the rolling number counter, delta badge, 128px ring arc, and SVG path sweep."
    >
      <div className="motion-lab__frame-tools" data-testid="motion-tools-06">
        <Button
          size="sm"
          variant={streaming ? "primary" : "secondary"}
          leftIcon={streaming ? "Pause" : "Play"}
          onClick={() => setStreaming((v) => !v)}
        >
          {streaming ? "Stream On" : "Stream Paused"}
        </Button>
        <Button
          size="sm"
          variant="primary"
          leftIcon="Zap"
          data-testid="motion-spike"
          onClick={simulateSpike}
        >
          Simulate Spike
        </Button>
      </div>
      <div key={frameKey} data-testid="motion-telemetry">
        <div className="motion-lab__sweep-grid" data-testid="motion-sweep">
          <div className="motion-lab__metric">
            <span className="motion-lab__metric-label">Rating</span>
            <div className="motion-lab__rating-row">
              <span
                key={spikeIndex}
                className="motion-lab__metric-value motion-lab__metric-value--xl sig-lab-spike-pop"
              >
                <AnimatedNumber value={rating} />
              </span>
              {spikeIndex !== -1 && (
                <span
                  key={`delta-${spikeIndex}`}
                  className={lastDelta >= 0 ? "motion-lab__delta motion-lab__delta--up sig-lab-spike-pop" : "motion-lab__delta motion-lab__delta--down sig-lab-spike-pop"}
                >
                  {lastDelta >= 0 ? `+${lastDelta}` : String(lastDelta)}
                </span>
              )}
            </div>
            <span className="motion-lab__metric-note">
              {spikeIndex === -1 ? "baseline — press Simulate Spike" : `spike #${spikeIndex + 1} of ${SPIKE_VALUES.length}`}
            </span>
          </div>
          <div className="motion-lab__metric">
            <span className="motion-lab__metric-label">Momentum</span>
            <StatRing
              value={ringPct}
              colorToken="--sig-mint"
              label="Momentum ratio"
              size="md"
              strokeWidth={8}
            />
          </div>
          <div className="motion-lab__metric motion-lab__metric--wide">
            <span className="motion-lab__metric-label">Rating stream — the sweep re-draws on every spike</span>
            <div key={spikeIndex} className="motion-lab__sweep-chart">
              <AreaChart
                points={series.map((value, index) => ({ label: String(index), value }))}
                colorToken="--sig-cyan"
                label="Rating stream"
                height={160}
              />
            </div>
          </div>
        </div>
      </div>
    </PatternFrame>
  );
});

/**
 * THE MOTION LAB VIEW.
 */
export function MotionLabView() {
  const [osReduced] = useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [speedMode, setSpeedMode] = useState<SpeedMode>("normal");
  const motionScale = speedMode === "slow" ? 4 : speedMode === "fast" ? 0.5 : 1;

  // Auto-enable FORCE when the OS reports prefers-reduced-motion: reduce so
  // animations play immediately on Windows desktops with animation effects off.
  const [previewMode, setPreviewMode] = useState<"off" | "reduced" | "force">(() =>
    osReduced ? "force" : "off",
  );
  useEffect(
    () => {
      if (previewMode !== "force") return undefined;
      document.documentElement.setAttribute("data-sig-motion", "force");
      return () => {
        document.documentElement.removeAttribute("data-sig-motion");
      };
    },
    [previewMode],
  );

  // THE REPLAY — remount key: every showcase re-arms at once.
  const [replayKey, setReplayKey] = useState(0);
  // THE PER-CARD PLAY registry: each frame remounts alone.
  const [playKeys, setPlayKeys] = useState<Record<FrameId, number>>({
    "01": 0, "02": 0, "03": 0, "04": 0, "05": 0, "06": 0,
  });
  const play = useCallback((frame: FrameId) => {
    setPlayKeys((current) => ({ ...current, [frame]: current[frame] + 1 }));
  }, []);

  // Showcase 01 — the Play-pushed "always" beam + sheen sweep.
  const [beamForced, setBeamForced] = useState(false);
  const beamTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (beamTimer.current !== null) window.clearTimeout(beamTimer.current);
    },
    [],
  );
  const playBeam = useCallback(() => {
    play("01");
    setBeamForced(true);
    if (beamTimer.current !== null) window.clearTimeout(beamTimer.current);
    beamTimer.current = window.setTimeout(() => {
      setBeamForced(false);
      beamTimer.current = null;
    }, 3200);
  }, [play]);

  // Showcase 02 — choreography modes, radial ripple origin, and auto-loop.
  const [waveMode, setWaveMode] = useState<WaveMode>("wave");
  const [rippleOrigin, setRippleOrigin] = useState<number>(0);
  const [loopWave, setLoopWave] = useState(false);
  useEffect(() => {
    if (!loopWave || previewMode === "reduced") return undefined;
    const ms = speedMode === "slow" ? 4200 : speedMode === "fast" ? 1100 : 2100;
    const id = window.setInterval(() => play("02"), ms);
    return () => window.clearInterval(id);
  }, [loopWave, previewMode, speedMode, play]);

  const handleTileClick = useCallback(
    (index: number) => {
      setRippleOrigin(index);
      play("02");
    },
    [play],
  );

  const handleModeChange = useCallback(
    (mode: WaveMode) => {
      setWaveMode(mode);
      play("02");
    },
    [play],
  );

  // Showcase 04 — FLIP tabs, direction-aware panel, 3D flip card, morphing drawer.
  const [flipTab, setFlipTab] = useState("overview");
  const [tabDir, setTabDir] = useState<"next" | "prev">("next");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cyclingTabs, setCyclingTabs] = useState(false);

  const selectFlipTab = useCallback((nextId: string) => {
    setFlipTab((current) => {
      const prevIdx = FLIP_TABS.findIndex((t) => t.id === current);
      const nextIdx = FLIP_TABS.findIndex((t) => t.id === nextId);
      setTabDir(nextIdx >= prevIdx ? "next" : "prev");
      return nextId;
    });
  }, []);

  useEffect(() => {
    if (!cyclingTabs || previewMode === "reduced") return undefined;
    const stepMs = speedMode === "slow" ? 1200 : speedMode === "fast" ? 280 : 520;
    const id = window.setInterval(() => {
      setFlipTab((current) => {
        const idx = FLIP_TABS.findIndex((t) => t.id === current);
        setTabDir("next");
        return FLIP_TABS[(idx + 1) % FLIP_TABS.length].id;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [cyclingTabs, previewMode, speedMode]);

  // Showcase 05 — equalizer + orbital sonar + tempo dial.
  const [eqActive, setEqActive] = useState(true);
  const [eqTempo, setEqTempo] = useState<number>(1);

  const activeTabInfo = TAB_COPY[flipTab] ?? TAB_COPY.overview;
  const isReduced = previewMode === "reduced";

  return (
    <div
      className="motion-lab"
      data-testid="motion-lab"
      style={{ "--sig-motion-scale": motionScale } as CSSProperties}
      {...(isReduced ? { "data-sig-motion": "reduced" } : {})}
    >
      {/* THE STICKY GLASS CONTROL BAR */}
      <div className="motion-lab__bar" role="group" aria-label="Motion Lab controls" data-testid="motion-bar">
        <div className="motion-lab__seg" role="group" aria-label="Speed multiplier">
          <span className="motion-lab__seg-label">Speed</span>
          <button
            type="button"
            className="motion-lab__seg-btn"
            aria-pressed={speedMode === "normal"}
            data-testid="motion-speed-normal"
            onClick={() => setSpeedMode("normal")}
          >
            1.0×
          </button>
          <button
            type="button"
            className="motion-lab__seg-btn"
            aria-pressed={speedMode === "slow"}
            data-testid="motion-speed-slow"
            onClick={() => setSpeedMode("slow")}
          >
            0.25× Slow-Mo
          </button>
          <button
            type="button"
            className="motion-lab__seg-btn"
            aria-pressed={speedMode === "fast"}
            data-testid="motion-speed-fast"
            onClick={() => setSpeedMode("fast")}
          >
            2.0× Turbo
          </button>
        </div>
        <Button
          size="sm"
          variant="secondary"
          leftIcon="RotateCcw"
          data-testid="motion-replay"
          onClick={() => setReplayKey((key) => key + 1)}
        >
          Replay All
        </Button>
        <div className="motion-lab__seg" role="group" aria-label="Reduced Motion Preview">
          <span className="motion-lab__seg-label">Reduced Motion Preview</span>
          <button
            type="button"
            className="motion-lab__seg-btn"
            aria-pressed={previewMode === "off"}
            data-testid="motion-preview-off"
            onClick={() => setPreviewMode("off")}
          >
            OFF
          </button>
          <button
            type="button"
            className="motion-lab__seg-btn"
            aria-pressed={previewMode === "reduced"}
            data-testid="motion-reduced"
            onClick={() => setPreviewMode((current) => (current === "reduced" ? "off" : "reduced"))}
          >
            REDUCED
          </button>
          <button
            type="button"
            className="motion-lab__seg-btn"
            aria-pressed={previewMode === "force"}
            data-testid="motion-force"
            onClick={() => setPreviewMode((current) => (current === "force" ? "off" : "force"))}
          >
            FORCE
          </button>
        </div>
        {osReduced && previewMode === "force" && (
          <span className="motion-lab__os-badge" data-testid="motion-os-bypass">
            OS reduced motion bypassed
          </span>
        )}
        <span className="motion-lab__bar-readout" data-testid="motion-readout" aria-live="polite">
          speed {speedMode === "slow" ? "0.25×" : speedMode === "fast" ? "2.0×" : "1.0×"} (scale {motionScale}), {previewMode === "off" ? "full" : previewMode} motion
        </span>
      </div>

      <p className="motion-lab__note">
        Set 08, the kinetic playground — six live showcases driven by CSS linear() springs, FLIP glides, and rAF springDrive() physics.
      </p>

      {/* THE REPLAY SCOPE */}
      <div key={replayKey} className="motion-lab__stream" data-testid="motion-stream">
        {/* 01 — AURORA BORDER BEAM, LEVITATION & 3D TILT */}
        <PatternFrame
          setId="08"
          setName={SET_NAMES["08"]}
          componentName="Aurora Border Beam & 3D Tilt"
          snippet={MOTION_SNIPPETS.AuroraBorderCard}
          note="Conic light beams rotate around 2px masked rings while the floating card levitates on the GPU and the 3D card tilts with elevated parallax depth. Press Play Beam to sweep light across all three sheen surfaces."
        >
          <div className="motion-lab__frame-tools" data-testid="motion-tools-01">
            <PlayEffectButton frame="01" label="Play Beam" onPlay={playBeam} />
          </div>
          <div key={playKeys["01"]} data-testid="motion-aurora">
            <div className={beamForced ? "motion-lab__aurora-grid is-beaming" : "motion-lab__aurora-grid"}>
              <AuroraBorderCard trigger={beamForced ? "always" : "hover"}>
                <div className="motion-lab__aurora-inner" data-testid="motion-aurora-card">
                  <StatusBeacon status="beam-live" colorToken="--sig-cyan" label="Aurora beam demo" />
                  <h4>Aurora beam</h4>
                  <p>{beamForced ? "PLAY pushed the always-on state — the beam spins and sweeps light across the sheens." : "Hover me — or press Play Beam to trigger the full light sweep."}</p>
                </div>
              </AuroraBorderCard>
              <TiltSurface tilt={12} accentToken="--sig-rose-glow" className="motion-lab__tilt">
                <div className="motion-lab__aurora-inner motion-lab__tilt-layer" data-testid="motion-tilt-card">
                  <h4>3D parallax tilt</h4>
                  <p>±12° perspective tilt with a raised Z-layer and cursor-tracking chromatic sheen.</p>
                </div>
              </TiltSurface>
              <AuroraBorderCard trigger="always" accentTokens={["--sig-magenta", "--sig-tangerine", "--sig-neon-green", "--sig-azure"]} className="motion-lab__float">
                <div className="motion-lab__aurora-inner">
                  <h4>Levitating hero beam</h4>
                  <p>Continuous four-token conic rotation paired with gentle GPU float motion.</p>
                </div>
              </AuroraBorderCard>
              <div className="motion-lab__sheen-grid" data-testid="motion-sheen">
                {SHEEN_CARDS.map((card, idx) => (
                  <KineticSurface
                    key={card.title}
                    accentToken={card.token}
                    className="motion-lab__sheen-card"
                    style={{ "--sheen-i": String(idx) } as CSSProperties}
                  >
                    <h4>{card.title}</h4>
                    <p>{card.copy}</p>
                  </KineticSurface>
                ))}
              </div>
            </div>
          </div>
        </PatternFrame>

        {/* 02 — INTERACTIVE CHOREOGRAPHY & RADIAL RIPPLE GRID */}
        <PatternFrame
          setId="08"
          setName={SET_NAMES["08"]}
          componentName="Staggered Bento Wave"
          snippet={MOTION_SNIPPETS.StaggerWave}
          note="Switch choreography styles or click any tile to radiate a Manhattan-distance ripple outward from that cell. Toggle Auto-Loop to watch continuous replays."
        >
          <div className="motion-lab__frame-tools" data-testid="motion-tools-02">
            <div className="motion-lab__seg" role="group" aria-label="Choreography mode">
              {WAVE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="motion-lab__seg-btn"
                  aria-pressed={waveMode === m.id}
                  onClick={() => handleModeChange(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <Button
              size="sm"
              variant={loopWave ? "primary" : "secondary"}
              leftIcon={loopWave ? "Pause" : "Repeat"}
              onClick={() => setLoopWave((v) => !v)}
            >
              {loopWave ? "Loop On" : "Auto-Loop"}
            </Button>
            <PlayEffectButton frame="02" label="Play Wave" onPlay={play} />
          </div>
          <div key={playKeys["02"]} data-testid="motion-stagger">
            <div className="motion-lab__wave-grid" data-mode={waveMode}>
              {WAVE_TILES.map((tile, index) => {
                const originRow = Math.floor(rippleOrigin / 3);
                const originCol = rippleOrigin % 3;
                const row = Math.floor(index / 3);
                const col = index % 3;
                const dist = Math.abs(row - originRow) + Math.abs(col - originCol);
                return (
                  <button
                    key={tile.label}
                    type="button"
                    className="sig-lab-wave"
                    onClick={() => handleTileClick(index)}
                    style={{
                      "--wave-i": String(dist),
                      "--wave-tint": `var(${tile.token})`,
                    } as CSSProperties}
                  >
                    <span className="motion-lab__tile-chip" style={{ background: `color-mix(in srgb, var(${tile.token}) 18%, transparent)`, color: `var(${tile.token})` }}>
                      {tile.glyph}
                    </span>
                    <span>{tile.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </PatternFrame>

        {/* 03 — ISOLATED SPRINGDRIVE() ARENA & 3-LANE SPRING RACE */}
        <div key={playKeys["03"]}>
          <SpringDetentsShowcase
            frameKey={playKeys["03"]}
            speedMode={speedMode}
            reduced={isReduced}
            onManualPlay={play}
          />
        </div>

        {/* 04 — FLIP GLIDING PILL, DIRECTION-AWARE PANEL, 3D CARD & MORPH DRAWER */}
        <PatternFrame
          setId="08"
          setName={SET_NAMES["08"]}
          componentName="FLIP Gliding Pill & Morphing Drawer"
          snippet={MOTION_SNIPPETS.MorphDrawer}
          note="The cyan FLIP pill glides between tabs while the panel below slides directionally. Toggle the 3D card or expand the grid-rows drawer."
        >
          <div className="motion-lab__frame-tools" data-testid="motion-tools-04">
            <Button
              size="sm"
              variant={cyclingTabs ? "primary" : "secondary"}
              leftIcon={cyclingTabs ? "Pause" : "Repeat"}
              data-testid="motion-flip-cycle"
              onClick={() => setCyclingTabs((active) => !active)}
            >
              {cyclingTabs ? "Stop Cycle" : "Cycle Tabs"}
            </Button>
            <PlayEffectButton frame="04" label="Replay Frame" onPlay={play} />
          </div>
          <div key={playKeys["04"]} data-testid="motion-flip">
            <div className="motion-lab__flip">
              <Tabs
                label="FLIP gliding pill demo"
                tabs={FLIP_TABS}
                activeId={flipTab}
                onChange={selectFlipTab}
              />
              <div
                key={flipTab}
                className={`motion-lab__tab-stage motion-lab__tab-stage--${tabDir}`}
                style={{ "--stage-accent": `var(${activeTabInfo.token})` } as CSSProperties}
              >
                <strong>{activeTabInfo.heading}</strong>
                <span>{activeTabInfo.detail}</span>
              </div>
              <div className="motion-lab__drawer-row">
                <div className="motion-lab__split-actions">
                  <Button
                    size="sm"
                    variant={drawerOpen ? "secondary" : "primary"}
                    aria-expanded={drawerOpen}
                    data-testid="motion-drawer-toggle"
                    onClick={() => setDrawerOpen((open) => !open)}
                  >
                    {drawerOpen ? "Close the drawer" : "Open the drawer"}
                  </Button>
                  <button
                    type="button"
                    className={cardFlipped ? "motion-lab__flip-card is-flipped" : "motion-lab__flip-card"}
                    aria-pressed={cardFlipped}
                    onClick={() => setCardFlipped((f) => !f)}
                  >
                    <span className="motion-lab__flip-face motion-lab__flip-face--front" aria-hidden={cardFlipped}>
                      Click to flip 3D card
                    </span>
                    <span className="motion-lab__flip-face motion-lab__flip-face--back" aria-hidden={!cardFlipped}>
                      Backface revealed via rotateY(180deg)
                    </span>
                  </button>
                </div>
                <div
                  className={drawerOpen ? "sig-lab-morph is-open" : "sig-lab-morph"}
                  data-testid="motion-drawer"
                >
                  <div className="sig-lab-morph__inner">
                    <p>
                      The morphing drawer — grid-template-rows 0fr → 1fr on
                      --ease-spring-gentle (320ms). Content glides in with opacity
                      and translate3d as the row expands.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </PatternFrame>

        {/* 05 — MULTI-TEMPO KINETIC EQUALIZER & ORBITAL RADAR SONAR */}
        <PatternFrame
          setId="08"
          setName={SET_NAMES["08"]}
          componentName="Kinetic Equalizer & Pulse Beacons"
          snippet={MOTION_SNIPPETS.WaveformBars}
          note="Switch tempo between Chill, Pulse, and Hyper to re-time the harmonic equalizer bars, concentric sonar rings, and orbital beacon simultaneously."
        >
          <div className="motion-lab__frame-tools" data-testid="motion-tools-05">
            <div className="motion-lab__seg" role="group" aria-label="Equalizer tempo">
              {EQ_TEMPOS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="motion-lab__seg-btn"
                  aria-pressed={eqTempo === t.scale}
                  onClick={() => setEqTempo(t.scale)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <Button
              size="sm"
              variant={eqActive ? "secondary" : "primary"}
              leftIcon={eqActive ? "Pause" : "Play"}
              data-testid="motion-eq-toggle"
              onClick={() => setEqActive((active) => !active)}
            >
              {eqActive ? "Stop the equalizer" : "Start the equalizer"}
            </Button>
          </div>
          <div
            key={playKeys["05"]}
            data-testid="motion-equalizer"
            style={{ "--sig-motion-scale": motionScale * eqTempo } as CSSProperties}
          >
            <div className="motion-lab__eq-grid">
              <div className="motion-lab__eq-rows">
                {EQ_ROWS.map((row) => (
                  <div key={row.label} className="motion-lab__eq-row">
                    <span className="motion-lab__metric-label">{row.label}</span>
                    <WaveformBars
                      bars={row.bars}
                      active={eqActive}
                      colorToken={row.token}
                      label={`${row.label} band level`}
                    />
                  </div>
                ))}
              </div>
              <div className="motion-lab__sonar-stage">
                <div
                  className={eqActive ? "sig-lab-sonar is-live" : "sig-lab-sonar"}
                  data-testid="motion-sonar"
                  role="img"
                  aria-label={eqActive ? "Sonar pulse rings active" : "Sonar pulse rings stopped"}
                >
                  {SONAR_RINGS.map((ring) => (
                    <span
                      key={ring.token}
                      className="sig-lab-sonar__ring"
                      style={{
                        "--sonar-color": `var(${ring.token})`,
                        "--sonar-i": String(ring.index),
                      } as CSSProperties}
                    />
                  ))}
                  <span className="sig-lab-sonar__core" />
                  <span className={eqActive ? "motion-lab__orbit is-live" : "motion-lab__orbit"}>
                    <span className="motion-lab__orbit-dot" />
                  </span>
                </div>
                <span className="motion-lab__metric-label">
                  {eqActive ? "pulsing" : "stopped"}
                </span>
              </div>
            </div>
          </div>
        </PatternFrame>

        {/* 06 — ISOLATED AUTO-STREAMING TELEMETRY COCKPIT */}
        <TelemetryShowcase
          frameKey={playKeys["06"]}
          speedMode={speedMode}
          reduced={isReduced}
        />
      </div>
    </div>
  );
}
