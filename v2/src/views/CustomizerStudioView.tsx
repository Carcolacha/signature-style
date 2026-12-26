import { useMemo, useState } from "react";
import { Check, Copy, Download, RotateCcw } from "lucide-react";
import { useSignatureV2 } from "../engine/SignatureV2Context";
import {
  CHROMATIC_TOKEN_KEYS,
  CORE_TOKEN_META,
  DENSITY_PRESETS,
  FLAVOR_LIST,
  FONT_PAIRINGS,
  MOTION_SCALES,
  RADIUS_PRESETS,
  isValidHex,
} from "../engine/tokens";
import type { ColorTokenKey, MotionScale } from "../engine/tokens";
import {
  exportPureCss,
  exportReactProviderTsx,
  exportTailwindV4Css,
  exportTokensJson,
  triggerTextDownload,
} from "../engine/exporters";
import { SigButton } from "../components/ui/SigButton";
import { SigTabs } from "../components/ui/SigTabs";
import { SigIconSwap } from "../components/ui/SigIconSwap";
import { useV2Toast } from "../components/ui/SigToast";

type ExportTabId = "tailwind" | "css" | "json" | "react";

const EXPORT_TABS: ReadonlyArray<{ id: ExportTabId; label: string }> = [
  { id: "tailwind", label: "Tailwind v4" },
  { id: "css", label: "CSS Vars" },
  { id: "json", label: "JSON" },
  { id: "react", label: "React TSX" },
];

