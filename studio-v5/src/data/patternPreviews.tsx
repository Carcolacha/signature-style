import { useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  AccordionCard,
  ActionTile,
  AnnouncementBanner,
  AreaChart,
  Avatar,
  BarChart,
  Button,
  Callout,
  Carousel,
  CarouselItem,
  Checkbox,
  ChronicleTimeline,
  ConfirmDialog,
  ContentCard,
  DataTable,
  EmptyState,
  EventModal,
  EventTimeline,
  FlipCard,
  FormField,
  GlobalNav,
  Icon,
  Input,
  KnowledgeGraph,
  MatchupCard,
  PageHero,
  PasswordInput,
  ProfileCard,
  ProgressBar,
  ProseBlock,
  RadioCardGroup,
  ReferenceCard,
  Select,
  SigBadge,
  Sparkline,
  StatCard,
  StatRing,
  SurfaceCard,
  Tabs,
  TextArea,
  ThemeProvider,
  TierCard,
  TimelineManager,
  ToggleSwitch,
  cubicBezierEdge,
  layoutGraph,
  smoothPath,
  useModal,
  useToast,
} from "@carcolacha/signature-style/react";
import type { GraphNode, TimelineEvent, TimelineItem } from "@carcolacha/signature-style/react";
import type { SetId } from "../../../playground/snippets.js";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elemName: `sig-${string}`]: Record<string, unknown>;
    }
  }
}

export const V5_SET_ORDER: ReadonlyArray<SetId> = ["01", "02", "03", "04", "05", "06", "07"];

export const V5_SET_FRAMES: Record<SetId, ReadonlyArray<string>> = {
  "01": ["ThemeProvider", "GlobalNav", "Tabs", "SigShell"],
  "02": [
    "SurfaceCard", "PageHero", "Icon", "Avatar", "SigBadge", "ContentCard",
    "ReferenceCard", "TierCard", "ProfileCard", "ActionTile", "FlipCard",
    "AccordionCard", "MatchupCard",
  ],
  "03": [
    "FormField", "Input", "TextArea", "Select", "Checkbox", "RadioCardGroup",
    "ToggleSwitch", "PasswordInput", "Button",
  ],
  "04": [
    "ProgressBar", "StatRing", "StatCard", "Sparkline", "BarChart", "AreaChart",
    "KnowledgeGraph", "smoothPath", "layoutGraph", "cubicBezierEdge",
  ],
  "05": ["EventTimeline", "useModal", "EventModal", "TimelineManager", "ChronicleTimeline"],
  "06": [
    "DataTable", "Callout", "Carousel", "CarouselItem", "ProseBlock",
    "AnnouncementBanner", "EmptyState", "ToastProvider", "useToast",
    "ConfirmDialog",
  ],
  "07": [
    "SigWcSurfaceCard", "SigWcBadge", "SigWcProgressBar", "SigWcStatRing",
    "SigWcCallout", "SigWcCarousel",
  ],
  "08": [],
};

const rowStyle = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-tight)" } as const;
const stackStyle = { display: "flex", flexDirection: "column", gap: "var(--space-standard)" } as const;
const noteStyle = { color: "var(--text-muted)", fontSize: "0.875rem", margin: 0 } as const;

function ThemeProviderDemo() {
  return (
    <ThemeProvider theme={{ "--color-cake-primary": "var(--sig-cyan)" }}>
      <div style={rowStyle}>
        <Button variant="primary" size="sm">Overridden primary</Button>
        <span style={noteStyle}>Scoped ThemeProvider override</span>
      </div>
    </ThemeProvider>
  );
}

function GlobalNavDemo() {
  return (
    <div style={{ border: "1px solid color-mix(in srgb, var(--text-muted) 18%, transparent)", borderRadius: "var(--radius-ui)", overflow: "hidden" }}>
      <GlobalNav
        items={[
          { href: "#/studio", label: "Patterns" },
          { href: "#/index", label: "Index" },
          { href: "#/codex", label: "Codex" },
        ]}
        activeHref="#/studio"
      />
    </div>
  );
}

