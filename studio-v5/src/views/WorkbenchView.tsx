import { useCallback, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import {
  AccordionCard,
  Button,
  DataTable,
  FlipCard,
  Input,
  MatchupCard,
  ProgressBar,
  Select,
  SigBadge,
  SkeletonCard,
  StatCard,
  StatRing,
  ThemeProvider,
  useToast,
} from "@carcolacha/signature-style/react";
import type { DataTableColumn } from "@carcolacha/signature-style/react";
import { ACCENT_PRESETS } from "../data/workspace.js";

interface ContrastBadgeInfo {
  token: string;
  ratio: number;
}

interface CrewMember {
  id: string;
  name: string;
  attendance: "confirmed" | "pending" | "declined";
  allocation: number;
}

const SEED_CREW: CrewMember[] = [
  { id: "c-1", name: "Ana Souza", attendance: "confirmed", allocation: 120 },
  { id: "c-2", name: "Leo Martins", attendance: "pending", allocation: 0 },
  { id: "c-3", name: "Priya Nair", attendance: "confirmed", allocation: 200 },
  { id: "c-4", name: "Tom Weller", attendance: "declined", allocation: 0 },
  { id: "c-5", name: "Nina Almeida", attendance: "pending", allocation: 120 },
];

const QUICK_ROSTER: ReadonlyArray<Omit<CrewMember, "id">> = [
  { name: "Elena Park", attendance: "confirmed", allocation: 180 },
  { name: "Marcus Silva", attendance: "confirmed", allocation: 150 },
  { name: "Sora Takahashi", attendance: "pending", allocation: 120 },
  { name: "Devon Brooks", attendance: "confirmed", allocation: 220 },
];

const DECK_CARDS: ReadonlyArray<{ front: string; back: string }> = [
  { front: "Rule 01: Token Cascade", back: "Derive hover, active, and focus states via color-mix()." },
  { front: "Rule 02: Chromatic Split", back: "Flamingo & Teal drive structure; --sig-* drives content." },
  { front: "Rule 03: e1 Elevation", back: "Use 1px hairlines over heavy drop shadows." },
  { front: "Rule 04: GPU Motion", back: "Animate transform, opacity, and clip-path only." },
];

const LEDGER_COLUMNS: DataTableColumn[] = [
  { key: "member", header: "Member" },
  { key: "attendance", header: "Status" },
  { key: "share", header: "Allocation", numeric: true, align: "right" },
];

export interface WorkbenchViewProps {
  badges: ContrastBadgeInfo[];
  onDownloadCss: () => void;
  onCopyCss: () => void;
}

export function WorkbenchView({ badges, onDownloadCss, onCopyCss }: WorkbenchViewProps) {
  const toast = useToast();
  const [accentId, setAccentId] = useState("canon");
  const [crew, setCrew] = useState<CrewMember[]>(SEED_CREW);
  const [filter, setFilter] = useState<"all" | CrewMember["attendance"]>("all");
  const [draftName, setDraftName] = useState("");
  const [draftStatus, setDraftStatus] = useState<CrewMember["attendance"]>("confirmed");
  const [draftAmount, setDraftAmount] = useState("150");
  const [simLoading, setSimLoading] = useState(false);
  const [deckIdx, setDeckIdx] = useState(0);

  const activeAccent = useMemo(
    () => ACCENT_PRESETS.find((a) => a.id === accentId) ?? ACCENT_PRESETS[0],
    [accentId],
  );

  const derived = useMemo(() => {
    const confirmed = crew.filter((m) => m.attendance === "confirmed");
    const confirmedCount = confirmed.length;
    const potTotal = confirmed.reduce((sum, m) => sum + m.allocation, 0);
    const seatPct = Math.min(100, Math.round((confirmedCount / 200) * 100));
    const budgetPct = Math.min(100, Math.round((potTotal / 2000) * 100));
    const visible = filter === "all" ? crew : crew.filter((m) => m.attendance === filter);
    const rows = visible.map((m) => ({
      member: m.name,
      attendance:
        m.attendance === "confirmed" ? (
          <SigBadge colorToken="--sig-green" label="Confirmed" />
        ) : m.attendance === "pending" ? (
          "Pending"
        ) : (
          "Declined"
        ),
      share: `$${m.allocation.toLocaleString("en-US")}`,
    }));
    return { confirmedCount, potTotal, seatPct, budgetPct, rows };
  }, [crew, filter]);

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    const clean = draftName.trim();
    if (clean === "") {
      toast("error", "Enter a member name first.");
      return;
    }
    const amt = Math.max(0, Number.parseInt(draftAmount, 10) || 0);
    setCrew((cur) => [...cur, { id: `c-${cur.length + 1}`, name: clean, attendance: draftStatus, allocation: amt }]);
    setDraftName("");
    toast("success", `Added ${clean} to starter ledger.`);
  };

  const handleQuickAdd = useCallback(() => {
    const preset = QUICK_ROSTER[(crew.length - SEED_CREW.length) % QUICK_ROSTER.length];
    setCrew((cur) => [...cur, { id: `c-${cur.length + 1}`, ...preset }]);
    toast("success", `${preset.name} checked in ($${preset.allocation}).`);
  }, [crew.length, toast]);

  const triggerSim = () => {
    if (simLoading) return;
    setSimLoading(true);
    window.setTimeout(() => setSimLoading(false), 800);
  };

  const copyJsx = () => {
    navigator.clipboard
      .writeText(activeAccent.jsxSnippet)
      .then(() => toast("success", `Copied ${activeAccent.label} ThemeProvider JSX.`))
      .catch(() => toast("error", "Clipboard unavailable."));
  };

  return (
    <div className="v5-container" data-testid="v5-workbench">
      <header className="v5-view-head">
        <div className="v5-view-head__titles">
          <h1 className="v5-view-head__title">Signature Workbench</h1>
          <p className="v5-view-head__sub">
            Adaptable starter workspace: swap accent pairs, verify live contrast ratios, test async skeletons, and export your ThemeProvider config.
          </p>
        </div>
        <div className="v5-view-head__meta">
          <span className="v5-pill">{derived.confirmedCount} / 200 seats</span>
          <span className="v5-pill">${derived.potTotal.toLocaleString("en-US")} / $2,000</span>
        </div>
      </header>

      <div className="v5-wb-grid">
        <ThemeProvider theme={activeAccent.overrides}>
          <div className="v5-wb-col">
            <div className="v5-wb-kpis">
              <StatCard
                label="Budget Cap"
                value="$2,000"
                delta="+$440"
                deltaDirection="up"
                sparklineData={[1200, 1450, 1380, 1600, 1780, 2000]}
                colorToken="--sig-green"
              />
              <StatCard
                label="Confirmed Seats"
                value={String(derived.confirmedCount)}
                delta="live"
                sparklineData={[2, 3, 3, 4, 4, derived.confirmedCount]}
                colorToken="--sig-sky"
              />
              <StatCard
                label="Active Modules"
                value="8"
                delta="+1"
                deltaDirection="up"
                sparklineData={[4, 5, 5, 6, 7, 8]}
                colorToken="--sig-mauve-soft"
              />
            </div>

            <section className="v5-panel" aria-label="Live allocation composer">
              <div className="v5-panel__head">
                <h2 className="v5-panel__title">Interactive Allocation & Ledger</h2>
                <div className="v5-bar__group">
                  <Button size="sm" variant="primary" leftIcon="Plus" data-testid="v5-wb-quick" onClick={handleQuickAdd}>
                    Quick Check-In
                  </Button>
                  <Button size="sm" variant="secondary" leftIcon="Hourglass" onClick={triggerSim}>
                    Simulate 800ms
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon="RotateCcw"
                    disabled={crew.length === SEED_CREW.length && filter === "all"}
                    onClick={() => { setCrew(SEED_CREW); setFilter("all"); }}
                  >
                    Reset
                  </Button>
                </div>
              </div>

              <form className="v5-wb-compose" onSubmit={handleAdd}>
                <Input
                  value={draftName}
                  placeholder="Member name…"
                  aria-label="Member name"
                  onChange={(e) => setDraftName(e.target.value)}
                />
                <Select
                  value={draftStatus}
                  aria-label="Attendance status"
                  onChange={(e) => setDraftStatus(e.target.value as CrewMember["attendance"])}
                >
                  <option value="confirmed">Confirmed</option>
                  <option value="pending">Pending</option>
                  <option value="declined">Declined</option>
                </Select>
                <Input
                  type="number"
                  value={draftAmount}
                  aria-label="Allocation amount"
                  onChange={(e) => setDraftAmount(e.target.value)}
                />
                <Button type="submit" size="sm" variant="primary">
                  Allocate
                </Button>
              </form>

              <div className="v5-bar__group" role="group" aria-label="Filter ledger">
                {(["all", "confirmed", "pending", "declined"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className="v5-seg-btn"
                    aria-pressed={filter === status}
                    data-testid={`v5-wb-filter-${status}`}
                    onClick={() => setFilter(status)}
                  >
                    {status[0].toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>

              {simLoading ? (
                <SkeletonCard />
              ) : (
                <div data-testid="v5-wb-ledger">
                  <DataTable columns={LEDGER_COLUMNS} rows={derived.rows} caption="Live starter allocation ledger" />
                </div>
              )}
            </section>

            <section className="v5-panel" aria-label="Capacity telemetry">
              <div className="v5-panel__head">
                <h2 className="v5-panel__title">Live Telemetry</h2>
                <span className="v5-panel__meta">Derived from crew state</span>
              </div>
              {simLoading ? (
                <SkeletonCard />
              ) : (
                <div className="v5-wb-telemetry">
                  <StatRing
                    value={derived.seatPct}
                    colorToken="--sig-sky"
                    label="Seat capacity"
                    total={200}
                    unit="Seats"
                    size="md"
                  />
                  <div className="v5-wb-bars">
                    <ProgressBar
                      value={derived.seatPct}
                      colorToken="--sig-sky"
                      label="Confirmed seats"
                      limitText={`${derived.confirmedCount} / 200 Seats`}
                    />
                    <ProgressBar
                      value={derived.budgetPct}
                      colorToken="--sig-peach"
                      label="Budget allocated"
                      limitText={`$${derived.potTotal.toLocaleString("en-US")} / $2,000`}
                    />
                    <ProgressBar
                      value={100 - derived.budgetPct}
                      colorToken="--sig-mint"
                      label="Remaining reserve"
                      limitText={`$${(2000 - derived.potTotal).toLocaleString("en-US")} / $2,000`}
                    />
                  </div>
                </div>
              )}
            </section>
          </div>
        </ThemeProvider>

        <aside className="v5-wb-col" aria-label="Signature controls and export rail">
          <section className="v5-panel">
            <div className="v5-panel__head">
              <h2 className="v5-panel__title">Adaptable Accent Pairs</h2>
              <span className="v5-panel__meta">ThemeProvider</span>
            </div>
            <div className="v5-wb-accents" role="group" aria-label="Accent presets">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="v5-wb-accent-btn"
                  aria-pressed={accentId === preset.id}
                  data-testid={`v5-wb-accent-${preset.id}`}
                  onClick={() => setAccentId(preset.id)}
                >
                  <span className="v5-wb-accent-dots" aria-hidden="true">
                    <span className="v5-wb-accent-dot" style={{ background: `var(${preset.primaryToken})` }} />
                    <span className="v5-wb-accent-dot" style={{ background: `var(${preset.secondaryToken})` }} />
                  </span>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 500 }}>{preset.label}</span>
                </button>
              ))}
            </div>
            <div className="v5-bar__group">
              <Button size="sm" variant="primary" leftIcon="Copy" onClick={copyJsx}>
                Copy Provider JSX
              </Button>
              <Button size="sm" variant="secondary" leftIcon="Download" onClick={onDownloadCss}>
                tokens.css
              </Button>
              <Button size="sm" variant="secondary" leftIcon="Copy" onClick={onCopyCss}>
                Copy Vars
              </Button>
            </div>
          </section>

          <section className="v5-panel" aria-label="Surface and accent token harmony">
            <div className="v5-panel__head">
              <h2 className="v5-panel__title">Surface &amp; Accent Harmony</h2>
              <span className="v5-panel__meta">Click to copy</span>
            </div>
            <div className="v5-wb-harmony" role="group" aria-label="Core Catppuccin surface and accent tokens">
              {[
                { label: "Base", varName: "--bg-base" },
                { label: "Surface", varName: "--bg-surface" },
                { label: "Inset", varName: "--bg-inset" },
                { label: "Flamingo", varName: "--color-cake-primary" },
                { label: "Teal", varName: "--color-cake-secondary" },
              ].map((tok) => (
                <button
                  key={tok.varName}
                  type="button"
                  className="v5-wb-harmony-chip"
                  aria-label={`Copy ${tok.label} token ${tok.varName}`}
                  onClick={() => {
                    if (navigator.clipboard === undefined) {
                      toast("error", "Clipboard unavailable.");
                      return;
                    }
                    navigator.clipboard
                      .writeText(`var(${tok.varName})`)
                      .then(() => toast("success", `Copied var(${tok.varName}).`))
                      .catch(() => toast("error", "Clipboard unavailable."));
                  }}
                >
                  <span
                    className="v5-wb-harmony-swatch"
                    aria-hidden="true"
                    style={{ background: `var(${tok.varName})` }}
                  />
                  <span>{tok.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="v5-panel">
            <div className="v5-panel__head">
              <h2 className="v5-panel__title">Contrast Verification</h2>
              <span className="v5-panel__meta">{badges.length} tokens</span>
            </div>
            <div className="v5-wb-badges">
              {badges.slice(0, 12).map((b) => (
                <span
                  key={b.token}
                  className="v5-wb-contrast-chip"
                  style={{ "--chip-ink": `var(${b.token})` } as CSSProperties}
                >
                  {b.token.replace("--sig-", "")} {b.ratio.toFixed(1)}:1
                </span>
              ))}
            </div>
          </section>

          <section className="v5-panel">
            <div className="v5-panel__head">
              <h2 className="v5-panel__title">Interactive Rule Deck</h2>
              <Button
                size="sm"
                variant="secondary"
                leftIcon="Shuffle"
                onClick={() => setDeckIdx((i) => (i + 1) % DECK_CARDS.length)}
              >
                Next Card
              </Button>
            </div>
            <FlipCard
              key={deckIdx}
              front={DECK_CARDS[deckIdx].front}
              back={DECK_CARDS[deckIdx].back}
            />
            <AccordionCard title="Exporting to a New Project">
              <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.875rem" }}>
                Install @carcolacha/signature-style, import the CSS entry, and wrap your app in ThemeProvider with your chosen accent pair.
              </p>
            </AccordionCard>
            <MatchupCard
              left={{ name: "v4.3.0", ringToken: "--sig-mauve-soft" }}
              right={{ name: "v5 Atelier", ringToken: "--sig-cyan" }}
              stakes="Both versions share one verified token core."
            />
          </section>
        </aside>
      </div>
    </div>
  );
}
