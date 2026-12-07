import { useMemo, useRef, useState } from "react";
import {
  AreaChart,
  BarChart,
  Button,
  ConfirmDialog,
  EventModal,
  ProgressBar,
  StatCard,
  StatRing,
  TimelineManager,
  useModal,
} from "@carcolacha/signature-style/react";
import type { SigTokenName, TimelineItem } from "@carcolacha/signature-style/react";
import type { V5WorkspaceState } from "../data/workspace.js";

type ScenarioId = "baseline" | "scale" | "lean";

const SCENARIOS: Record<
  ScenarioId,
  {
    label: string;
    bars: Array<{ label: string; value: number; max: number; colorToken: SigTokenName }>;
    momentum: Array<{ label: string; value: number }>;
  }
> = {
  baseline: {
    label: "Q4 Baseline",
    bars: [
      { label: "Engineering", value: 800, max: 1000, colorToken: "--sig-cobalt" },
      { label: "Infrastructure", value: 620, max: 900, colorToken: "--sig-tangerine" },
      { label: "Design", value: 240, max: 400, colorToken: "--sig-cyan" },
      { label: "Tooling", value: 450, max: 600, colorToken: "--sig-mint" },
    ],
    momentum: [
      { label: "W1", value: 12 },
      { label: "W2", value: 18 },
      { label: "W3", value: 26 },
      { label: "W4", value: 41 },
      { label: "W5", value: 55 },
      { label: "W6", value: 82 },
      { label: "W7", value: 104 },
      { label: "W8", value: 128 },
    ],
  },
  scale: {
    label: "Scale-Up",
    bars: [
      { label: "Engineering", value: 940, max: 1000, colorToken: "--sig-cobalt" },
      { label: "Infrastructure", value: 810, max: 900, colorToken: "--sig-tangerine" },
      { label: "Design", value: 360, max: 400, colorToken: "--sig-cyan" },
      { label: "Tooling", value: 540, max: 600, colorToken: "--sig-mint" },
    ],
    momentum: [
      { label: "W1", value: 24 },
      { label: "W2", value: 38 },
      { label: "W3", value: 52 },
      { label: "W4", value: 76 },
      { label: "W5", value: 98 },
      { label: "W6", value: 124 },
      { label: "W7", value: 158 },
      { label: "W8", value: 192 },
    ],
  },
  lean: {
    label: "Lean Mode",
    bars: [
      { label: "Engineering", value: 520, max: 1000, colorToken: "--sig-cobalt" },
      { label: "Infrastructure", value: 410, max: 900, colorToken: "--sig-tangerine" },
      { label: "Design", value: 180, max: 400, colorToken: "--sig-cyan" },
      { label: "Tooling", value: 290, max: 600, colorToken: "--sig-mint" },
    ],
    momentum: [
      { label: "W1", value: 14 },
      { label: "W2", value: 19 },
      { label: "W3", value: 22 },
      { label: "W4", value: 29 },
      { label: "W5", value: 36 },
      { label: "W6", value: 44 },
      { label: "W7", value: 51 },
      { label: "W8", value: 62 },
    ],
  },
};

const QUICK_MILESTONES: ReadonlyArray<{
  date: string;
  title: string;
  category: SigTokenName;
  categoryLabel: string;
}> = [
  { date: "February 2027", title: "Contrast Regression Lock", category: "--sig-mint", categoryLabel: "Audit" },
  { date: "March 2027", title: "Motion Treaty Verification", category: "--sig-cyan", categoryLabel: "Motion" },
  { date: "March 2027", title: "Starter Kit Release", category: "--sig-lavender", categoryLabel: "Release" },
];

