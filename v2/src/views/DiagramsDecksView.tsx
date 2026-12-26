import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useSignatureV2 } from "../engine/SignatureV2Context";
import { CHROMATIC_TOKEN_KEYS, FLAVORS, FONT_PAIRINGS } from "../engine/tokens";
import { exportStandaloneDeckHtml, triggerTextDownload } from "../engine/exporters";
import type { DeckDensityMode } from "../engine/exporters";
import { SigButton } from "../components/ui/SigButton";
import { SigTabs } from "../components/ui/SigTabs";
import { useV2Toast } from "../components/ui/SigToast";

type DiagramFilter = "all" | "cascade" | "gates" | "boundary";

const SLIDE_COUNT = 6;
const SLIDE_TITLES: ReadonlyArray<string> = [
  "Signature Style v2",
  "Four verified flavors",
  "Chromatic palette snapshot",
  "Measured contrast",
  "GPU-only motion discipline",
  "One source, five exports",
];

const DIAGRAM_TABS: ReadonlyArray<{ id: DiagramFilter; label: string }> = [
  { id: "all", label: "All (3)" },
  { id: "cascade", label: "Token Cascade" },
  { id: "gates", label: "Gate Pipeline" },
  { id: "boundary", label: "Motion & Security" },
];

export function DiagramsDecksView() {
  const { state, resolvedTokens, contrastReport } = useSignatureV2();
  const { notify } = useV2Toast();
  const uid = useId();

  const [slideIdx, setSlideIdx] = useState(0);
  const [densityMode, setDensityMode] = useState<DeckDensityMode>("speaker");
  const [diagramFilter, setDiagramFilter] = useState<DiagramFilter>("all");
  const [stageScale, setStageScale] = useState(0.55);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const archSvgRef = useRef<SVGSVGElement | null>(null);
  const gateSvgRef = useRef<SVGSVGElement | null>(null);
  const boundarySvgRef = useRef<SVGSVGElement | null>(null);

  const safeFlavorKey = Object.hasOwn(FLAVORS, state.flavor) ? state.flavor : "mocha";
  const flavor = FLAVORS[safeFlavorKey];
  const activeFont = FONT_PAIRINGS.find((f) => f.id === state.font) ?? FONT_PAIRINGS[0]!;
  const inkSurface = contrastReport.core.find((r) => r.id === "ink-surface");
  const accentOn = contrastReport.core.find((r) => r.id === "accent-on");

  const stageFontVars = useMemo(
    () => ({
      heading: "var(--sig-font-heading)",
      body: "var(--sig-font-body)",
      mono: "var(--sig-font-mono)",
    }),
    [],
  );

  // Measure deck viewport width to uniformly scale the fixed 1920x1080 stage
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateScale = (width: number) => {
      if (width > 0) {
        setStageScale(width / 1920);
      }
    };
    updateScale(el.clientWidth);
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) updateScale(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.key === "ArrowRight") setSlideIdx((i) => Math.min(SLIDE_COUNT - 1, i + 1));
      else if (e.key === "ArrowLeft") setSlideIdx((i) => Math.max(0, i - 1));
      else if (e.key === "Home") {
        e.preventDefault();
        setSlideIdx(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setSlideIdx(SLIDE_COUNT - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const exportSvg = (ref: React.RefObject<SVGSVGElement | null>, rawFilename: string) => {
    const svgEl = ref.current;
    if (!svgEl) return;
    const safeFilename =
      rawFilename.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/^-+/, "") || "diagram.svg";
    let serialized = new XMLSerializer().serializeToString(svgEl);
    // Resolve CSS custom property font tokens so exported standalone SVGs render cleanly anywhere
    serialized = serialized
      .replaceAll("var(--sig-font-heading)", activeFont.heading.replaceAll('"', "'"))
      .replaceAll("var(--sig-font-body)", activeFont.body.replaceAll('"', "'"))
      .replaceAll(
        "var(--sig-font-mono)",
        "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
      );
    triggerTextDownload(safeFilename, serialized, "image/svg+xml;charset=utf-8");
    notify(`Downloaded ${safeFilename}.`, "success");
  };

  const handleDownloadDeck = () => {
    const html = exportStandaloneDeckHtml(state, resolvedTokens, densityMode);
    const filename = `signature-v2-${safeFlavorKey}-deck.html`;
    triggerTextDownload(filename, html, "text/html;charset=utf-8");
    notify(`Downloaded ${filename}.`, "success");
  };

  const bg = resolvedTokens["--bg-base"];
  const surface = resolvedTokens["--bg-surface"];
  const inset = resolvedTokens["--bg-inset"];
  const ink = resolvedTokens["--text-main"];
  const bright = resolvedTokens["--text-bright"];
  const muted = resolvedTokens["--text-muted"];
  const accent = resolvedTokens["--color-cake-primary"];
  const accentAlt = resolvedTokens["--color-cake-secondary"];
  const onAccent = resolvedTokens["--color-on-cake"];

  const isReading = densityMode === "reading";
  const showCascade = diagramFilter === "all" || diagramFilter === "cascade";
  const showGates = diagramFilter === "all" || diagramFilter === "gates";
  const showBoundary = diagramFilter === "all" || diagramFilter === "boundary";

  return (
    <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Diagrams & presentation deck
          </h1>
          <p className="mt-2 text-base text-ink-muted">
            Editorial inline SVG architecture diagrams and a fixed 1920x1080 presentation deck skinned directly to your active {flavor.name} tokens.
          </p>
        </div>
        <SigButton onClick={handleDownloadDeck}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Download standalone HTML deck
        </SigButton>
      </div>

      {/* Interactive 1920x1080 Scaled Deck Stage */}
      <section className="flex flex-col gap-3 rounded-card border border-hairline bg-surface sig-card-pad">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink-bright">
              Signature v2 slide preview (fixed 1920x1080 stage)
            </h2>
            <p className="text-sm text-ink-muted">
              Use the controls or Left, Right, Home, and End keys to step through slides without responsive reflow.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Deck density mode"
              className="inline-flex rounded-ui border border-hairline bg-inset p-0.5"
            >
              <button
                type="button"
                aria-pressed={densityMode === "speaker"}
                onClick={() => setDensityMode("speaker")}
                className={[
                  "cursor-pointer rounded-ui px-2.5 py-1 text-xs font-medium transition-[background-color,color] duration-150 ease-out",
                  densityMode === "speaker"
                    ? "bg-surface text-ink-bright"
                    : "text-ink-muted hover:text-ink-bright",
                ].join(" ")}
              >
                Speaker-led
              </button>
              <button
                type="button"
                aria-pressed={densityMode === "reading"}
                onClick={() => setDensityMode("reading")}
                className={[
                  "cursor-pointer rounded-ui px-2.5 py-1 text-xs font-medium transition-[background-color,color] duration-150 ease-out",
                  densityMode === "reading"
                    ? "bg-surface text-ink-bright"
                    : "text-ink-muted hover:text-ink-bright",
                ].join(" ")}
              >
                Reading-first
              </button>
            </div>

            <div className="flex items-center gap-2">
              <SigButton
                variant="secondary"
                size="sm"
                disabled={slideIdx === 0}
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                aria-label="Previous slide"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </SigButton>
              <span className="min-w-[52px] text-center text-xs font-medium text-ink-bright tabular-nums">
                {slideIdx + 1} / {SLIDE_COUNT}
              </span>
              <SigButton
                variant="secondary"
                size="sm"
                disabled={slideIdx === SLIDE_COUNT - 1}
                onClick={() => setSlideIdx((i) => Math.min(SLIDE_COUNT - 1, i + 1))}
                aria-label="Next slide"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </SigButton>
            </div>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          Slide {slideIdx + 1} of {SLIDE_COUNT}: {SLIDE_TITLES[slideIdx]}
        </p>

        <div ref={viewportRef} className="sig-deck-viewport">
          <div
            className="sig-deck-stage"
            style={{ "--sig-stage-scale": String(stageScale) } as React.CSSProperties}
          >
            {/* Top Progress Indicator */}
            <div
              className="absolute top-0 right-0 left-0 z-10 h-1.5"
              style={{ backgroundColor: "color-mix(in srgb, var(--text-muted) 20%, transparent)" }}
              aria-hidden="true"
            >
              <div
                className="h-full w-full origin-left bg-accent transition-[transform] duration-200 ease-out"
                style={{ transform: `scaleX(${(slideIdx + 1) / SLIDE_COUNT})` }}
              />
            </div>

            {/* Slide 1 */}
            <div
              className={`sig-deck-slide flex flex-col justify-center ${slideIdx === 0 ? "is-active" : ""}`}
              style={{ padding: isReading ? "96px 120px" : "120px 140px", gap: isReading ? "32px" : "44px" }}
            >
              <h3
                className="font-semibold tracking-tight text-ink-bright"
                style={{ fontSize: isReading ? "92px" : "112px", lineHeight: 1.02, maxWidth: "1400px" }}
              >
                Signature Style v2
              </h3>
              <p
                className="text-ink"
                style={{ fontSize: isReading ? "30px" : "34px", lineHeight: 1.45, maxWidth: "1260px" }}
              >
                Multi-flavor React + Tailwind CSS v4 design engine skinned to the{" "}
                <span className="font-semibold text-accent">{flavor.name}</span> flavor.
              </p>
              <p className="text-ink-muted" style={{ fontSize: isReading ? "24px" : "28px" }}>
                Live WCAG 2.2 auditing, zero-bounce springs, and one-click token exports.
              </p>
              {isReading && (
                <div className="grid grid-cols-3 gap-7 pt-2">
                  <div className="rounded-[20px] border-2 border-hairline bg-surface p-8">
                    <div className="text-[30px] font-semibold text-ink-bright">Flavor</div>
                    <p className="mt-2 text-[24px] text-ink-muted">
                      {flavor.name} ({flavor.scheme})
                    </p>
                  </div>
                  <div className="rounded-[20px] border-2 border-hairline bg-surface p-8">
                    <div className="text-[30px] font-semibold text-ink-bright">Geometry</div>
                    <p className="mt-2 text-[24px] text-ink-muted">
                      {state.radius} radius, {state.density} density
                    </p>
                  </div>
                  <div className="rounded-[20px] border-2 border-hairline bg-surface p-8">
                    <div className="text-[30px] font-semibold text-ink-bright">Contrast</div>
                    <p className="mt-2 text-[24px] text-ink-muted">
                      {contrastReport.summary.passed}/{contrastReport.summary.total} checks passing
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Slide 2 */}
            <div
              className={`sig-deck-slide flex flex-col justify-center ${slideIdx === 1 ? "is-active" : ""}`}
              style={{ padding: "110px 140px", gap: "40px" }}
            >
              <h3
                className="font-semibold tracking-tight text-ink-bright"
                style={{ fontSize: "72px", lineHeight: 1.08 }}
              >
                Four verified flavors
              </h3>
              <div className="grid grid-cols-2 gap-9">
                {Object.values(FLAVORS).map((f) => (
                  <div key={f.id} className="rounded-[20px] border-2 border-hairline bg-surface p-11">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[38px] font-semibold text-ink-bright">{f.name}</span>
                      <span className="flex gap-2.5" aria-hidden="true">
                        <span
                          className="h-6 w-6 rounded-full"
                          style={{ backgroundColor: f.core["--color-cake-primary"] }}
                        />
                        <span
                          className="h-6 w-6 rounded-full"
                          style={{ backgroundColor: f.core["--color-cake-secondary"] }}
                        />
                      </span>
                    </div>
                    <p className="mt-3 text-[26px] text-ink-muted">{f.tagline}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Slide 3 */}
            <div
              className={`sig-deck-slide flex flex-col justify-center ${slideIdx === 2 ? "is-active" : ""}`}
              style={{ padding: "110px 140px", gap: "40px" }}
            >
              <h3
                className="font-semibold tracking-tight text-ink-bright"
                style={{ fontSize: "72px", lineHeight: 1.08 }}
              >
                Chromatic palette snapshot
              </h3>
              <div className="grid grid-cols-4 gap-7">
                {CHROMATIC_TOKEN_KEYS.slice(0, isReading ? 12 : 8).map((k) => (
                  <div key={k} className="flex flex-col gap-3.5 rounded-[16px] border-2 border-hairline bg-surface p-5">
                    <span
                      className="rounded-[12px]"
                      style={{
                        height: isReading ? "78px" : "110px",
                        backgroundColor: resolvedTokens[k],
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-mono text-[22px] text-ink-muted">
                      {k.replace("--sig-", "")}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Slide 4 */}
            <div
              className={`sig-deck-slide flex flex-col justify-center ${slideIdx === 3 ? "is-active" : ""}`}
              style={{ padding: "120px 140px", gap: "44px" }}
            >
              <h3
                className="font-semibold tracking-tight text-ink-bright"
                style={{ fontSize: "72px", lineHeight: 1.08 }}
              >
                Measured contrast
              </h3>
              <div className="grid grid-cols-2 gap-9">
                <div className="rounded-[20px] border-2 border-hairline bg-surface p-12">
                  <div className="text-[84px] font-bold text-accent tabular-nums">
                    {inkSurface ? `${inkSurface.wcag.ratio.toFixed(2)}:1` : "N/A"}
                  </div>
                  <p className="mt-4 text-[28px] text-ink-muted">
                    Primary ink on surface ({inkSurface?.wcag.label ?? "AA"})
                  </p>
                </div>
                <div className="rounded-[20px] border-2 border-hairline bg-surface p-12">
                  <div className="text-[84px] font-bold text-accent-alt tabular-nums">
                    {accentOn ? `${accentOn.wcag.ratio.toFixed(2)}:1` : "N/A"}
                  </div>
                  <p className="mt-4 text-[28px] text-ink-muted">
                    On-accent over primary ({accentOn?.wcag.label ?? "AA"})
                  </p>
                </div>
              </div>
            </div>

            {/* Slide 5 */}
            <div
              className={`sig-deck-slide flex flex-col justify-center ${slideIdx === 4 ? "is-active" : ""}`}
              style={{ padding: isReading ? "96px 120px" : "120px 140px", gap: isReading ? "32px" : "44px" }}
            >
              <h3
                className="font-semibold tracking-tight text-ink-bright"
                style={{ fontSize: isReading ? "64px" : "72px", lineHeight: 1.08 }}
              >
                GPU-only motion discipline
              </h3>
              <p
                className="text-ink"
                style={{ fontSize: isReading ? "30px" : "34px", lineHeight: 1.45, maxWidth: "1260px" }}
              >
                Only transform, opacity, filter, and clip-path animate. Interactive springs run with zero bounce, and theme switches suppress transitions for one frame to prevent smear.
              </p>
              {isReading && (
                <div className="grid grid-cols-3 gap-7 pt-2">
                  <div className="rounded-[20px] border-2 border-hairline bg-surface p-8">
                    <div className="text-[30px] font-semibold text-ink-bright">Allowed Props</div>
                    <p className="mt-2 text-[24px] text-ink-muted">
                      transform, opacity, filter, clip-path
                    </p>
                  </div>
                  <div className="rounded-[20px] border-2 border-hairline bg-surface p-8">
                    <div className="text-[30px] font-semibold text-ink-bright">Spring Contract</div>
                    <p className="mt-2 text-[24px] text-ink-muted">
                      duration 0.30s to 0.45s, bounce 0
                    </p>
                  </div>
                  <div className="rounded-[20px] border-2 border-hairline bg-surface p-8">
                    <div className="text-[30px] font-semibold text-ink-bright">Reduced Motion</div>
                    <p className="mt-2 text-[24px] text-ink-muted">
                      Collapses transforms, preserves opacity fade
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Slide 6 */}
            <div
              className={`sig-deck-slide flex flex-col justify-center ${slideIdx === 5 ? "is-active" : ""}`}
              style={{ padding: isReading ? "96px 120px" : "120px 140px", gap: isReading ? "32px" : "44px" }}
            >
              <h3
                className="font-semibold tracking-tight text-ink-bright"
                style={{ fontSize: isReading ? "64px" : "72px", lineHeight: 1.08 }}
              >
                One source, five exports
              </h3>
              <p
                className="text-ink"
                style={{ fontSize: isReading ? "30px" : "34px", lineHeight: 1.45, maxWidth: "1260px" }}
              >
                Export Tailwind CSS v4 @theme blocks, pure CSS custom properties, JSON manifests, React providers, or zero-dependency HTML decks straight from the studio.
              </p>
              {isReading && (
                <div className="grid grid-cols-3 gap-7 pt-2">
                  <div className="rounded-[20px] border-2 border-hairline bg-surface p-8">
                    <div className="text-[30px] font-semibold text-ink-bright">Tailwind v4</div>
                    <p className="mt-2 text-[24px] text-ink-muted">
                      @theme inline CSS custom property bindings
                    </p>
                  </div>
                  <div className="rounded-[20px] border-2 border-hairline bg-surface p-8">
                    <div className="text-[30px] font-semibold text-ink-bright">CSS &amp; JSON</div>
                    <p className="mt-2 text-[24px] text-ink-muted">
                      Root variables and audited contrast manifest
                    </p>
                  </div>
                  <div className="rounded-[20px] border-2 border-hairline bg-surface p-8">
                    <div className="text-[30px] font-semibold text-ink-bright">React &amp; Deck</div>
                    <p className="mt-2 text-[24px] text-ink-muted">
                      SignatureProvider TSX and fixed 1920x1080 HTML
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Inline SVG Diagrams Header + Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <h2 className="text-xl font-semibold text-ink-bright">Editorial inline SVG diagrams</h2>
          <p className="text-sm text-ink-muted">
            Strict orthogonal connectors (r=8), accessible title and description metadata, and active design-system font tokens.
          </p>
        </div>
        <SigTabs
          items={DIAGRAM_TABS}
          activeId={diagramFilter}
          onChange={setDiagramFilter}
          ariaLabel="Filter architecture diagrams"
          compact
        />
      </div>

      <div className={diagramFilter === "all" ? "grid grid-cols-1 gap-6 xl:grid-cols-2" : "grid grid-cols-1 gap-6"}>
        {showCascade && (
          <section className="flex flex-col gap-3 rounded-card border border-hairline bg-surface sig-card-pad">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-ink-bright">Token cascade architecture</h3>
                <p className="text-xs text-ink-muted">How flavor tokens flow orthogonally into Tailwind v4 and exports.</p>
              </div>
              <SigButton
                variant="secondary"
                size="sm"
                onClick={() => exportSvg(archSvgRef, `signature-v2-cascade-${safeFlavorKey}.svg`)}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                SVG
              </SigButton>
            </div>

            <div className="overflow-x-auto rounded-ui border border-hairline bg-canvas p-3">
              <svg
                ref={archSvgRef}
                viewBox="0 0 680 312"
                width="100%"
                role="img"
                aria-labelledby={`${uid}-cascade-title ${uid}-cascade-desc`}
                xmlns="http://www.w3.org/2000/svg"
              >
                <title id={`${uid}-cascade-title`}>Token cascade architecture</title>
                <desc id={`${uid}-cascade-desc`}>
                  Flow from Flavor Presets, Reactive Axes, and Live Overrides into Tailwind v4 theme inline tokens and out to React Primitives, WCAG 2.2 Audit, and Bundle Exports.
                </desc>
                <defs>
                  <marker
                    id={`${uid}-cascade-arrow`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 1 L 9 5 L 1 9 z" fill={muted} />
                  </marker>
                </defs>

                <rect x="0" y="0" width="680" height="312" rx="12" fill={bg} />

                {/* Orthogonal r=8 elbow connectors with arrowheads */}
                <g stroke={muted} strokeWidth="1.5" fill="none" markerEnd={`url(#${uid}-cascade-arrow)`}>
                  <path d="M 192 72 L 214 72 Q 222 72 222 80 L 222 124 Q 222 132 230 132 L 246 132" />
                  <path d="M 192 156 L 246 156" />
                  <path d="M 192 240 L 214 240 Q 222 240 222 232 L 222 188 Q 222 180 230 180 L 246 180" />
                  <path d="M 428 132 L 450 132 Q 458 132 458 124 L 458 80 Q 458 72 466 72 L 482 72" />
                  <path d="M 428 156 L 482 156" />
                  <path d="M 428 180 L 450 180 Q 458 180 458 188 L 458 232 Q 458 240 466 240 L 482 240" />
                </g>

                {/* Left inputs (3 nodes) */}
                <rect x="28" y="40" width="164" height="64" rx="8" fill={surface} stroke={muted} strokeOpacity="0.4" />
                <text x="110" y="66" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>Flavor Presets</text>
                <text x="110" y="86" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>Mocha, OLED, Light, Ink</text>

                <rect x="28" y="124" width="164" height="64" rx="8" fill={surface} stroke={muted} strokeOpacity="0.4" />
                <text x="110" y="150" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>Reactive Axes</text>
                <text x="110" y="170" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>radius, density, font</text>

                <rect x="28" y="208" width="164" height="64" rx="8" fill={surface} stroke={muted} strokeOpacity="0.4" />
                <text x="110" y="234" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>Live Overrides</text>
                <text x="110" y="254" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>color pickers + hex</text>

                {/* Center focal node (1 accent node) */}
                <rect x="252" y="104" width="176" height="104" rx="12" fill={accent} />
                <text x="340" y="140" textAnchor="middle" fill={onAccent} fontSize="15" fontWeight="700" fontFamily={stageFontVars.heading}>Tailwind v4</text>
                <text x="340" y="160" textAnchor="middle" fill={onAccent} fontSize="12" fontFamily={stageFontVars.mono}>@theme inline</text>
                <text x="340" y="180" textAnchor="middle" fill={onAccent} fontSize="11" fontFamily={stageFontVars.body}>CSS custom properties</text>

                {/* Right outputs (3 nodes) */}
                <rect x="488" y="40" width="164" height="64" rx="8" fill={inset} stroke={accentAlt} strokeWidth="1.5" />
                <text x="570" y="66" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>React Primitives</text>
                <text x="570" y="86" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>bg-surface / text-ink</text>

                <rect x="488" y="124" width="164" height="64" rx="8" fill={inset} stroke={muted} strokeOpacity="0.4" />
                <text x="570" y="150" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>WCAG 2.2 Audit</text>
                <text x="570" y="170" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>{contrastReport.summary.passed}/{contrastReport.summary.total} checks passing</text>

                <rect x="488" y="208" width="164" height="64" rx="8" fill={inset} stroke={muted} strokeOpacity="0.4" />
                <text x="570" y="234" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>Bundle Exports</text>
                <text x="570" y="254" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>CSS, JSON, TSX, Deck</text>

                <text x="340" y="294" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.body}>
                  Active flavor: {flavor.name} ({flavor.scheme})
                </text>
              </svg>
            </div>
          </section>
        )}

        {showGates && (
          <section className="flex flex-col gap-3 rounded-card border border-hairline bg-surface sig-card-pad">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-ink-bright">Quality & motion gate pipeline</h3>
                <p className="text-xs text-ink-muted">Core zero-dependency checks stay green alongside v2.</p>
              </div>
              <SigButton
                variant="secondary"
                size="sm"
                onClick={() => exportSvg(gateSvgRef, `signature-v2-gates-${safeFlavorKey}.svg`)}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                SVG
              </SigButton>
            </div>

            <div className="overflow-x-auto rounded-ui border border-hairline bg-canvas p-3">
              <svg
                ref={gateSvgRef}
                viewBox="0 0 680 312"
                width="100%"
                role="img"
                aria-labelledby={`${uid}-gates-title ${uid}-gates-desc`}
                xmlns="http://www.w3.org/2000/svg"
              >
                <title id={`${uid}-gates-title`}>Quality and motion gate pipeline</title>
                <desc id={`${uid}-gates-desc`}>
                  Sequential verification stages from Core CSS, Motion Treaty, and A11y Audit into Ship v2 build, with a return verification loop.
                </desc>
                <defs>
                  <marker
                    id={`${uid}-gate-arrow`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 1 L 9 5 L 1 9 z" fill={muted} />
                  </marker>
                </defs>

                <rect x="0" y="0" width="680" height="312" rx="12" fill={bg} />

                <g stroke={muted} strokeWidth="1.5" fill="none" markerEnd={`url(#${uid}-gate-arrow)`}>
                  <path d="M 176 120 L 204 120" />
                  <path d="M 352 120 L 380 120" />
                  <path d="M 528 120 L 548 120" />
                  <path
                    d="M 600 164 L 600 200 Q 600 208 592 208 L 112 208 Q 104 208 104 200 L 104 170"
                    strokeDasharray="4 4"
                  />
                </g>

                <rect x="32" y="76" width="144" height="88" rx="8" fill={surface} stroke={muted} strokeOpacity="0.4" />
                <text x="104" y="108" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>Core CSS</text>
                <text x="104" y="128" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>cascade lock</text>
                <text x="104" y="146" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>0 runtime deps</text>

                <rect x="208" y="76" width="144" height="88" rx="8" fill={surface} stroke={muted} strokeOpacity="0.4" />
                <text x="280" y="108" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>Motion Treaty</text>
                <text x="280" y="128" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>GPU-only props</text>
                <text x="280" y="146" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>bounce: 0</text>

                <rect x="384" y="76" width="144" height="88" rx="8" fill={surface} stroke={muted} strokeOpacity="0.4" />
                <text x="456" y="108" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>A11y Audit</text>
                <text x="456" y="128" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>WCAG 2.2 AA</text>
                <text x="456" y="146" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>native dialog</text>

                <rect x="552" y="76" width="96" height="88" rx="8" fill={accentAlt} />
                <text x="600" y="114" textAnchor="middle" fill={onAccent} fontSize="14" fontWeight="700" fontFamily={stageFontVars.heading}>Ship</text>
                <text x="600" y="135" textAnchor="middle" fill={onAccent} fontSize="11" fontFamily={stageFontVars.mono}>v2 build</text>

                <text x="340" y="244" textAnchor="middle" fill={ink} fontSize="12" fontFamily={stageFontVars.body}>
                  Feedback loop keeps core css/, tokens.json, react/, and wc/ intact
                </text>
                <text x="340" y="268" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>
                  verify:style, verify:motion, verify:contrast, v2:build
                </text>
              </svg>
            </div>
          </section>
        )}

        {showBoundary && (
          <section
            className={[
              "flex flex-col gap-3 rounded-card border border-hairline bg-surface sig-card-pad",
              diagramFilter === "all" ? "xl:col-span-2" : "",
            ].join(" ")}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-ink-bright">
                  Security & motion boundary flow
                </h3>
                <p className="text-xs text-ink-muted">
                  Prototype-pollution checks, CSP-hardened deck exports, and reduced-motion enforcement.
                </p>
              </div>
              <SigButton
                variant="secondary"
                size="sm"
                onClick={() => exportSvg(boundarySvgRef, `signature-v2-boundary-${safeFlavorKey}.svg`)}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                SVG
              </SigButton>
            </div>

            <div className="overflow-x-auto rounded-ui border border-hairline bg-canvas p-3">
              <svg
                ref={boundarySvgRef}
                viewBox="0 0 880 280"
                width="100%"
                role="img"
                aria-labelledby={`${uid}-boundary-title ${uid}-boundary-desc`}
                xmlns="http://www.w3.org/2000/svg"
              >
                <title id={`${uid}-boundary-title`}>Security and motion boundary flow</title>
                <desc id={`${uid}-boundary-desc`}>
                  Data flows from Untrusted Storage through Input Guard into dual Enforcement Gates for MotionConfig and CSP Export, producing a Safe Runtime.
                </desc>
                <defs>
                  <marker
                    id={`${uid}-boundary-arrow`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 1 L 9 5 L 1 9 z" fill={muted} />
                  </marker>
                </defs>

                <rect x="0" y="0" width="880" height="280" rx="12" fill={bg} />

                {/* Orthogonal connectors */}
                <g stroke={muted} strokeWidth="1.5" fill="none" markerEnd={`url(#${uid}-boundary-arrow)`}>
                  <path d="M 196 140 L 244 140" />
                  <path d="M 424 124 L 448 124 Q 456 124 456 116 L 456 80 Q 456 72 464 72 L 484 72" />
                  <path d="M 424 156 L 448 156 Q 456 156 456 164 L 456 200 Q 456 208 464 208 L 484 208" />
                  <path d="M 672 72 L 696 72 Q 704 72 704 80 L 704 116 Q 704 124 712 124 L 728 124" />
                  <path d="M 672 208 L 696 208 Q 704 208 704 200 L 704 164 Q 704 156 712 156 L 728 156" />
                </g>

                {/* Node 1: Untrusted Input */}
                <rect x="32" y="100" width="164" height="80" rx="8" fill={surface} stroke={muted} strokeOpacity="0.4" />
                <text x="114" y="132" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>Stored State</text>
                <text x="114" y="152" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>localStorage JSON</text>
                <text x="114" y="168" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>&lt;= 64 KiB cap</text>

                {/* Node 2: Focal Guard (accent 1 of 2) */}
                <rect x="248" y="96" width="176" height="88" rx="10" fill={accent} />
                <text x="336" y="130" textAnchor="middle" fill={onAccent} fontSize="14" fontWeight="700" fontFamily={stageFontVars.heading}>Input Guard</text>
                <text x="336" y="150" textAnchor="middle" fill={onAccent} fontSize="11" fontFamily={stageFontVars.mono}>hasUnsafeKeys()</text>
                <text x="336" y="166" textAnchor="middle" fill={onAccent} fontSize="11" fontFamily={stageFontVars.mono}>Object.hasOwn + hex</text>

                {/* Node 3: Motion Enforcement */}
                <rect x="488" y="36" width="184" height="72" rx="8" fill={inset} stroke={muted} strokeOpacity="0.45" />
                <text x="580" y="66" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>Motion Treaty</text>
                <text x="580" y="86" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>GPU-only + grid-rows</text>

                {/* Node 4: Export & CSP */}
                <rect x="488" y="172" width="184" height="72" rx="8" fill={inset} stroke={muted} strokeOpacity="0.45" />
                <text x="580" y="202" textAnchor="middle" fill={bright} fontSize="13" fontWeight="600" fontFamily={stageFontVars.heading}>Export &amp; CSP</text>
                <text x="580" y="222" textAnchor="middle" fill={muted} fontSize="11" fontFamily={stageFontVars.mono}>sanitized names + CSP</text>

                {/* Node 5: Safe Output (accent 2 of 2) */}
                <rect x="732" y="100" width="116" height="80" rx="10" fill={accentAlt} />
                <text x="790" y="134" textAnchor="middle" fill={onAccent} fontSize="13" fontWeight="700" fontFamily={stageFontVars.heading}>Verified UI</text>
                <text x="790" y="154" textAnchor="middle" fill={onAccent} fontSize="11" fontFamily={stageFontVars.mono}>{contrastReport.summary.passed}/{contrastReport.summary.total} WCAG</text>
              </svg>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