function TabsDemo() {
  const [tab, setTab] = useState("core");
  return (
    <div style={stackStyle}>
      <Tabs
        label="Demo modules"
        tabs={[{ id: "core", label: "Core" }, { id: "data", label: "Data" }, { id: "motion", label: "Motion" }]}
        activeId={tab}
        onChange={setTab}
      />
      <p style={noteStyle}>Active branch: {tab}</p>
    </div>
  );
}

function FormFieldDemo() {
  const [val, setVal] = useState("240");
  return (
    <FormField
      label="Budget Allocation"
      description="Monthly capacity cap in USD"
      prefix="$"
      suffix="USD"
      validMessage="Valid allocation"
      required
    >
      <Input value={val} onChange={(e) => setVal(e.target.value)} />
    </FormField>
  );
}

function InputDemo() {
  const [val, setVal] = useState("Signature Atelier");
  return <Input value={val} onChange={(e) => setVal(e.target.value)} placeholder="Type here…" />;
}

function TextAreaDemo() {
  const [val, setVal] = useState("Token-driven UI with zero hex literals.");
  return <TextArea rows={3} value={val} onChange={(e) => setVal(e.target.value)} />;
}

function SelectDemo() {
  const [val, setVal] = useState("mocha");
  return (
    <Select value={val} onChange={(e) => setVal(e.target.value)} aria-label="Surface theme">
      <option value="mocha">Mocha Dark</option>
      <option value="oled">OLED True Black</option>
      <option value="daylight">Daylight Light</option>
    </Select>
  );
}

function CheckboxDemo() {
  const [checked, setChecked] = useState(true);
  return <Checkbox checked={checked} onToggle={setChecked} label="Enforce GPU-only motion" />;
}

function RadioCardGroupDemo() {
  const [choice, setChoice] = useState("confirmed");
  return (
    <RadioCardGroup
      label="Attendance status"
      name="v5-radio-demo"
      value={choice}
      onChange={setChoice}
      options={[
        { value: "confirmed", label: "Confirmed", description: "Seat locked" },
        { value: "pending", label: "Pending", description: "Awaiting reply" },
        { value: "declined", label: "Declined", description: "Released" },
      ]}
    />
  );
}

function ToggleSwitchDemo() {
  const [on, setOn] = useState(true);
  return <ToggleSwitch checked={on} onToggle={setOn} label="Reduced-motion guard active" />;
}

function PasswordInputDemo() {
  const [pw, setPw] = useState("Signature#2027");
  return <PasswordInput value={pw} onChange={setPw} label="Passphrase" />;
}

function ButtonDemo() {
  const toast = useToast();
  return (
    <div style={rowStyle}>
      <Button variant="primary" size="sm" leftIcon="Plus" onClick={() => toast("success", "Primary clicked")}>Primary</Button>
      <Button variant="secondary" size="sm" leftIcon="Copy" onClick={() => toast("success", "Secondary clicked")}>Secondary</Button>
      <Button variant="ghost" size="sm" onClick={() => toast("success", "Ghost clicked")}>Ghost</Button>
      <Button variant="danger" size="sm" leftIcon="Trash" onClick={() => toast("error", "Danger clicked")}>Danger</Button>
    </div>
  );
}

function KnowledgeGraphDemo() {
  const nodes: GraphNode[] = [
    { id: "r", label: "Tokens", categoryToken: "--sig-cyan" },
    { id: "a", label: "Cascade", parentId: "r", categoryToken: "--sig-mint" },
    { id: "b", label: "Motion", parentId: "r", categoryToken: "--sig-lavender" },
  ];
  return <KnowledgeGraph nodes={nodes} height={240} label="Mini graph preview" />;
}

function EventTimelineDemo() {
  const modal = useModal<TimelineEvent>();
  const events: TimelineEvent[] = [
    { id: "e1", date: "Dec 2026", time: "10:00", title: "Design Token Audit", category: "--sig-cyan", categoryLabel: "Tokens", icon: "Palette" },
    { id: "e2", date: "Dec 2026", time: "14:00", title: "Motion Treaty Review", category: "--sig-mint", categoryLabel: "Motion", icon: "Activity" },
  ];
  return (
    <>
      <EventTimeline events={events} onEventSelect={modal.open} />
      {modal.selectedEvent !== null && <EventModal event={modal.selectedEvent} open={modal.isOpen} onClose={modal.close} />}
    </>
  );
}

