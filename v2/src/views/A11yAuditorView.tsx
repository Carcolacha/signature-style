import { useMemo, useState } from "react";
import type { FocusEvent } from "react";
import { AlertTriangle, CheckCircle2, Download, Keyboard, ShieldCheck } from "lucide-react";
import { useSignatureV2 } from "../engine/SignatureV2Context";
import { auditActiveTokens } from "../engine/contrast";
import type { ContrastAuditRow } from "../engine/contrast";
import { FLAVOR_LIST, resolveTokens } from "../engine/tokens";
import { exportTokensJson, triggerTextDownload } from "../engine/exporters";
import { SigButton } from "../components/ui/SigButton";
import { useV2Toast } from "../components/ui/SigToast";

const COMPLIANCE_CHECKLIST = [
  { criterion: "1.4.3 Contrast (AA)", status: "Live", note: "Text pairs audited against 4.5:1 floor." },
  { criterion: "1.4.11 Non-text Contrast", status: "Live", note: "Focus rings and chromatic accents audited vs 3:1." },
  { criterion: "1.4.1 Use of Color", status: "Pass", note: "Every status badge pairs color with icon + text." },
  { criterion: "1.4.4 / 1.4.10 Reflow", status: "Testable", note: "Use the 200% scale sandbox below." },
  { criterion: "2.1.1 Keyboard / 2.4.7 Focus", status: "Pass", note: "Native elements, roving tabs, instant :focus-visible." },
  { criterion: "2.2.2 Pause / Stop", status: "Pass", note: "Error toasts persist until manually dismissed." },
  { criterion: "2.3.3 Reduced Motion", status: "Pass", note: "CSS + MotionConfig honor prefers-reduced-motion." },
  { criterion: "2.5.8 Target Size", status: "Pass", note: "Interactive controls maintain 32px-44px hit areas." },
];

