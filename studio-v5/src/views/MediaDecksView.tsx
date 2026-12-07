import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  Callout,
  ProgressBar,
  SigBadge,
  SurfaceCard,
  useToast,
} from "@carcolacha/signature-style/react";
import { LatexMath } from "../lib/latex-mathml.js";
import { CodeBlock } from "../lib/syntax-highlight.js";

export type AestheticPack = "atelier" | "pixel" | "anime";

interface ChapterCue {
  time: number;
  label: string;
  caption: string;
}

const VIDEO_DURATION = 40;

const VIDEO_CUES: ReadonlyArray<ChapterCue> = [
  { time: 0, label: "Intro", caption: "Welcome to Signature Style v5 — dual-layer design tokens for humans and AI." },
  { time: 10, label: "Token Cascade", caption: "60 semantic CSS variables adapt across Mocha, OLED, and Daylight themes." },
  { time: 22, label: "GPU Springs", caption: "60fps composited transforms with linear() physics and reduced-motion parity." },
  { time: 32, label: "Aesthetic Packs", caption: "Switch Atelier, Pixel 16-bit, or Anime editorial packs in real time." },
];

const SLIDES = [
  {
    id: "arch",
    title: "Dual-Layer Context Architecture",
    tag: "Slide 1 · Foundation",
    summary: "One token graph drives both human React components and machine-readable AGENTS.md / MCP resources.",
    bullets: [
      "Zero hex literals in component stylesheets",
      "e1 hairline elevation with sanctioned surface exceptions",
      "Automatic WCAG 3.0:1+ runtime verification via signature-mcp",
    ],
  },
  {
    id: "packs",
    title: "Switchable Aesthetic Style Packs",
    tag: "Slide 2 · Skinning",
    summary: "Keep semantic accessibility intact while transforming geometry, borders, and surface character.",
    bullets: [
      "Atelier: hairline precision, smooth radii, balanced contrast",
      "Pixel: 0px stepped corners, monospace HUD, 16-bit offset surfaces",
      "Anime: asymmetric manga panels, halftone headers, cel-shaded borders",
    ],
  },
  {
    id: "math",
    title: "Native LaTeX MathML Rendering",
    tag: "Slide 3 · Equations",
    summary: "Zero-dependency recursive parser compiles TeX directly into browser-native MathML.",
    tex: "\\text{Attention}(Q,K,V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V",
  },
  {
    id: "code",
    title: "Polyglot Code & Diff Surfaces",
    tag: "Slide 4 · Engineering",
    summary: "Tokenized syntax highlighting for TypeScript, Python, Rust, C++, SQL, Bash, and LaTeX.",
    code: `pub fn spring_step(pos: f64, vel: f64, target: f64) -> (f64, f64) {\n    let force = (target - pos) * 180.0 - vel * 22.0;\n    (pos + vel * 0.016, vel + force * 0.016)\n}`,
  },
  {
    id: "ops",
    title: "Zero-Trust Secure Operations",
    tag: "Slide 5 · Guardrails",
    summary: "Every generated project ships with Gitleaks, Detect-Secrets, Semgrep, and strict XSS/SSRF boundaries.",
    bullets: [
      "Zero eval(), zero dangerouslySetInnerHTML",
      "Safe recursive-descent formula & math parsers",
      "Pre-commit enforcement mirrored across all sibling repos",
    ],
  },
] as const;

const AUDIO_TRACKS = [
  {
    id: "atelier-lofi",
    title: "Atelier Focus Loop",
    artist: "Signature Synth · 92 BPM",
    duration: 48,
    baseHz: 220,
    bars: [0.35, 0.62, 0.48, 0.85, 0.72, 0.4, 0.9, 0.66, 0.52, 0.78, 0.94, 0.58, 0.42, 0.75, 0.88, 0.64, 0.5, 0.82, 0.68, 0.44, 0.92, 0.74, 0.56, 0.8, 0.46, 0.7, 0.86, 0.6, 0.48, 0.76, 0.54, 0.38],
  },
  {
    id: "pixel-arp",
    title: "16-Bit Pixel Arpeggio",
    artist: "Chip HUD · 128 BPM",
    duration: 36,
    baseHz: 330,
    bars: [0.8, 0.3, 0.9, 0.4, 0.95, 0.35, 0.85, 0.5, 0.75, 0.92, 0.45, 0.88, 0.32, 0.96, 0.52, 0.78, 0.4, 0.9, 0.62, 0.34, 0.86, 0.48, 0.94, 0.55, 0.72, 0.38, 0.88, 0.44, 0.91, 0.5, 0.82, 0.36],
  },
  {
    id: "anime-drive",
    title: "Anime Opening Drive",
    artist: "Cel Studio · 142 BPM",
    duration: 54,
    baseHz: 261.6,
    bars: [0.55, 0.78, 0.92, 0.86, 0.64, 0.96, 0.88, 0.72, 0.58, 0.84, 0.94, 0.76, 0.68, 0.9, 0.82, 0.6, 0.74, 0.95, 0.89, 0.66, 0.81, 0.93, 0.7, 0.62, 0.87, 0.97, 0.79, 0.65, 0.83, 0.91, 0.72, 0.52],
  },
] as const;

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