function TimelineManagerDemo() {
  const [items, setItems] = useState<TimelineItem[]>([
    { id: "m1", date: "Dec 2026", title: "Zero-hex CSS lock", category: "--sig-mint", categoryLabel: "Core", settled: true },
    { id: "m2", date: "Jan 2027", title: "v5 Atelier launch", category: "--sig-cyan", categoryLabel: "Release" },
  ]);
  return (
    <TimelineManager
      items={items}
      label="Preview milestones"
      onAdd={(n) => setItems((c) => [...c, { id: `m-${c.length + 1}`, ...n }])}
      onToggleSettled={(id) => setItems((c) => c.map((x) => (x.id === id ? { ...x, settled: !x.settled } : x)))}
      onDelete={(id) => setItems((c) => c.filter((x) => x.id !== id))}
    />
  );
}

function ToastTriggerDemo() {
  const toast = useToast();
  return (
    <div style={rowStyle}>
      <Button size="sm" variant="primary" onClick={() => toast("success", "Saved to local workspace")}>Success Toast</Button>
      <Button size="sm" variant="danger" onClick={() => toast("error", "Validation failed")}>Error Toast</Button>
    </div>
  );
}

function ConfirmDialogDemo() {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  return (
    <>
      <Button size="sm" variant="danger" leftIcon="Trash" onClick={() => setOpen(true)}>Open ConfirmDialog</Button>
      <ConfirmDialog
        open={open}
        title="Confirm destructive action?"
        description="Only fires when confirmed; Escape or No cancels safely."
        cancelLabel="No"
        confirmLabel="Yes, Proceed"
        onCancel={() => setOpen(false)}
        onConfirm={() => { setOpen(false); toast("success", "Confirmed!"); }}
      />
    </>
  );
}

function SigWcProgressDemo() {
  const ref = useRef<HTMLElement | null>(null);
  const [val, setVal] = useState(64);
  const bump = () => {
    const next = val >= 90 ? 35 : val + 20;
    ref.current?.setAttribute("value", String(next));
    setVal(next);
  };
  return (
    <div style={stackStyle}>
      <sig-progress-bar ref={ref as never} value={val} accent-token="--sig-mint" label="WC progress"></sig-progress-bar>
      <Button size="sm" variant="secondary" onClick={bump}>Bump to {val >= 90 ? 35 : val + 20}%</Button>
    </div>
  );
}

function SigWcStatRingDemo() {
  const ref = useRef<HTMLElement | null>(null);
  const [val, setVal] = useState(72);
  const toggle = () => {
    const next = val >= 85 ? 40 : 88;
    ref.current?.setAttribute("value", String(next));
    setVal(next);
  };
  return (
    <div style={rowStyle}>
      <sig-stat-ring ref={ref as never} value={val} size={112} accent-token="--sig-cobalt" show-value="true" label="WC ring"></sig-stat-ring>
      <Button size="sm" variant="secondary" onClick={toggle}>Set {val >= 85 ? 40 : 88}%</Button>
    </div>
  );
}

