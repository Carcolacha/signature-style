import { useId, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, ArrowUpDown, Check, Copy, RotateCcw, ShieldCheck } from "lucide-react";
import { SigButton } from "../components/ui/SigButton";
import type { SigButtonSize, SigButtonVariant } from "../components/ui/SigButton";
import { SigDialog } from "../components/ui/SigDialog";
import { SigTabs } from "../components/ui/SigTabs";
import type { SigTabItem } from "../components/ui/SigTabs";
import { SigIconSwap } from "../components/ui/SigIconSwap";
import { useV2Toast } from "../components/ui/SigToast";

type ComponentTab = "buttons" | "dialog" | "tabs" | "form" | "table";
type DemoTabId = "overview" | "tokens" | "notes";
type TableLayerFilter = "All" | "Ink" | "Accent" | "Chromatic";

const COMPONENT_TABS: ReadonlyArray<{ id: ComponentTab; label: string }> = [
  { id: "buttons", label: "Buttons" },
  { id: "dialog", label: "Native Dialog" },
  { id: "tabs", label: "Tabs" },
  { id: "form", label: "Accessible Form" },
  { id: "table", label: "Data Table" },
];

interface TokenRow {
  name: string;
  layer: Exclude<TableLayerFilter, "All">;
  ratio: number;
  status: "Pass" | "Check";
}

const SAMPLE_ROWS: ReadonlyArray<TokenRow> = [
  { name: "--text-main", layer: "Ink", ratio: 10.2, status: "Pass" },
  { name: "--text-bright", layer: "Ink", ratio: 13.8, status: "Pass" },
  { name: "--color-cake-primary", layer: "Accent", ratio: 8.6, status: "Pass" },
  { name: "--sig-cobalt", layer: "Chromatic", ratio: 5.9, status: "Pass" },
  { name: "--sig-crimson", layer: "Chromatic", ratio: 3.7, status: "Check" },
];