interface CanvasPalette {
  bg: string;
  primary: string;
  secondary: string;
  pinkSoft: string;
  pinkBright: string;
  mauveSoft: string;
  textMain: string;
}

function readCanvasPalette(): CanvasPalette {
  const styles = getComputedStyle(document.documentElement);
  const bg = styles.getPropertyValue("--bg-inset").trim() || "rgb(24, 24, 37)";
  const primary = styles.getPropertyValue("--color-cake-primary").trim() || "rgb(245, 194, 231)";
  const secondary = styles.getPropertyValue("--color-cake-secondary").trim() || "rgb(148, 226, 213)";
  return {
    bg,
    primary,
    secondary,
    pinkSoft: styles.getPropertyValue("--sig-pink-soft").trim() || primary,
    pinkBright: styles.getPropertyValue("--sig-pink-bright").trim() || primary,
    mauveSoft: styles.getPropertyValue("--sig-mauve-soft").trim() || secondary,
    textMain: styles.getPropertyValue("--text-main").trim() || "rgb(205, 214, 244)",
  };
}

function cueForTime(timeSec: number): ChapterCue {
  let current = VIDEO_CUES[0];
  for (const cue of VIDEO_CUES) {
    if (timeSec >= cue.time) current = cue;
  }
  return current;
}

function drawCanvasFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  aesthetic: AestheticPack,
  pal: CanvasPalette,
) {
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  if (aesthetic === "pixel") {
    const cols = 16;
    const cellW = w / cols;
    for (let i = 0; i < cols; i += 1) {
      const amp = Math.abs(Math.sin(timeSec * 1.4 + i * 0.55));
      const blocks = Math.max(1, Math.round(amp * 8));
      ctx.fillStyle = i % 2 === 0 ? pal.primary : pal.secondary;
      for (let b = 0; b < blocks; b += 1) {
        ctx.fillRect(i * cellW + 6, h - 24 - b * 18, cellW - 12, 12);
      }
    }
  } else if (aesthetic === "anime") {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, pal.bg);
    grad.addColorStop(1, pal.mauveSoft);
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pal.mauveSoft;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1;
    for (let y = Math.round(h * 0.58); y < h; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Sakura Moon + minimalist Torii gate silhouette
    const moonX = w * 0.72;
    const moonY = h * 0.34;
    ctx.fillStyle = pal.pinkSoft;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.pinkSoft;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 38, 0, Math.PI * 2);
    ctx.stroke();

    const horizonY = Math.round(h * 0.58);
    ctx.fillStyle = pal.pinkBright;
    ctx.globalAlpha = 0.55;
    // Top kasagi beam + lower nuki crossbeam + twin pillars
    ctx.fillRect(moonX - 38, horizonY - 62, 76, 6);
    ctx.fillRect(moonX - 28, horizonY - 46, 56, 4);
    ctx.fillRect(moonX - 20, horizonY - 56, 6, 56);
    ctx.fillRect(moonX + 14, horizonY - 56, 6, 56);
    ctx.globalAlpha = 1;

    // Subtle vertical Japanese watermark
    ctx.fillStyle = pal.pinkSoft;
    ctx.globalAlpha = 0.48;
    ctx.font = "600 12px ui-monospace, monospace";
    ["桜", "・", "五", "版"].forEach((ch, idx) => {
      ctx.fillText(ch, w - 24, 34 + idx * 16);
    });
    ctx.globalAlpha = 1;

    for (let p = 0; p < 18; p += 1) {
      const px = ((p * 73 + timeSec * (34 + (p % 4) * 9)) % (w + 40)) - 20;
      const py = ((p * 47 + timeSec * (22 + (p % 3) * 8) + Math.sin(timeSec + p) * 12) % (h + 30)) - 15;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(timeSec * 0.9 + p);
      ctx.fillStyle = p % 3 === 0 ? pal.pinkBright : pal.pinkSoft;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    const bars = 24;
    const bw = (w - 48) / bars;
    for (let i = 0; i < bars; i += 1) {
      const amp = 0.2 + 0.8 * Math.abs(Math.sin(timeSec * 2.4 + i * 0.45));
      const bh = amp * 82;
      ctx.fillStyle = i % 2 === 0 ? pal.pinkSoft : pal.pinkBright;
      ctx.fillRect(24 + i * bw + 3, h - 20 - bh, bw - 6, bh);
    }
  } else {
    for (let layer = 0; layer < 2; layer += 1) {
      ctx.strokeStyle = layer === 0 ? pal.primary : pal.secondary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y =
          h * 0.52 +
          Math.sin(x * 0.018 + timeSec * (1.8 + layer * 0.6) + layer) * (28 + layer * 14);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  const cue = cueForTime(timeSec);
  ctx.fillStyle = pal.textMain;
  ctx.font = "600 14px ui-monospace, monospace";
  ctx.fillText(`${cue.label.toUpperCase()} · ${fmtSec(timeSec)} / ${fmtSec(VIDEO_DURATION)}`, 18, 28);
}

export function MediaDecksView({ aesthetic }: { aesthetic: AestheticPack }) {
  const toast = useToast();
  const [sectionFilter, setSectionFilter] = useState<"all" | "video" | "slides" | "audio">("all");

  // Video state — videoTimeRef drives 60fps canvas without per-frame React re-renders
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef<CanvasPalette | null>(null);
  const videoTimeRef = useRef(4);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoTime, setVideoTime] = useState(4);
  const [videoSpeed, setVideoSpeed] = useState<0.5 | 1 | 1.5 | 2>(1);
  const [captionsOn, setCaptionsOn] = useState(true);

  // Slide state
  const [slideIdx, setSlideIdx] = useState(0);
  const [notesOpen, setNotesOpen] = useState(false);

  // Audio state
  const [trackIdx, setTrackIdx] = useState(0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioTime, setAudioTime] = useState(8);
  const [audioMuted, setAudioMuted] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const activeCue = useMemo(() => cueForTime(videoTime), [videoTime]);

  const paintNow = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      if (!paletteRef.current) paletteRef.current = readCanvasPalette();
      drawCanvasFrame(ctx, canvas.width, canvas.height, timeSec, aesthetic, paletteRef.current);
    },
    [aesthetic],
  );

  const seekVideo = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(VIDEO_DURATION, next));
      videoTimeRef.current = clamped;
      setVideoTime(clamped);
      paintNow(clamped);
    },
    [paintNow],
  );

  // Refresh cached CSS palette only on aesthetic or theme changes
  useEffect(() => {
    paletteRef.current = readCanvasPalette();
    paintNow(videoTimeRef.current);
    const observer = new MutationObserver(() => {
      paletteRef.current = readCanvasPalette();
      paintNow(videoTimeRef.current);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-sig-theme", "data-aesthetic"],
    });
    return () => observer.disconnect();
  }, [aesthetic, paintNow]);

  // Video playback loop: 60fps canvas draw, 4Hz React UI state sync
  useEffect(() => {
    if (!videoPlaying) return undefined;
    let last = performance.now();
    let lastUiSync = last;
    let raf = 0;
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * videoSpeed;
      last = now;
      const next = videoTimeRef.current + dt;
      videoTimeRef.current = next >= VIDEO_DURATION ? 0 : next;
      paintNow(videoTimeRef.current);
      if (now - lastUiSync >= 250) {
        lastUiSync = now;
        setVideoTime(videoTimeRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [videoPlaying, videoSpeed, paintNow]);

  // Audio timer + optional Web Audio gentle tone
  const track = AUDIO_TRACKS[trackIdx];
  useEffect(() => {
    if (!audioPlaying) {
      try {
        oscRef.current?.stop();
        oscRef.current?.disconnect();
      } catch {
        // already stopped
      }
      oscRef.current = null;
      return undefined;
    }

    const timer = window.setInterval(() => {
      setAudioTime((t) => (t + 0.2 >= track.duration ? 0 : t + 0.2));
    }, 200);

    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx && !audioMuted) {
        const ctx = audioCtxRef.current ?? new Ctx();
        audioCtxRef.current = ctx;
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = aesthetic === "pixel" ? "square" : "sine";
        osc.frequency.value = track.baseHz;
        gain.gain.value = 0.018;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        oscRef.current = osc;
        gainRef.current = gain;
      }
    } catch {
      // Web Audio blocked or unavailable in headless browser
    }

    return () => {
      window.clearInterval(timer);
      try {
        oscRef.current?.stop();
        oscRef.current?.disconnect();
      } catch {
        // ignore
      }
      oscRef.current = null;
    };
  }, [audioPlaying, audioMuted, track, aesthetic]);

  useEffect(() => {
    if (gainRef.current) {
      gainRef.current.gain.value = audioMuted ? 0 : 0.018;
    }
  }, [audioMuted]);

  const slide = SLIDES[slideIdx];
  const progressRatio = Math.round(((slideIdx + 1) / SLIDES.length) * 100);
  const activeBarIdx = Math.floor((audioTime / track.duration) * track.bars.length);

  return (
    <div className="v5-container v5-univ-stack" data-testid="v5-media">
      <header className="v5-view-head">
        <div className="v5-view-head__titles">
          <h1 className="v5-view-head__title">Media &amp; Presentation Studio</h1>
          <p className="v5-view-head__sub">
            Interactive video reels with synced transcripts, 16:9 presentation decks, and GPU-animated audio waveforms — styled across Atelier, Pixel, and Anime packs.
          </p>
        </div>
        <div className="v5-view-head__actions">
          <SigBadge colorToken="--sig-cyan" label={`Pack: ${aesthetic}`} />
        </div>
      </header>

      <div className="v5-bar" role="region" aria-label="Media studio filter">
        <div className="v5-seg" role="group" aria-label="Show section">
          {(["all", "video", "slides", "audio"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className="v5-seg-btn"
              aria-pressed={sectionFilter === tab}
              onClick={() => setSectionFilter(tab)}
            >
              {tab === "all" ? "All Media" : tab === "video" ? "Video Studio" : tab === "slides" ? "Slide Deck" : "Audio Waveform"}
            </button>
          ))}
        </div>
      </div>

      {(sectionFilter === "all" || sectionFilter === "video") && (
        <SurfaceCard elevation="raised">
          <div className="v5-panel__head">
            <div>
              <h2 className="v5-panel__title">Video Studio &amp; Synced Transcript</h2>
              <p className="v5-panel__meta">Procedural 16:9 reel · chapter markers · speed control · toggleable CC</p>
            </div>
            <SigBadge colorToken="--sig-sky" label={`${videoSpeed}x`} />
          </div>

          <div className="v5-video-grid">
            <div>
              <div className="v5-video-stage">
                <canvas
                  ref={canvasRef}
                  width={640}
                  height={360}
                  className="v5-video-canvas"
                  aria-label="Kinetic demo video canvas"
                />
                {captionsOn && (
                  <div className="v5-video-caption" role="status">
                    {activeCue.caption}
                  </div>
                )}
              </div>

              <div className="v5-media-controls">
                <Button
                  variant="primary"
                  size="sm"
                  data-testid="v5-video-play"
                  onClick={() => setVideoPlaying((p) => !p)}
                >
                  {videoPlaying ? "Pause" : "Play"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => seekVideo(videoTimeRef.current - 5)}
                >
                  -5s
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => seekVideo(videoTimeRef.current + 5)}
                >
                  +5s
                </Button>
                <input
                  type="range"
                  min={0}
                  max={VIDEO_DURATION}
                  step={0.5}
                  value={videoTime}
                  aria-label="Video timeline scrub"
                  className="v5-scrub-range"
                  onChange={(e) => seekVideo(Number(e.target.value))}
                />
                <span className="v5-timecode">
                  {fmtSec(videoTime)} / {fmtSec(VIDEO_DURATION)}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setVideoSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 1.5 : s === 1.5 ? 2 : 0.5))
                  }
                >
                  {videoSpeed}x
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCaptionsOn((c) => !c)}
                >
                  {captionsOn ? "CC On" : "CC Off"}
                </Button>
              </div>
            </div>

            <div className="v5-transcript" aria-label="Synced video transcript">
              {VIDEO_CUES.map((cue) => (
                <button
                  key={cue.time}
                  type="button"
                  className="v5-transcript__cue"
                  aria-current={activeCue.time === cue.time ? "true" : undefined}
                  onClick={() => seekVideo(cue.time)}
                >
                  <span className="v5-timecode">{fmtSec(cue.time)}</span>
                  <span>
                    <strong>{cue.label}:</strong> {cue.caption}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </SurfaceCard>
      )}

      {(sectionFilter === "all" || sectionFilter === "slides") && (
        <SurfaceCard elevation="raised">
          <div className="v5-panel__head">
            <div>
              <h2 className="v5-panel__title">Presentation Slide Deck</h2>
              <p className="v5-panel__meta">16:9 stage with embedded LaTeX math, polyglot code, and speaker notes</p>
            </div>
            <SigBadge colorToken="--sig-lavender" label={`Slide ${slideIdx + 1} / ${SLIDES.length}`} />
          </div>

          <div
            className="v5-slide-stage"
            tabIndex={0}
            aria-label="Presentation slide stage"
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") setSlideIdx((i) => Math.min(SLIDES.length - 1, i + 1));
              if (e.key === "ArrowLeft") setSlideIdx((i) => Math.max(0, i - 1));
            }}
          >
            <div>
              <SigBadge colorToken="--sig-peach" label={slide.tag} />
              <h3 style={{ marginTop: 10, fontSize: "1.35rem" }}>{slide.title}</h3>
              <p style={{ color: "var(--text-muted)", marginTop: 6 }}>{slide.summary}</p>
            </div>

            {"bullets" in slide && (
              <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 6 }}>
                {slide.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}

            {"tex" in slide && (
              <div className="v5-math-preview">
                <LatexMath tex={slide.tex} display />
              </div>
            )}

            {"code" in slide && (
              <CodeBlock
                code={slide.code}
                language="rust"
                filename="src/spring.rs"
                onCopy={() => {
                  navigator.clipboard?.writeText(slide.code);
                  toast("success", "Copied Rust snippet.");
                }}
              />
            )}

            <ProgressBar value={progressRatio} colorToken="--sig-lavender" />
          </div>

          <div className="v5-media-controls">
            <Button
              variant="secondary"
              size="sm"
              data-testid="v5-slide-prev"
              onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            >
              Prev
            </Button>
            <Button
              variant="primary"
              size="sm"
              data-testid="v5-slide-next"
              onClick={() => setSlideIdx((i) => Math.min(SLIDES.length - 1, i + 1))}
            >
              Next
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setNotesOpen((o) => !o)}
            >
              {notesOpen ? "Hide Speaker Notes" : "Speaker Notes"}
            </Button>
          </div>

          {notesOpen && (
            <div style={{ marginTop: 12 }}>
              <Callout status="info">
                <strong>Speaker Notes — {slide.title}:</strong> Present this slide by highlighting how `--sig-*` tokens stay consistent while the active Aesthetic Pack ({aesthetic}) transforms the surrounding chrome.
              </Callout>
            </div>
          )}

          <div className="v5-slide-thumbs" role="group" aria-label="Slide thumbnails">
            {SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className="v5-slide-thumb"
                aria-current={idx === slideIdx ? "true" : undefined}
                onClick={() => setSlideIdx(idx)}
              >
                <strong>{idx + 1}.</strong> {s.title}
              </button>
            ))}
          </div>
        </SurfaceCard>
      )}

      {(sectionFilter === "all" || sectionFilter === "audio") && (
        <SurfaceCard elevation="raised">
          <div className="v5-panel__head">
            <div>
              <h2 className="v5-panel__title">Audio &amp; Waveform Studio</h2>
              <p className="v5-panel__meta">32-bar GPU scaleY spectrum · Web Audio synth · track switching</p>
            </div>
            <SigBadge colorToken="--sig-mint" label={track.artist} />
          </div>

          <div className="v5-seg" role="group" aria-label="Select audio track" style={{ marginBottom: 12 }}>
            {AUDIO_TRACKS.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                className="v5-seg-btn"
                aria-pressed={idx === trackIdx}
                onClick={() => {
                  setTrackIdx(idx);
                  setAudioTime(0);
                }}
              >
                {t.title}
              </button>
            ))}
          </div>

          <div className="v5-wave-bars" aria-label="Audio waveform visualizer">
            {track.bars.map((bar, idx) => {
              const pulse = audioPlaying ? 0.78 + 0.22 * Math.sin(audioTime * 6 + idx * 0.7) : 1;
              const scale = Math.max(0.14, Math.min(1, bar * pulse));
              return (
                <div
                  key={idx}
                  className={`v5-wave-bar${idx <= activeBarIdx ? " v5-wave-bar--active" : ""}`}
                  style={{ transform: `scaleY(${scale.toFixed(3)})` }}
                />
              );
            })}
          </div>

          <div className="v5-media-controls">
            <Button
              variant="primary"
              size="sm"
              data-testid="v5-audio-play"
              onClick={() => setAudioPlaying((p) => !p)}
            >
              {audioPlaying ? "Pause Audio" : "Play Audio"}
            </Button>
            <input
              type="range"
              min={0}
              max={track.duration}
              step={0.5}
              value={audioTime}
              aria-label="Audio scrub"
              className="v5-scrub-range"
              onChange={(e) => setAudioTime(Number(e.target.value))}
            />
            <span className="v5-timecode">
              {fmtSec(audioTime)} / {fmtSec(track.duration)}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAudioMuted((m) => !m)}
            >
              {audioMuted ? "Unmute" : "Mute"}
            </Button>
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