export function PlannerStudioView({ workspace }: { workspace: V5WorkspaceState }) {
  const modal = useModal<TimelineItem>();
  const fileRef = useRef<HTMLInputElement>(null);
  const [scenario, setScenario] = useState<ScenarioId>("baseline");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "settled">("all");
  const [query, setQuery] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [quickIdx, setQuickIdx] = useState(0);

  const activeScenario = SCENARIOS[scenario];
  const settledCount = useMemo(
    () => workspace.timeline.filter((i) => i.settled === true).length,
    [workspace.timeline],
  );
  const settledPct = workspace.timeline.length === 0
    ? 0
    : Math.round((settledCount / workspace.timeline.length) * 100);

  const totalSpend = useMemo(
    () => activeScenario.bars.reduce((s, b) => s + b.value, 0),
    [activeScenario.bars],
  );

  const filteredTimeline = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workspace.timeline.filter((item) => {
      if (statusFilter === "settled" && item.settled !== true) return false;
      if (statusFilter === "open" && item.settled === true) return false;
      if (q === "") return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.date.toLowerCase().includes(q) ||
        (item.categoryLabel ?? "").toLowerCase().includes(q)
      );
    });
  }, [workspace.timeline, statusFilter, query]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { label: string; total: number; settled: number; token: SigTokenName }>();
    for (const item of workspace.timeline) {
      const key = item.categoryLabel ?? "General";
      const existing = map.get(key) ?? { label: key, total: 0, settled: 0, token: item.category };
      existing.total += 1;
      if (item.settled === true) existing.settled += 1;
      map.set(key, existing);
    }
    return [...map.values()];
  }, [workspace.timeline]);

  return (
    <div className="v5-container" data-testid="v5-planner">
      <header className="v5-view-head">
        <div className="v5-view-head__titles">
          <h1 className="v5-view-head__title">Analytics & Planner</h1>
          <p className="v5-view-head__sub">
            Compare departmental spend scenarios, track velocity momentum, and manage persisted project milestones.
          </p>
        </div>
      </header>

      <div className="v5-bar" role="region" aria-label="Planner controls">
        <div className="v5-bar__group" role="group" aria-label="Forecast scenario">
          <span className="v5-bar__label">Scenario</span>
          {(["baseline", "scale", "lean"] as const).map((id) => (
            <button
              key={id}
              type="button"
              className="v5-seg-btn"
              aria-pressed={scenario === id}
              data-testid={`v5-planner-scenario-${id}`}
              onClick={() => setScenario(id)}
            >
              {SCENARIOS[id].label}
            </button>
          ))}
        </div>
        <div className="v5-bar__group" role="group" aria-label="Milestone filter">
          {(["all", "open", "settled"] as const).map((f) => (
            <button
              key={f}
              type="button"
              className="v5-seg-btn"
              aria-pressed={statusFilter === f}
              onClick={() => setStatusFilter(f)}
            >
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="v5-search-wrap">
          <input
            type="search"
            className="v5-search"
            value={query}
            placeholder="Filter milestones…"
            aria-label="Filter milestones"
            data-testid="v5-planner-search"
            onChange={(e) => setQuery(e.target.value)}
          />
          {query !== "" && (
            <button type="button" className="v5-clear" aria-label="Clear search" onClick={() => setQuery("")}>
              ×
            </button>
          )}
        </div>
        <div className="v5-bar__right">
          <Button
            size="sm"
            variant="primary"
            leftIcon="Plus"
            data-testid="v5-planner-quick-add"
            onClick={() => {
              const preset = QUICK_MILESTONES[quickIdx % QUICK_MILESTONES.length];
              setQuickIdx((i) => i + 1);
              workspace.addMilestone(preset);
            }}
          >
            Quick Milestone
          </Button>
        </div>
      </div>

      <div className="v5-planner-kpis">
        <StatCard
          label="Milestones Settled"
          value={`${settledCount} / ${workspace.timeline.length}`}
          delta={`${settledPct}%`}
          deltaDirection="up"
          sparklineData={[1, 1, 2, 2, settledCount]}
          colorToken="--sig-mint"
        />
        <StatCard
          label="Graph Footprint"
          value={`${workspace.graph.length} nodes`}
          delta={`${workspace.links.length} links`}
          sparklineData={[3, 4, 4, 5, workspace.graph.length]}
          colorToken="--sig-lavender"
        />
        <StatCard
          label={`${activeScenario.label} Spend`}
          value={`$${totalSpend.toLocaleString("en-US")}`}
          delta={scenario}
          sparklineData={activeScenario.bars.map((b) => b.value)}
          colorToken="--sig-cyan"
        />
      </div>

      <div className="v5-planner-charts">
        <section className="v5-panel">
          <div className="v5-panel__head">
            <h2 className="v5-panel__title">Spending by Department</h2>
            <span className="v5-panel__meta">{activeScenario.label}</span>
          </div>
          <BarChart data={activeScenario.bars} label="Spending by department" />
        </section>
        <section className="v5-panel">
          <div className="v5-panel__head">
            <h2 className="v5-panel__title">Velocity Momentum</h2>
            <span className="v5-panel__meta">8-week curve</span>
          </div>
          <div key={scenario}>
            <AreaChart points={activeScenario.momentum} colorToken="--sig-sky" label="Velocity momentum" />
          </div>
        </section>
      </div>

      <div className="v5-planner-split">
        <section className="v5-panel" data-testid="v5-planner-manager">
          <div className="v5-panel__head">
            <h2 className="v5-panel__title">Milestone Manager</h2>
            <div className="v5-bar__group">
              <Button size="sm" variant="secondary" leftIcon="Download" onClick={workspace.exportSnapshot}>
                Export
              </Button>
              <Button size="sm" variant="secondary" leftIcon="Upload" onClick={() => fileRef.current?.click()}>
                Import
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".json"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file !== undefined) workspace.importSnapshot(file);
                  e.target.value = "";
                }}
              />
              <Button size="sm" variant="danger" onClick={() => setResetOpen(true)}>
                Reset
              </Button>
            </div>
          </div>
          <TimelineManager
            items={filteredTimeline}
            onAdd={workspace.addMilestone}
            onToggleSettled={workspace.toggleSettled}
            onDelete={workspace.deleteMilestone}
            onInspect={modal.open}
            label="v5 Milestone manager"
          />
        </section>

        <section className="v5-panel">
          <div className="v5-panel__head">
            <h2 className="v5-panel__title">Completion Health</h2>
            <span className="v5-panel__meta">Live breakdown</span>
          </div>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <StatRing
              value={settledPct}
              colorToken="--sig-mint"
              label="Milestone completion"
              total={workspace.timeline.length}
              unit="Milestones"
              size="md"
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-tight)" }}>
            {categoryBreakdown.map((cat) => {
              const pct = cat.total === 0 ? 0 : Math.round((cat.settled / cat.total) * 100);
              return (
                <ProgressBar
                  key={cat.label}
                  value={pct}
                  colorToken={cat.token}
                  label={cat.label}
                  limitText={`${cat.settled} / ${cat.total} settled`}
                />
              );
            })}
          </div>
        </section>
      </div>

      {modal.selectedEvent !== null && (
        <EventModal event={modal.selectedEvent} open={modal.isOpen} onClose={modal.close} />
      )}
      <ConfirmDialog
        open={resetOpen}
        title="Reset v5 Workspace?"
        description="Clears current v5 graph nodes, edges, and milestones back to initial seeds."
        cancelLabel="No"
        confirmLabel="Yes, Reset"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          setResetOpen(false);
          workspace.resetAll();
        }}
      />
    </div>
  );
}