export function ComponentWorkbenchView() {
  const { notify } = useV2Toast();
  const demoTabsId = useId();
  const [tab, setTab] = useState<ComponentTab>("buttons");
  const [copied, setCopied] = useState(false);

  // Button props
  const [btnVariant, setBtnVariant] = useState<SigButtonVariant>("primary");
  const [btnSize, setBtnSize] = useState<SigButtonSize>("md");
  const [btnDisabled, setBtnDisabled] = useState(false);
  const [btnStatic, setBtnStatic] = useState(false);
  const [btnLabel, setBtnLabel] = useState("Save changes");

  // Dialog props
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTitle, setDialogTitle] = useState("Publish flavor tokens");
  const [dialogDesc, setDialogDesc] = useState(
    "Your current tokens stay local until you copy or download them.",
  );
  const [dialogDestructive, setDialogDestructive] = useState(false);

  // Nested tabs props
  const [demoTab, setDemoTab] = useState<DemoTabId>("overview");
  const [tabsCompact, setTabsCompact] = useState(false);
  const [tabsShowThird, setTabsShowThird] = useState(true);
  const [tabOverviewLabel, setTabOverviewLabel] = useState("Overview");
  const [tabTokensLabel, setTabTokensLabel] = useState("Tokens");

  const demoTabItems = useMemo<ReadonlyArray<SigTabItem<DemoTabId>>>(() => {
    const base: SigTabItem<DemoTabId>[] = [
      {
        id: "overview",
        label: tabOverviewLabel.trim() || "Overview",
        tabId: `${demoTabsId}-tab-overview`,
        panelId: `${demoTabsId}-panel-overview`,
      },
      {
        id: "tokens",
        label: tabTokensLabel.trim() || "Tokens",
        tabId: `${demoTabsId}-tab-tokens`,
        panelId: `${demoTabsId}-panel-tokens`,
      },
    ];
    if (tabsShowThird) {
      base.push({
        id: "notes",
        label: "Notes",
        tabId: `${demoTabsId}-tab-notes`,
        panelId: `${demoTabsId}-panel-notes`,
      });
    }
    return base;
  }, [demoTabsId, tabOverviewLabel, tabTokensLabel, tabsShowThird]);

  const activeDemoTab: DemoTabId =
    !tabsShowThird && demoTab === "notes" ? "overview" : demoTab;

  // Form state (validate on submit or blur, never disable submit until valid)
  const [email, setEmail] = useState("");
  const [projectName, setProjectName] = useState("");
  const [validationMode, setValidationMode] = useState<"onSubmit" | "onBlur">("onSubmit");
  const [formStatus, setFormStatus] = useState("");
  const [formErrors, setFormErrors] = useState<{ email?: string; projectName?: string }>({});
  const emailRef = useRef<HTMLInputElement | null>(null);
  const projectRef = useRef<HTMLInputElement | null>(null);

  // Table state
  const [sortAsc, setSortAsc] = useState(false);
  const [layerFilter, setLayerFilter] = useState<TableLayerFilter>("All");
  const [tableCompact, setTableCompact] = useState(false);
  const sortedRows = useMemo(
    () =>
      SAMPLE_ROWS.filter((r) => layerFilter === "All" || r.layer === layerFilter).sort((a, b) =>
        sortAsc ? a.ratio - b.ratio : b.ratio - a.ratio,
      ),
    [layerFilter, sortAsc],
  );

  const snippet = useMemo(() => {
    if (tab === "buttons") {
      const props = [
        `variant="${btnVariant}"`,
        `size="${btnSize}"`,
        btnDisabled ? "disabled" : "",
        btnStatic ? "staticMotion" : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `<SigButton ${props}>\n  ${btnLabel || "Action"}\n</SigButton>`;
    }
    if (tab === "dialog") {
      return `<SigDialog\n  open={dialogOpen}\n  onClose={() => setDialogOpen(false)}\n  title="${dialogTitle || "Publish flavor tokens"}"\n  description="${dialogDesc || ""}"\n>\n  <div className="flex justify-end gap-2">\n    <SigButton variant="secondary" autoFocus onClick={() => setDialogOpen(false)}>Cancel</SigButton>\n    <SigButton variant="${dialogDestructive ? "destructive" : "primary"}" onClick={handleConfirm}>\n      ${dialogDestructive ? "Delete tokens" : "Confirm publish"}\n    </SigButton>\n  </div>\n</SigDialog>`;
    }
    if (tab === "tabs") {
      return `<SigTabs\n  ariaLabel="Project sections"\n  activeId={activeTab}\n  onChange={setActiveTab}\n  ${tabsCompact ? "compact\n  " : ""}items={[\n    { id: "overview", label: "${tabOverviewLabel || "Overview"}", tabId: "tab-overview", panelId: "panel-overview" },\n    { id: "tokens", label: "${tabTokensLabel || "Tokens"}", tabId: "tab-tokens", panelId: "panel-tokens" },${tabsShowThird ? `\n    { id: "notes", label: "Notes", tabId: "tab-notes", panelId: "panel-notes" },` : ""}\n  ]}\n/>`;
    }
    if (tab === "form") {
      return `<form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">\n  {/* Validation mode: ${validationMode} — submit stays enabled */}\n  <label htmlFor="wb-project">Project name</label>\n  <input\n    id="wb-project"\n    type="text"\n    name="project"\n    aria-invalid={Boolean(errors.projectName)}\n    aria-describedby={errors.projectName ? "wb-project-err" : undefined}\n  />\n  <SigButton type="submit">Create workspace</SigButton>\n</form>`;
    }
    return `<div role="region" aria-label="Token contrast ratios" tabIndex={0} className="overflow-x-auto rounded-ui border border-hairline">\n  {/* Filter: ${layerFilter}, Sort: ${sortAsc ? "ascending" : "descending"}, Compact: ${String(tableCompact)} */}\n  <table className="w-full text-left ${tableCompact ? "text-xs" : "text-sm"}">...</table>\n</div>`;
  }, [
    tab,
    btnVariant,
    btnSize,
    btnDisabled,
    btnStatic,
    btnLabel,
    dialogTitle,
    dialogDesc,
    dialogDestructive,
    tabsCompact,
    tabOverviewLabel,
    tabTokensLabel,
    tabsShowThird,
    validationMode,
    layerFilter,
    sortAsc,
    tableCompact,
  ]);

  const validateFields = (nextProject: string, nextEmail: string) => {
    const nextErrors: { email?: string; projectName?: string } = {};
    if (!nextProject.trim()) {
      nextErrors.projectName = "Enter a workspace name before continuing.";
    }
    if (!nextEmail.trim() || !nextEmail.includes("@")) {
      nextErrors.email = "Enter a valid email address (for example name@domain.com).";
    }
    return nextErrors;
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors = validateFields(projectName, email);
    setFormErrors(nextErrors);
    if (nextErrors.projectName) {
      setFormStatus("Validation failed: workspace name is required.");
      projectRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      setFormStatus("Validation failed: valid email address is required.");
      emailRef.current?.focus();
      return;
    }
    const msg = `Validated workspace "${projectName.trim()}".`;
    setFormStatus(msg);
    notify(msg, "success");
  };

  const handleResetForm = () => {
    setProjectName("");
    setEmail("");
    setFormErrors({});
    setFormStatus("Form fields cleared.");
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      notify("Copied React + Tailwind snippet.", "success");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      notify("Clipboard unavailable.", "error");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1380px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Component workbench
          </h1>
          <p className="mt-2 text-base text-ink-muted">
            Inspect customizable React + Tailwind v4 primitives with native accessibility semantics, live prop controls, and copyable TSX.
          </p>
        </div>
        <SigTabs items={COMPONENT_TABS} activeId={tab} onChange={setTab} ariaLabel="Component demos" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Interactive Stage + Code */}
        <div className="flex min-w-0 flex-col gap-5">
          <section
            aria-label="Component preview stage"
            className="flex min-h-[260px] flex-col items-center justify-center rounded-card border border-hairline bg-surface p-8"
          >
            {tab === "buttons" && (
              <div className="flex flex-wrap items-center justify-center gap-4">
                <SigButton
                  variant={btnVariant}
                  size={btnSize}
                  disabled={btnDisabled}
                  staticMotion={btnStatic}
                  onClick={() => notify(`Clicked ${btnVariant} button.`, "info")}
                >
                  {btnLabel || "Action"}
                </SigButton>
              </div>
            )}

            {tab === "dialog" && (
              <div className="flex flex-col items-center gap-3 text-center">
                <p className="max-w-md text-sm text-ink-muted">
                  Uses the native HTML dialog element opened via showModal() with top-layer rendering, Escape handling, automatic focus return, and scroll containment.
                </p>
                <SigButton
                  variant={dialogDestructive ? "destructive" : "primary"}
                  onClick={() => setDialogOpen(true)}
                >
                  Open native dialog
                </SigButton>
                <SigDialog
                  open={dialogOpen}
                  onClose={() => setDialogOpen(false)}
                  title={dialogTitle || "Publish flavor tokens"}
                  description={dialogDesc || undefined}
                >
                  <div className="flex flex-col gap-4">
                    <p className="text-sm text-ink">
                      Press Escape, click outside, or use the buttons below to close. Focus returns cleanly to the trigger button.
                    </p>
                    <div className="flex justify-end gap-2">
                      <SigButton
                        variant="secondary"
                        autoFocus={dialogDestructive}
                        onClick={() => setDialogOpen(false)}
                      >
                        Cancel
                      </SigButton>
                      <SigButton
                        variant={dialogDestructive ? "destructive" : "primary"}
                        onClick={() => {
                          setDialogOpen(false);
                          notify(
                            dialogDestructive
                              ? "Confirmed destructive dialog action."
                              : "Confirmed native dialog action.",
                            "success",
                          );
                        }}
                      >
                        {dialogDestructive ? "Delete overrides" : "Confirm publish"}
                      </SigButton>
                    </div>
                  </div>
                </SigDialog>
              </div>
            )}

            {tab === "tabs" && (
              <div className="flex w-full max-w-lg flex-col gap-4">
                <SigTabs
                  ariaLabel="Nested demo tabs"
                  activeId={activeDemoTab}
                  onChange={setDemoTab}
                  compact={tabsCompact}
                  items={demoTabItems}
                />
                <div
                  id={`${demoTabsId}-panel-${activeDemoTab}`}
                  role="tabpanel"
                  aria-labelledby={`${demoTabsId}-tab-${activeDemoTab}`}
                  tabIndex={0}
                  className="rounded-ui border border-hairline bg-canvas p-4 text-sm text-ink"
                >
                  {activeDemoTab === "overview" &&
                    "Use Left, Right, Home, and End arrow keys to move across tabs with roving tabindex and wired aria-controls."}
                  {activeDemoTab === "tokens" &&
                    "The active pill uses a per-instance layoutId spring with duration 0.4s and bounce 0."}
                  {activeDemoTab === "notes" &&
                    "Leaving initial and exit off layoutId elements prevents jump artifacts during shared moves."}
                </div>
              </div>
            )}

            {tab === "form" && (
              <form
                onSubmit={handleFormSubmit}
                noValidate
                className="flex w-full max-w-md flex-col gap-4"
              >
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="wb-project" className="text-sm font-medium text-ink-bright">
                    Project name
                  </label>
                  <input
                    ref={projectRef}
                    id="wb-project"
                    name="project"
                    type="text"
                    value={projectName}
                    onBlur={() => {
                      if (validationMode === "onBlur") {
                        setFormErrors((prev) => ({
                          ...prev,
                          projectName: validateFields(projectName, email).projectName,
                        }));
                      }
                    }}
                    onChange={(e) => {
                      setProjectName(e.target.value);
                      if (formErrors.projectName) {
                        setFormErrors((prev) => ({ ...prev, projectName: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(formErrors.projectName)}
                    aria-describedby={formErrors.projectName ? "wb-project-err" : undefined}
                    placeholder="Signature Workspace"
                    className="rounded-ui border border-hairline-strong bg-inset px-3 py-2 text-sm text-ink-bright placeholder:text-ink-muted"
                  />
                  {formErrors.projectName && (
                    <p id="wb-project-err" className="text-xs text-sig-crimson">
                      {formErrors.projectName}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="wb-email" className="text-sm font-medium text-ink-bright">
                    Contact email
                  </label>
                  <input
                    ref={emailRef}
                    id="wb-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onBlur={() => {
                      if (validationMode === "onBlur") {
                        setFormErrors((prev) => ({
                          ...prev,
                          email: validateFields(projectName, email).email,
                        }));
                      }
                    }}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (formErrors.email) {
                        setFormErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(formErrors.email)}
                    aria-describedby={formErrors.email ? "wb-email-err" : undefined}
                    placeholder="you@example.com"
                    className="rounded-ui border border-hairline-strong bg-inset px-3 py-2 text-sm text-ink-bright placeholder:text-ink-muted"
                  />
                  {formErrors.email && (
                    <p id="wb-email-err" className="text-xs text-sig-crimson">
                      {formErrors.email}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-ink-muted">
                    Validates {validationMode === "onBlur" ? "on blur + submit" : "on submit"}
                  </span>
                  <SigButton type="submit">Create workspace</SigButton>
                </div>

                <p role="status" aria-live="polite" className="min-h-4 text-xs text-ink-muted">
                  {formStatus}
                </p>
              </form>
            )}

            {tab === "table" && (
              <div
                role="region"
                aria-label="Sample token contrast table"
                tabIndex={0}
                className="w-full overflow-x-auto rounded-ui border border-hairline bg-canvas"
              >
                <table className={`w-full min-w-[460px] text-left ${tableCompact ? "text-xs" : "text-sm"}`}>
                  <thead className="border-b border-hairline bg-inset text-xs font-medium text-ink-muted">
                    <tr>
                      <th className={tableCompact ? "px-3 py-2" : "px-4 py-3"}>Token</th>
                      <th className={tableCompact ? "px-3 py-2" : "px-4 py-3"}>Layer</th>
                      <th className={tableCompact ? "px-3 py-2" : "px-4 py-3"}>
                        <button
                          type="button"
                          onClick={() => setSortAsc((s) => !s)}
                          className="inline-flex cursor-pointer items-center gap-1 font-medium text-ink-bright"
                        >
                          <span>Ratio</span>
                          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </th>
                      <th className={tableCompact ? "px-3 py-2" : "px-4 py-3"}>Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {sortedRows.map((row) => (
                      <tr key={row.name}>
                        <td className={`${tableCompact ? "px-3 py-2" : "px-4 py-3"} font-mono text-xs text-ink-bright`}>
                          {row.name}
                        </td>
                        <td className={`${tableCompact ? "px-3 py-2" : "px-4 py-3"} text-ink-muted`}>
                          {row.layer}
                        </td>
                        <td className={`${tableCompact ? "px-3 py-2" : "px-4 py-3"} tabular-nums text-ink-bright`}>
                          {row.ratio.toFixed(1)}:1
                        </td>
                        <td className={tableCompact ? "px-3 py-2" : "px-4 py-3"}>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-bright">
                            {row.status === "Pass" ? (
                              <ShieldCheck className="h-3.5 w-3.5 text-sig-mint" aria-hidden="true" />
                            ) : (
                              <AlertTriangle className="h-3.5 w-3.5 text-sig-citron" aria-hidden="true" />
                            )}
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Code Output */}
          <section className="flex flex-col gap-3 rounded-card border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink-bright">Copyable React + Tailwind TSX</h2>
              <SigButton variant="secondary" size="sm" onClick={handleCopySnippet}>
                <SigIconSwap iconKey={copied ? "copied" : "copy"}>
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-accent-alt" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </SigIconSwap>
                <span>{copied ? "Copied" : "Copy JSX"}</span>
              </SigButton>
            </div>
            <pre
              role="region"
              aria-label="Generated React TSX snippet"
              tabIndex={0}
              className="overflow-x-auto rounded-ui border border-hairline bg-canvas p-4 font-mono text-xs leading-relaxed text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <code>{snippet}</code>
            </pre>
          </section>
        </div>

        {/* Right Controls Inspector — Interactive across all 5 tabs */}
        <aside
          aria-label="Component property controls"
          className="flex flex-col gap-4 rounded-card border border-hairline bg-surface sig-card-pad"
        >
          <h2 className="text-sm font-semibold text-ink-bright">Property inspector</h2>

          {tab === "buttons" && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-muted">Variant</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["primary", "secondary", "ghost", "destructive"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={btnVariant === v}
                      onClick={() => setBtnVariant(v)}
                      className={[
                        "cursor-pointer rounded-ui border px-2.5 py-1.5 text-xs font-medium capitalize",
                        "transition-[background-color,border-color,color] duration-150 ease-out",
                        btnVariant === v
                          ? "border-accent bg-accent text-on-accent"
                          : "border-hairline bg-inset text-ink",
                      ].join(" ")}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-muted">Size</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["sm", "md", "lg"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={btnSize === s}
                      onClick={() => setBtnSize(s)}
                      className={[
                        "cursor-pointer rounded-ui border px-2.5 py-1.5 text-xs font-medium uppercase",
                        "transition-[background-color,border-color,color] duration-150 ease-out",
                        btnSize === s
                          ? "border-accent-alt bg-accent-alt text-on-accent"
                          : "border-hairline bg-inset text-ink",
                      ].join(" ")}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                <span>Label</span>
                <input
                  type="text"
                  value={btnLabel}
                  onChange={(e) => setBtnLabel(e.target.value)}
                  className="rounded-ui border border-hairline-strong bg-inset px-3 py-1.5 text-sm font-normal text-ink-bright"
                />
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={btnDisabled}
                  onChange={(e) => setBtnDisabled(e.target.checked)}
                  className="h-4 w-4 cursor-pointer"
                />
                <span>Disabled (no press scale)</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={btnStatic}
                  onChange={(e) => setBtnStatic(e.target.checked)}
                  className="h-4 w-4 cursor-pointer"
                />
                <span>Static motion opt-out</span>
              </label>
            </div>
          )}

          {tab === "dialog" && (
            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                <span>Dialog title</span>
                <input
                  type="text"
                  value={dialogTitle}
                  onChange={(e) => setDialogTitle(e.target.value)}
                  className="rounded-ui border border-hairline-strong bg-inset px-3 py-1.5 text-sm font-normal text-ink-bright"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                <span>Description</span>
                <textarea
                  rows={3}
                  value={dialogDesc}
                  onChange={(e) => setDialogDesc(e.target.value)}
                  className="rounded-ui border border-hairline-strong bg-inset px-3 py-1.5 text-sm font-normal text-ink-bright"
                />
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={dialogDestructive}
                  onChange={(e) => setDialogDestructive(e.target.checked)}
                  className="h-4 w-4 cursor-pointer"
                />
                <span>Destructive confirm (focuses Cancel)</span>
              </label>

              <SigButton
                variant={dialogDestructive ? "destructive" : "secondary"}
                size="sm"
                onClick={() => setDialogOpen(true)}
              >
                Launch dialog preview
              </SigButton>
            </div>
          )}

          {tab === "tabs" && (
            <div className="flex flex-col gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={tabsCompact}
                  onChange={(e) => setTabsCompact(e.target.checked)}
                  className="h-4 w-4 cursor-pointer"
                />
                <span>Compact tab density</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={tabsShowThird}
                  onChange={(e) => setTabsShowThird(e.target.checked)}
                  className="h-4 w-4 cursor-pointer"
                />
                <span>Show 3rd tab (Notes)</span>
              </label>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                <span>Tab 1 label</span>
                <input
                  type="text"
                  value={tabOverviewLabel}
                  onChange={(e) => setTabOverviewLabel(e.target.value)}
                  className="rounded-ui border border-hairline-strong bg-inset px-3 py-1.5 text-sm font-normal text-ink-bright"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-ink-muted">
                <span>Tab 2 label</span>
                <input
                  type="text"
                  value={tabTokensLabel}
                  onChange={(e) => setTabTokensLabel(e.target.value)}
                  className="rounded-ui border border-hairline-strong bg-inset px-3 py-1.5 text-sm font-normal text-ink-bright"
                />
              </label>
            </div>
          )}

          {tab === "form" && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-muted">Validation trigger</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["onSubmit", "onBlur"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={validationMode === mode}
                      onClick={() => setValidationMode(mode)}
                      className={[
                        "cursor-pointer rounded-ui border px-2.5 py-1.5 text-xs font-medium",
                        "transition-[background-color,border-color,color] duration-150 ease-out",
                        validationMode === mode
                          ? "border-accent bg-accent text-on-accent"
                          : "border-hairline bg-inset text-ink",
                      ].join(" ")}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-xs leading-relaxed text-ink-muted">
                Submit stays enabled so keyboard and screen-reader users always receive clear inline errors via aria-describedby.
              </p>

              <SigButton variant="secondary" size="sm" onClick={handleResetForm}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset form state
              </SigButton>
            </div>
          )}

          {tab === "table" && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-muted">Filter by token layer</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["All", "Ink", "Accent", "Chromatic"] as const).map((layer) => (
                    <button
                      key={layer}
                      type="button"
                      aria-pressed={layerFilter === layer}
                      onClick={() => setLayerFilter(layer)}
                      className={[
                        "cursor-pointer rounded-ui border px-2.5 py-1.5 text-xs font-medium",
                        "transition-[background-color,border-color,color] duration-150 ease-out",
                        layerFilter === layer
                          ? "border-accent bg-accent text-on-accent"
                          : "border-hairline bg-inset text-ink",
                      ].join(" ")}
                    >
                      {layer}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-muted">Ratio sort order</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    aria-pressed={!sortAsc}
                    onClick={() => setSortAsc(false)}
                    className={[
                      "cursor-pointer rounded-ui border px-2.5 py-1.5 text-xs font-medium",
                      "transition-[background-color,border-color,color] duration-150 ease-out",
                      !sortAsc
                        ? "border-accent-alt bg-accent-alt text-on-accent"
                        : "border-hairline bg-inset text-ink",
                    ].join(" ")}
                  >
                    Highest first
                  </button>
                  <button
                    type="button"
                    aria-pressed={sortAsc}
                    onClick={() => setSortAsc(true)}
                    className={[
                      "cursor-pointer rounded-ui border px-2.5 py-1.5 text-xs font-medium",
                      "transition-[background-color,border-color,color] duration-150 ease-out",
                      sortAsc
                        ? "border-accent-alt bg-accent-alt text-on-accent"
                        : "border-hairline bg-inset text-ink",
                    ].join(" ")}
                  >
                    Lowest first
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={tableCompact}
                  onChange={(e) => setTableCompact(e.target.checked)}
                  className="h-4 w-4 cursor-pointer"
                />
                <span>Compact row density</span>
              </label>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
