import { useMemo, useState } from "react";
import {
  AnimatedNumber,
  Button,
  DataTable,
  Input,
  ProgressBar,
  SigBadge,
  StatRing,
  SurfaceCard,
} from "@carcolacha/signature-style/react";
import type { DataTableColumn } from "@carcolacha/signature-style/react";

interface StarterTask {
  id: string;
  title: string;
  area: string;
  token: "--sig-cyan" | "--sig-mint" | "--sig-peach" | "--sig-lavender";
  done: boolean;
}

const INITIAL_TASKS: StarterTask[] = [
  { id: "t-1", title: "Wire ThemeProvider at app root", area: "Tokens", token: "--sig-cyan", done: true },
  { id: "t-2", title: "Verify WCAG contrast across Mocha, OLED, Daylight", area: "Audit", token: "--sig-mint", done: true },
  { id: "t-3", title: "Configure container-query grid breakpoints", area: "Layout", token: "--sig-lavender", done: false },
  { id: "t-4", title: "Add reduced-motion stand-downs to keyframes", area: "Motion", token: "--sig-peach", done: false },
];

const COLUMNS: DataTableColumn[] = [
  { key: "title", header: "Task" },
  { key: "area", header: "Domain" },
  { key: "status", header: "Status", align: "right" },
];

export function ProjectStarterTemplate() {
  const [tasks, setTasks] = useState<StarterTask[]>(INITIAL_TASKS);
  const [draft, setDraft] = useState("");

  const doneCount = useMemo(() => tasks.filter((t) => t.done).length, [tasks]);
  const pct = tasks.length === 0 ? 0 : Math.round((doneCount / tasks.length) * 100);

  const toggle = (id: string) => {
    setTasks((cur) => cur.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const addTask = () => {
    const clean = draft.trim();
    if (clean === "") return;
    setTasks((cur) => [
      ...cur,
      { id: `t-${cur.length + 1}`, title: clean, area: "Feature", token: "--sig-cyan", done: false },
    ]);
    setDraft("");
  };

  const rows = tasks.map((t) => ({
    title: t.title,
    area: <SigBadge colorToken={t.token} label={t.area} />,
    status: (
      <Button size="sm" variant={t.done ? "secondary" : "primary"} onClick={() => toggle(t.id)}>
        {t.done ? "Done" : "Mark Done"}
      </Button>
    ),
  }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-section)" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "var(--space-standard)" }}>
        <SurfaceCard meta="starter-template" title="Completion">
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-standard)" }}>
            <StatRing value={pct} colorToken="--sig-mint" label="Sprint readiness" size="md" />
            <div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                <AnimatedNumber value={doneCount} /> / {tasks.length}
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: "0.8125rem" }}>tasks shipped</div>
            </div>
          </div>
        </SurfaceCard>
        <SurfaceCard meta="starter-template" title="Quick Task">
          <div style={{ display: "flex", gap: "var(--space-tight)", alignItems: "center" }}>
            <Input
              value={draft}
              placeholder="Add project deliverable…"
              aria-label="New deliverable"
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button size="sm" variant="primary" onClick={addTask}>
              Add
            </Button>
          </div>
          <ProgressBar value={pct} colorToken="--sig-cyan" label="Readiness" limitText={`${pct}% complete`} />
        </SurfaceCard>
      </div>
      <SurfaceCard meta="starter-template" title="Project Deliverables">
        <DataTable columns={COLUMNS} rows={rows} caption="Adaptable project checklist" />
      </SurfaceCard>
    </div>
  );
}

export const PROJECT_STARTER_SOURCE = `import { useMemo, useState } from "react";
import {
  AnimatedNumber,
  Button,
  DataTable,
  Input,
  ProgressBar,
  SigBadge,
  StatRing,
  SurfaceCard,
} from "@carcolacha/signature-style/react";

export function ProjectStarterTemplate() {
  // Interactive starter blueprint using ThemeProvider + DataTable + StatRing
  // Customize tokens via <ThemeProvider theme={{ "--color-cake-primary": "..." }}>
  return <SurfaceCard meta="starter" title="Project Workspace">...</SurfaceCard>;
}
`;