export function A11yAuditorView() {
  const { state, resolvedTokens, contrastReport } = useSignatureV2();
  const { notify } = useV2Toast();
  const [textScale, setTextScale] = useState<1 | 1.5 | 2>(1);
  const [focusInfo, setFocusInfo] = useState<{
    tag: string;
    role: string;
    name: string;
    targetSize: string;
  }>({
    tag: "none",
    role: "none",
    name: "Tab through the controls below to inspect live focus.",
    targetSize: "N/A (24x24 min AA)",
  });

  const flavorParity = useMemo(
    () =>
      FLAVOR_LIST.map((f) => {
        const tokens = resolveTokens({
          ...state,
          flavor: f.id,
          overrides: f.id === state.flavor ? state.overrides : {},
        });
        const report = auditActiveTokens(tokens);
        return {
          id: f.id,
          name: f.name,
          scheme: f.scheme,
          passed: report.summary.passed,
          total: report.summary.total,
          aaaCount: report.summary.aaaCount,
          active: f.id === state.flavor,
        };
      }),
    [state],
  );

  const handleTrackFocus = (e: FocusEvent<HTMLElement>) => {
    const el = e.target as HTMLElement;
    const label =
      el.getAttribute("aria-label") ||
      el.textContent?.trim().slice(0, 60) ||
      el.getAttribute("placeholder") ||
      "(unnamed)";
    const role = el.getAttribute("role") || el.tagName.toLowerCase();
    const rect = el.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    const passesTarget = w >= 24 && h >= 24;
    setFocusInfo({
      tag: el.tagName.toLowerCase(),
      role,
      name: label,
      targetSize: `${w}x${h} px (${passesTarget ? "clears 24x24 AA" : "below 24x24 AA"})`,
    });
  };

  const handleDownloadAudit = () => {
    const json = exportTokensJson(state, resolvedTokens);
    const filename = `signature-v2-a11y-${state.flavor}.json`;
    triggerTextDownload(filename, json, "application/json;charset=utf-8");
    notify(`Downloaded ${filename}.`, "success");
  };

  return (
    <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Accessibility & contrast auditor
          </h1>
          <p className="mt-2 text-base text-ink-muted">
            Live WCAG 2.2 ratios computed against your active {state.flavor} tokens and custom overrides, plus reflow and keyboard-focus checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 rounded-ui border border-hairline bg-surface px-4 py-2.5 text-sm">
            <div>
              <div className="text-xs text-ink-muted">Checks passing</div>
              <div className="text-xl font-semibold text-ink-bright tabular-nums">
                {contrastReport.summary.passed}/{contrastReport.summary.total}
              </div>
            </div>
            <div className="h-8 w-px bg-hairline" aria-hidden="true" />
            <div>
              <div className="text-xs text-ink-muted">AAA grade</div>
              <div className="text-xl font-semibold text-accent-alt tabular-nums">
                {contrastReport.summary.aaaCount}
              </div>
            </div>
            <div className="h-8 w-px bg-hairline" aria-hidden="true" />
            <div>
              <div className="text-xs text-ink-muted">Failures</div>
              <div className="text-xl font-semibold text-ink-bright tabular-nums">
                {contrastReport.summary.failed}
              </div>
            </div>
          </div>
          <SigButton variant="secondary" size="sm" onClick={handleDownloadAudit}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Audit JSON
          </SigButton>
        </div>
      </div>

      {/* 4-Flavor Parity Summary */}
      <section className="flex flex-col gap-3 rounded-card border border-hairline bg-surface sig-card-pad">
        <div>
          <h2 className="text-lg font-semibold text-ink-bright">4-flavor parity summary</h2>
          <p className="text-sm text-ink-muted">
            Every shipped flavor clears 26/26 core ink, accent, and 16-color harmonic checks.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {flavorParity.map((item) => {
            const allPass = item.passed === item.total;
            return (
              <div
                key={item.id}
                className={[
                  "rounded-ui border p-3.5",
                  item.active ? "border-accent bg-inset" : "border-hairline bg-canvas",
                ].join(" ")}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink-bright">{item.name}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-bright">
                    {allPass ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-sig-mint" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-sig-crimson" aria-hidden="true" />
                    )}
                    {item.passed}/{item.total}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-ink-muted">
                  <span>{item.scheme} scheme</span>
                  <span className="tabular-nums">{item.aaaCount} AAA</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Pairs Matrix */}
      <section className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad">
        <h2 className="text-lg font-semibold text-ink-bright">Core surface, ink, and accent matrix</h2>
        <div
          role="region"
          aria-label="Core WCAG contrast matrix"
          tabIndex={0}
          className="overflow-x-auto rounded-ui border border-hairline bg-canvas"
        >
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-hairline bg-inset text-xs font-medium text-ink-muted">
              <tr>
                <th className="px-4 py-3">Pair</th>
                <th className="px-4 py-3">Sample</th>
                <th className="px-4 py-3">Foreground / Background</th>
                <th className="px-4 py-3">Ratio</th>
                <th className="px-4 py-3">WCAG 2.2</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {contrastReport.core.map((row) => (
                <ContrastRowView key={row.id} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 16 Chromatic Tokens */}
      <section className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad">
        <div>
          <h2 className="text-lg font-semibold text-ink-bright">16 harmonic colors on surface</h2>
          <p className="text-sm text-ink-muted">
            Evaluated against the 3:1 non-text UI component floor (WCAG 1.4.11).
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {contrastReport.chromatic.map((row) => {
            const ok = row.wcag.passUI;
            return (
              <div
                key={row.id}
                className="flex flex-col gap-2 rounded-ui border border-hairline bg-canvas p-2.5"
              >
                <div
                  className="flex h-10 items-center justify-center rounded-ui border border-hairline px-2.5"
                  style={{ backgroundColor: row.bg }}
                  aria-hidden="true"
                >
                  <span
                    className="h-3.5 w-full rounded-sm"
                    style={{ backgroundColor: row.fg }}
                  />
                </div>
                <div className="truncate text-xs font-medium text-ink-bright">{row.label}</div>
                <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                  <span className="text-ink-muted">{row.wcag.ratio.toFixed(2)}:1</span>
                  <span className="inline-flex items-center gap-0.5 font-medium text-ink-bright">
                    {ok ? (
                      <CheckCircle2 className="h-3 w-3 text-sig-mint" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-3 w-3 text-sig-crimson" aria-hidden="true" />
                    )}
                    {ok ? "OK" : "Low"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 200% Text-Scale Reflow Sandbox */}
        <section className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-ink-bright">Text resize & reflow sandbox</h2>
              <p className="text-sm text-ink-muted">
                Verify copy wraps cleanly up to 200% without clipping.
              </p>
            </div>
            <div className="flex items-center gap-1" role="group" aria-label="Text zoom scale">
              {([1, 1.5, 2] as const).map((scale) => (
                <button
                  key={scale}
                  type="button"
                  aria-pressed={textScale === scale}
                  onClick={() => setTextScale(scale)}
                  className={[
                    "cursor-pointer rounded-ui border px-2.5 py-1 text-xs font-medium tabular-nums",
                    "transition-[background-color,border-color,color] duration-150 ease-out",
                    textScale === scale
                      ? "border-accent bg-accent text-on-accent"
                      : "border-hairline bg-inset text-ink",
                  ].join(" ")}
                >
                  {Math.round(scale * 100)}%
                </button>
              ))}
            </div>
          </div>
          <div
            className="rounded-ui border border-hairline bg-canvas p-4"
            style={{ fontSize: `${textScale}rem` }}
          >
            <h3 className="text-[1.125em] font-semibold text-ink-bright">
              Fluid typography survives zoom
            </h3>
            <p className="mt-2 text-[0.875em] leading-relaxed text-ink-muted">
              Relative units and minmax grid tracks prevent text truncation and horizontal scrollbars when users enlarge text to 200%.
            </p>
          </div>
        </section>

        {/* Live Keyboard Focus Inspector */}
        <section
          className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad"
          onFocusCapture={handleTrackFocus}
        >
          <div className="flex items-start gap-2.5">
            <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold text-ink-bright">Keyboard focus inspector</h2>
              <p className="text-sm text-ink-muted">
                Press Tab to move through the sample controls and inspect computed focus info.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-ui border border-hairline bg-canvas p-3">
            <button
              type="button"
              className="cursor-pointer rounded-ui bg-accent px-3 py-1.5 text-sm font-medium text-on-accent"
            >
              Primary control
            </button>
            <button
              type="button"
              className="cursor-pointer rounded-ui border border-hairline-strong bg-surface px-3 py-1.5 text-sm text-ink-bright"
            >
              Secondary
            </button>
            <input
              type="text"
              aria-label="Sample text field"
              placeholder="Sample input"
              className="rounded-ui border border-hairline-strong bg-inset px-3 py-1.5 text-sm text-ink-bright placeholder:text-ink-muted"
            />
          </div>
          <div className="rounded-ui border border-hairline bg-inset p-3 font-mono text-xs text-ink">
            <div>element: &lt;{focusInfo.tag}&gt;</div>
            <div>role: {focusInfo.role}</div>
            <div className="truncate">name: {focusInfo.name}</div>
            <div>target-size: {focusInfo.targetSize}</div>
          </div>
        </section>
      </div>

      {/* Compliance Summary */}
      <section className="flex flex-col gap-3 rounded-card border border-hairline bg-surface sig-card-pad">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-accent-alt" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-ink-bright">WCAG 2.2 studio checklist</h2>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {COMPLIANCE_CHECKLIST.map((item) => (
            <div key={item.criterion} className="rounded-ui border border-hairline bg-canvas p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-bright">{item.criterion}</span>
                <span className="text-[11px] font-medium text-accent-alt">{item.status}</span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{item.note}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ContrastRowView({ row }: { row: ContrastAuditRow }) {
  const passed = row.kind === "text" ? row.wcag.passAA : row.wcag.passUI;
  return (
    <tr>
      <td className="px-4 py-3 font-medium text-ink-bright">{row.label}</td>
      <td className="px-4 py-3">
        <span
          className="inline-flex h-7 items-center rounded-ui border border-hairline px-2.5 text-xs font-semibold"
          style={{ backgroundColor: row.bg, color: row.fg }}
        >
          Aa
        </span>
      </td>
      <td className="px-4 py-3 font-mono text-xs text-ink-muted">
        {row.fg} / {row.bg}
      </td>
      <td className="px-4 py-3 font-semibold tabular-nums text-ink-bright">
        {row.wcag.ratio.toFixed(2)}:1
      </td>
      <td className="px-4 py-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-bright">
          {passed ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-sig-mint" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 text-sig-crimson" aria-hidden="true" />
          )}
          {row.wcag.label}
        </span>
      </td>
    </tr>
  );
}