export function CustomizerStudioView() {
  const {
    state,
    resolvedTokens,
    contrastReport,
    overrideCount,
    setFlavor,
    setOverride,
    clearOverride,
    resetOverrides,
    resetAll,
    setRadius,
    setDensity,
    setFont,
    setMotionMode,
    setMotionScale,
  } = useSignatureV2();
  const { notify } = useV2Toast();

  const [exportTab, setExportTab] = useState<ExportTabId>("tailwind");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [previewRange, setPreviewRange] = useState(68);
  const [previewChecked, setPreviewChecked] = useState(true);

  const exportContent = useMemo(() => {
    if (exportTab === "tailwind") return exportTailwindV4Css(state, resolvedTokens);
    if (exportTab === "css") return exportPureCss(state, resolvedTokens);
    if (exportTab === "json") return exportTokensJson(state, resolvedTokens);
    return exportReactProviderTsx(state, resolvedTokens);
  }, [exportTab, state, resolvedTokens]);

  const exportFilename =
    exportTab === "tailwind"
      ? `signature-v2-${state.flavor}.tailwind.css`
      : exportTab === "css"
        ? `signature-v2-${state.flavor}.css`
        : exportTab === "json"
          ? `signature-v2-${state.flavor}.tokens.json`
          : `SignatureProvider.tsx`;

  const handleCopy = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      notify(`Copied ${label}.`, "success");
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      notify("Clipboard access is unavailable in this browser context.", "error");
    }
  };

  const coreOverrideCount = useMemo(
    () => CORE_TOKEN_META.filter((m) => Object.hasOwn(state.overrides, m.key)).length,
    [state.overrides],
  );

  const resetCoreOverrides = () => {
    for (const m of CORE_TOKEN_META) {
      if (Object.hasOwn(state.overrides, m.key)) {
        clearOverride(m.key);
      }
    }
  };

  const quickChecks = useMemo(
    () =>
      contrastReport.core.filter((r) =>
        ["ink-surface", "muted-surface", "accent-on"].includes(r.id),
      ),
    [contrastReport.core],
  );

  return (
    <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Customize your design engine
          </h1>
          <p className="mt-2 text-base text-ink-muted">
            Edit surfaces, accents, geometry, density, typography, and motion while checking WCAG contrast live. Export ready-to-paste Tailwind CSS v4 tokens in one click.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {overrideCount > 0 && (
            <SigButton variant="secondary" size="sm" onClick={resetOverrides}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset {overrideCount} override{overrideCount === 1 ? "" : "s"}
            </SigButton>
          )}
          <SigButton variant="ghost" size="sm" onClick={resetAll}>
            Reset defaults
          </SigButton>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Left Controls Rail */}
        <section
          aria-label="Theme customization controls"
          className="flex flex-col gap-5 rounded-card border border-hairline bg-surface sig-card-pad"
        >
          {/* Flavors */}
          <div className="flex flex-col gap-2.5">
            <h2 className="text-sm font-semibold text-ink-bright">Surface flavor</h2>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Surface flavor presets">
              {FLAVOR_LIST.map((f) => {
                const active = state.flavor === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFlavor(f.id)}
                    className={[
                      "flex cursor-pointer flex-col gap-2 rounded-ui border p-2.5 text-left",
                      "transition-[border-color,background-color] duration-150 ease-out",
                      active
                        ? "border-accent bg-inset text-ink-bright"
                        : "border-hairline bg-canvas text-ink hover:border-hairline-strong",
                    ].join(" ")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{f.name}</span>
                      <span className="flex items-center gap-1" aria-hidden="true">
                        <span
                          className="h-3 w-3 rounded-full border border-hairline-strong"
                          style={{ backgroundColor: f.core["--bg-base"] }}
                        />
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: f.core["--color-cake-primary"] }}
                        />
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: f.core["--color-cake-secondary"] }}
                        />
                      </span>
                    </div>
                    <span className="text-xs text-ink-muted leading-snug">{f.tagline}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Color Token Pickers */}
          <div className="flex flex-col gap-2.5 border-t border-hairline pt-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink-bright">Core color tokens</h2>
              {coreOverrideCount > 0 && (
                <button
                  type="button"
                  onClick={resetCoreOverrides}
                  className="cursor-pointer rounded-ui px-2 py-0.5 text-xs font-medium text-accent hover:bg-inset"
                >
                  Reset core
                </button>
              )}
            </div>
            <p className="font-mono text-[11px] text-ink-muted">
              @theme inline maps --color-* utilities to active CSS vars
            </p>
            <div className="flex flex-col gap-2">
              {CORE_TOKEN_META.map((meta) => {
                const val = resolvedTokens[meta.key];
                const isOverridden = Object.hasOwn(state.overrides, meta.key);
                return (
                  <ColorTokenRow
                    key={meta.key}
                    tokenKey={meta.key}
                    label={meta.label}
                    tailwind={meta.tailwind}
                    value={val}
                    isOverridden={isOverridden}
                    onChange={(hex) => setOverride(meta.key, hex)}
                    onReset={() => clearOverride(meta.key)}
                  />
                );
              })}
            </div>
          </div>

          {/* Radius */}
          <div className="flex flex-col gap-2 border-t border-hairline pt-4">
            <h2 className="text-sm font-semibold text-ink-bright">Corner radius</h2>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Corner radius">
              {RADIUS_PRESETS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={state.radius === r.id}
                  onClick={() => setRadius(r.id)}
                  className={[
                    "cursor-pointer rounded-ui border px-2 py-1.5 text-xs font-medium",
                    "transition-[background-color,border-color,color] duration-150 ease-out",
                    state.radius === r.id
                      ? "border-accent bg-accent text-on-accent"
                      : "border-hairline bg-inset text-ink hover:border-hairline-strong",
                  ].join(" ")}
                >
                  {r.id === "standard" ? "8px" : r.id === "sharp" ? "0px" : "12px"}
                </button>
              ))}
            </div>
          </div>

          {/* Density */}
          <div className="flex flex-col gap-2 border-t border-hairline pt-4">
            <h2 className="text-sm font-semibold text-ink-bright">Workspace density</h2>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Workspace density">
              {DENSITY_PRESETS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={state.density === d.id}
                  onClick={() => setDensity(d.id)}
                  className={[
                    "cursor-pointer rounded-ui border px-2 py-1.5 text-xs font-medium",
                    "transition-[background-color,border-color,color] duration-150 ease-out",
                    state.density === d.id
                      ? "border-accent bg-accent text-on-accent"
                      : "border-hairline bg-inset text-ink hover:border-hairline-strong",
                  ].join(" ")}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Typography */}
          <div className="flex flex-col gap-2 border-t border-hairline pt-4">
            <label htmlFor="sig-v2-font" className="text-sm font-semibold text-ink-bright">
              Heading typeface
            </label>
            <select
              id="sig-v2-font"
              value={state.font}
              onChange={(e) => setFont(e.target.value as typeof state.font)}
              className="w-full rounded-ui border border-hairline-strong bg-inset px-3 py-2 text-sm text-ink-bright"
            >
              {FONT_PAIRINGS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {/* Motion */}
          <div className="flex flex-col gap-2 border-t border-hairline pt-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink-bright">Motion</h2>
              <button
                type="button"
                aria-pressed={state.motionMode === "reduced"}
                onClick={() =>
                  setMotionMode(state.motionMode === "reduced" ? "live" : "reduced")
                }
                className={[
                  "cursor-pointer rounded-ui border px-2.5 py-1 text-xs font-medium",
                  "transition-[background-color,border-color,color] duration-150 ease-out",
                  state.motionMode === "reduced"
                    ? "border-accent bg-accent text-on-accent"
                    : "border-hairline bg-inset text-ink",
                ].join(" ")}
              >
                {state.motionMode === "reduced" ? "Reduced" : "Live"}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Motion time scale">
              {MOTION_SCALES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  aria-pressed={state.motionScale === m.value}
                  onClick={() => setMotionScale(m.value as MotionScale)}
                  className={[
                    "cursor-pointer rounded-ui border px-2 py-1.5 text-xs font-medium",
                    "transition-[background-color,border-color,color] duration-150 ease-out",
                    state.motionScale === m.value
                      ? "border-accent-alt bg-accent-alt text-on-accent"
                      : "border-hairline bg-inset text-ink hover:border-hairline-strong",
                  ].join(" ")}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Live Preview & Exporter */}
        <div className="flex min-w-0 flex-col sig-grid-gap">
          {/* Live Surface Stage */}
          <section
            aria-label="Live theme preview surface"
            className="flex flex-col gap-5 rounded-card border border-hairline bg-surface sig-card-pad"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
              <div>
                <h2 className="text-xl font-semibold text-ink-bright">Live surface stage</h2>
                <p className="text-sm text-ink-muted">
                  Native controls, type hierarchy, and spacing update instantly from CSS custom properties.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {quickChecks.map((check) => {
                  const ok = check.wcag.passAA;
                  return (
                    <span
                      key={check.id}
                      className={[
                        "inline-flex items-center gap-1.5 rounded-ui border px-2.5 py-1 text-xs font-medium tabular-nums",
                        ok
                          ? "border-hairline bg-inset text-ink-bright"
                          : "border-sig-crimson bg-inset text-ink-bright",
                      ].join(" ")}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: ok ? "var(--sig-mint)" : "var(--sig-crimson)",
                        }}
                        aria-hidden="true"
                      />
                      <span>
                        {check.id === "ink-surface"
                          ? "Ink"
                          : check.id === "muted-surface"
                            ? "Muted"
                            : "Accent"}{" "}
                        {check.wcag.ratio.toFixed(1)}:1 {check.wcag.label}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-3 rounded-ui border border-hairline bg-canvas p-4">
                <span className="text-xs font-medium text-ink-muted">Workspace metric</span>
                <p className="text-3xl font-semibold text-ink-bright tabular-nums">
                  {contrastReport.summary.passed}/{contrastReport.summary.total}
                </p>
                <p className="text-sm text-ink-muted">
                  Active token pairs clearing their WCAG 2.2 AA or UI 3:1 floor ({contrastReport.summary.aaaCount} at AAA).
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <SigButton variant="primary" size="sm" onClick={() => notify("Primary button uses bg-accent and text-on-accent.", "info")}>
                    Primary action
                  </SigButton>
                  <SigButton variant="secondary" size="sm" onClick={() => notify("Secondary button uses bg-surface and hairline border.", "info")}>
                    Secondary
                  </SigButton>
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-ui border border-hairline bg-canvas p-4">
                <span className="text-xs font-medium text-ink-muted">Native form accents</span>
                <label className="flex flex-col gap-1.5 text-sm text-ink">
                  <span>Intensity ({previewRange}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={previewRange}
                    onChange={(e) => setPreviewRange(Number(e.target.value))}
                    className="w-full cursor-pointer"
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={previewChecked}
                    onChange={(e) => setPreviewChecked(e.target.checked)}
                    className="h-4 w-4 cursor-pointer"
                  />
                  <span>Sync native accent-color with primary token</span>
                </label>
                <div className="flex items-center gap-2 pt-1">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-inset">
                    <div
                      className="h-full origin-left bg-accent-alt transition-[transform] duration-200 ease-out"
                      style={{ transform: `scaleX(${previewRange / 100})` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-ink-muted tabular-nums">
                    {previewRange}%
                  </span>
                </div>
              </div>
            </div>

            {/* 16-Color Chromatic Strip */}
            <div className="flex flex-col gap-2.5 pt-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink-bright">
                  16-color harmonic palette
                </h3>
                <span className="text-xs text-ink-muted">Click any swatch to copy its Tailwind token</span>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {CHROMATIC_TOKEN_KEYS.map((key) => {
                  const short = key.replace("--sig-", "");
                  const tw = `bg-sig-${short}`;
                  const hex = resolvedTokens[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleCopy(key, tw, tw)}
                      title={`Copy ${tw} (${hex})`}
                      className="group flex cursor-pointer flex-col items-start gap-1.5 rounded-ui border border-hairline bg-inset p-1.5 text-left transition-[border-color,transform] duration-150 ease-out enabled:active:scale-[0.96] hover:border-hairline-strong"
                    >
                      <span
                        className="h-7 w-full rounded-ui border border-hairline"
                        style={{ backgroundColor: hex }}
                        aria-hidden="true"
                      />
                      <span className="w-full truncate text-[11px] font-medium text-ink">
                        {copiedKey === key ? "Copied" : short}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 1-Click Exporter */}
          <section
            aria-label="Token exporter"
            className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SigTabs
                items={EXPORT_TABS}
                activeId={exportTab}
                onChange={setExportTab}
                ariaLabel="Export format"
                compact
              />
              <div className="flex items-center gap-2">
                <SigButton
                  variant="secondary"
                  size="sm"
                  onClick={() => handleCopy("export", exportContent, exportFilename)}
                >
                  <SigIconSwap iconKey={copiedKey === "export" ? "copied" : "copy"}>
                    {copiedKey === "export" ? (
                      <Check className="h-3.5 w-3.5 text-accent-alt" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </SigIconSwap>
                  <span>{copiedKey === "export" ? "Copied" : "Copy"}</span>
                </SigButton>
                <SigButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    triggerTextDownload(exportFilename, exportContent);
                    notify(`Downloaded ${exportFilename}.`, "success");
                  }}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </SigButton>
              </div>
            </div>

            <pre
              role="region"
              aria-label="Generated CSS tokens"
              tabIndex={0}
              className="max-h-96 overflow-auto rounded-ui border border-hairline bg-canvas p-4 font-mono text-xs leading-relaxed text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <code>{exportContent}</code>
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}

interface ColorTokenRowProps {
  tokenKey: ColorTokenKey;
  label: string;
  tailwind: string;
  value: string;
  isOverridden: boolean;
  onChange: (hex: string) => void;
  onReset: () => void;
}

function ColorTokenRow({
  tokenKey,
  label,
  tailwind,
  value,
  isOverridden,
  onChange,
  onReset,
}: ColorTokenRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const displayValue = editing ? draft : value;

  return (
    <div className="flex items-center gap-2 rounded-ui border border-hairline bg-inset px-2 py-1.5">
      <label
        className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-ui border border-hairline-strong focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent"
        style={{ backgroundColor: isValidHex(value) ? value : "#000000" }}
      >
        <span className="sr-only">Pick color for {label}</span>
        <input
          type="color"
          value={isValidHex(value) ? value : "#000000"}
          onChange={(e) => {
            const upper = e.target.value.toUpperCase();
            setDraft(upper);
            onChange(upper);
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium text-ink-bright">{label}</div>
        <div className="truncate font-mono text-[11px] text-ink-muted" title={`@theme ${tailwind} -> var(${tokenKey})`}>
          {tailwind}
        </div>
      </div>
      <label className="sr-only" htmlFor={`hex-${tokenKey}`}>
        Hex value for {label}
      </label>
      <input
        id={`hex-${tokenKey}`}
        type="text"
        value={displayValue}
        maxLength={7}
        onFocus={() => {
          setEditing(true);
          setDraft(value);
        }}
        onBlur={() => {
          setEditing(false);
          if (isValidHex(draft)) {
            onChange(draft);
          } else {
            setDraft(value);
          }
        }}
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          if (isValidHex(next)) onChange(next);
        }}
        className="w-[74px] rounded-ui border border-hairline bg-canvas px-1.5 py-1 font-mono text-xs text-ink-bright"
      />
      {isOverridden && (
        <button
          type="button"
          onClick={() => {
            setEditing(false);
            onReset();
          }}
          aria-label={`Reset ${label}`}
          className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-ui text-ink-muted hover:bg-canvas hover:text-ink-bright"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