export const V5_PREVIEWS: Record<string, ReactNode> = {
  ThemeProvider: <ThemeProviderDemo />,
  GlobalNav: <GlobalNavDemo />,
  Tabs: <TabsDemo />,
  SigShell: (
    <div style={{ padding: "var(--space-standard)", border: "1px dashed color-mix(in srgb, var(--sig-cyan) 45%, transparent)", borderRadius: "var(--radius-ui)" }}>
      <p style={noteStyle}>Centered 1440px shell container with fluid clamp(20px, 4vw, 48px) gutters.</p>
    </div>
  ),
  SurfaceCard: (
    <SurfaceCard meta="components/surface.tsx" title="Interactive Surface" interactive accentToken="--sig-lavender">
      <p style={noteStyle}>Flat e1 hairline elevation with optional chromatic accent underline.</p>
    </SurfaceCard>
  ),
  PageHero: <PageHero title="ATELIER" subtitle="Intentional typography and structural rhythm." />,
  Icon: (
    <div style={rowStyle}>
      <Icon name="Gauge" size={20} />
      <Icon name="Waypoints" size={20} />
      <Icon name="Activity" size={20} />
      <Icon name="Shapes" size={20} />
      <Icon name="Terminal" size={20} />
    </div>
  ),
  Avatar: (
    <div style={rowStyle}>
      <Avatar name="Ana Souza" ringToken="--sig-peach" />
      <Avatar name="Leo Martins" ringToken="--sig-sky" size={40} />
      <Avatar name="Priya Nair" ringToken="--sig-mint" size={40} />
    </div>
  ),
  SigBadge: (
    <div style={rowStyle}>
      <SigBadge colorToken="--sig-mint" label="Shipped" />
      <SigBadge colorToken="--sig-cyan" label="Kinetic" />
      <SigBadge colorToken="--sig-peach" label="Review" />
    </div>
  ),
  ContentCard: (
    <ContentCard
      category="Platform"
      categoryToken="--sig-peach"
      meta={["25 MIN", "CANARY", "$14"]}
      accentToken="--sig-yellow"
      title="Managed Deploy Pipeline"
      description="Container-query responsive card that switches to media-object layout at 440px+."
      action={{ label: "Inspect" }}
    />
  ),
  ReferenceCard: (
    <ReferenceCard
      tag="JSX"
      title="Surface Snippet"
      accentToken="--sig-sky"
      code={`<SurfaceCard meta="tokens" title="Card" interactive />`}
      link="#/studio"
    />
  ),
  TierCard: (
    <TierCard
      name="Pro License"
      price="$49"
      featured
      accentToken="--sig-mauve-soft"
      features={["All 26 chromatic tokens", "Container queries", "Zero runtime deps"]}
      cta="Select Tier"
    />
  ),
  ProfileCard: (
    <ProfileCard
      name="Ana Souza"
      role="Head of Platform"
      accentToken="--sig-peach"
      stats={[{ label: "Events", value: "24" }, { label: "Members", value: "412" }, { label: "Rating", value: "4.9" }]}
      skills={[{ colorToken: "--sig-peach", label: "Platform" }, { colorToken: "--sig-green", label: "Infra" }]}
    />
  ),
  ActionTile: <ActionTile title="Quick Action" subtitle="Keyboard-ready tile" icon="Shuffle" kbdShortcut="S" />,
  FlipCard: <FlipCard front="Click to flip card" back="Revealed via preserve-3d rotateY(180deg)" />,
  AccordionCard: (
    <AccordionCard title="Grid-Rows Drawer">
      <p style={noteStyle}>Expands smoothly via grid-template-rows 0fr to 1fr without layout hacks.</p>
    </AccordionCard>
  ),
  MatchupCard: (
    <MatchupCard
      left={{ name: "Mocha", ringToken: "--sig-mauve-soft" }}
      right={{ name: "Daylight", ringToken: "--sig-sky" }}
      stakes="Both themes verified for WCAG contrast."
    />
  ),
  FormField: <FormFieldDemo />,
  Input: <InputDemo />,
  TextArea: <TextAreaDemo />,
  Select: <SelectDemo />,
  Checkbox: <CheckboxDemo />,
  RadioCardGroup: <RadioCardGroupDemo />,
  ToggleSwitch: <ToggleSwitchDemo />,
  PasswordInput: <PasswordInputDemo />,
  Button: <ButtonDemo />,
  ProgressBar: <ProgressBar value={74} colorToken="--sig-sky" label="Capacity" limitText="148 / 200" />,
  StatRing: <StatRing value={82} colorToken="--sig-mint" label="Completion" total={100} unit="%" size="md" />,
  StatCard: <StatCard label="Active Nodes" value="18" delta="+4" deltaDirection="up" sparklineData={[8, 10, 11, 14, 15, 18]} colorToken="--sig-cyan" />,
  Sparkline: <Sparkline data={[12, 18, 15, 24, 31, 29, 38]} colorToken="--sig-mint" label="Velocity" />,
  BarChart: (
    <BarChart
      label="Department spend"
      data={[
        { label: "Core", value: 800, max: 1000, colorToken: "--sig-cobalt" },
        { label: "Motion", value: 620, max: 900, colorToken: "--sig-cyan" },
      ]}
    />
  ),
  AreaChart: (
    <AreaChart
      label="Weekly momentum"
      colorToken="--sig-sky"
      points={[{ label: "W1", value: 18 }, { label: "W2", value: 34 }, { label: "W3", value: 52 }, { label: "W4", value: 78 }]}
    />
  ),
  KnowledgeGraph: <KnowledgeGraphDemo />,
  smoothPath: <code style={{ fontSize: "0.8125rem" }}>{smoothPath([{ x: 0, y: 20 }, { x: 40, y: 5 }, { x: 80, y: 15 }])}</code>,
  layoutGraph: <code style={{ fontSize: "0.8125rem" }}>{JSON.stringify(layoutGraph([{ id: "root", label: "Root", categoryToken: "--sig-lavender" }]))}</code>,
  cubicBezierEdge: <code style={{ fontSize: "0.8125rem" }}>{cubicBezierEdge({ x: 40, y: 40 }, { x: 200, y: 120 })}</code>,
  EventTimeline: <EventTimelineDemo />,
  useModal: <EventTimelineDemo />,
  EventModal: <EventTimelineDemo />,
  TimelineManager: <TimelineManagerDemo />,
  ChronicleTimeline: (
    <ChronicleTimeline
      releases={[
        { tag: "v4.3.0", title: "Kinetic Playground v2", story: "Spring physics and OS reduced-motion bypass.", stat: "6 frames", accentToken: "--sig-cyan" },
        { tag: "v5.0", title: "Atelier Studio", story: "Precision architectural rail and 3-pane workbench.", stat: "8 views", accentToken: "--sig-mint" },
      ]}
    />
  ),
  DataTable: (
    <DataTable
      caption="Sample ledger"
      columns={[{ key: "name", header: "Item" }, { key: "status", header: "Status" }, { key: "val", header: "Amount", numeric: true, align: "right" }]}
      rows={[
        { name: "Token Engine", status: <SigBadge colorToken="--sig-mint" label="Ready" />, val: "$120" },
        { name: "Motion Layer", status: "Active", val: "$240" },
      ]}
    />
  ),
  Callout: <Callout status="info">Tokens drive every surface without hardcoded hex values.</Callout>,
  Carousel: (
    <Carousel label="Sample carousel" mode="free-scroll">
      <CarouselItem><div style={{ padding: "var(--space-standard)", background: "var(--bg-inset)" }}>Slide A</div></CarouselItem>
      <CarouselItem><div style={{ padding: "var(--space-standard)", background: "var(--bg-inset)" }}>Slide B</div></CarouselItem>
      <CarouselItem><div style={{ padding: "var(--space-standard)", background: "var(--bg-inset)" }}>Slide C</div></CarouselItem>
    </Carousel>
  ),
  CarouselItem: <CarouselItem><div style={{ padding: "var(--space-standard)", background: "var(--bg-inset)" }}>Carousel Item</div></CarouselItem>,
  ProseBlock: (
    <ProseBlock>
      <h3>Typography Rule</h3>
      <p>Keep body measures readable under 80 characters and reserve accent colors for structured signals.</p>
    </ProseBlock>
  ),
  AnnouncementBanner: <AnnouncementBanner variant="announcement">Atelier Studio v5 runs alongside v4.3.0 on port 5174.</AnnouncementBanner>,
  EmptyState: <EmptyState icon="Search" title="No matches" message="Adjust your query or clear filters." />,
  ToastProvider: <ToastTriggerDemo />,
  useToast: <ToastTriggerDemo />,
  ConfirmDialog: <ConfirmDialogDemo />,
  SigWcSurfaceCard: <sig-surface-card accent-token="--sig-lavender"><div style={{ padding: "var(--space-standard)" }}>Zero-React Custom Element</div></sig-surface-card>,
  SigWcBadge: <div style={rowStyle}><sig-badge accent-token="--sig-mint">Shipped</sig-badge><sig-badge accent-token="--sig-cyan">WC</sig-badge></div>,
  SigWcProgressBar: <SigWcProgressDemo />,
  SigWcStatRing: <SigWcStatRingDemo />,
  SigWcCallout: <sig-callout status="info">Zero-React callout powered by CSS custom properties.</sig-callout>,
  SigWcCarousel: (
    <sig-carousel mode="paged">
      <div style={{ minWidth: 160, padding: "var(--space-standard)", background: "var(--bg-inset)" }}>WC One</div>
      <div style={{ minWidth: 160, padding: "var(--space-standard)", background: "var(--bg-inset)" }}>WC Two</div>
    </sig-carousel>
  ),
};
