import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  AccordionCard,
  Button,
  Carousel,
  CarouselItem,
  ChronicleTimeline,
  ContentCard,
  EmptyState,
  FlipCard,
  Icon,
  MatchupCard,
  ProfileCard,
  ReferenceCard,
  TierCard,
  useToast,
} from "@carcolacha/signature-style/react";
import type { ChronicleRelease, IconName } from "@carcolacha/signature-style/react";
import type { V5View } from "../data/workspace.js";

const DOORS: ReadonlyArray<{
  view: V5View;
  title: string;
  desc: string;
  icon: IconName;
  accent: string;
}> = [
  { view: "workbench", title: "Workbench", desc: "Accent presets, live ledger, contrast badges, and CSS export.", icon: "Gauge", accent: "--color-cake-primary" },
  { view: "graph", title: "Graph Atelier", desc: "Architecture presets, node inspector, and motion choreography.", icon: "Waypoints", accent: "--sig-lavender" },
  { view: "planner", title: "Analytics & Planner", desc: "Scenario forecasts, velocity curves, and milestone health.", icon: "ChartColumn", accent: "--sig-sky" },
  { view: "motion", title: "Motion Lab", desc: "Kinetic Playground v2 with GPU-only springs and sonar.", icon: "Activity", accent: "--sig-cyan" },
  { view: "studio", title: "Pattern Workbench", desc: "57 components in an IDE stage or full grid gallery.", icon: "Shapes", accent: "--sig-peach" },
  { view: "templates", title: "Templates Lab", desc: "Container-query blueprints with live width inspection.", icon: "LayoutTemplate", accent: "--sig-mint" },
  { view: "media", title: "Media & Decks", desc: "Video reel, synced transcripts, 16:9 slides, and audio waveforms.", icon: "Film", accent: "--sig-cyan" },
  { view: "knowledge", title: "Math, Docs & Sheets", desc: "LaTeX MathML, polyglot code, citations, and formula spreadsheets.", icon: "BookOpen", accent: "--sig-lavender" },
  { view: "codex", title: "AI Codex", desc: "Computed token matrix, Agent Pack, and MCP setup.", icon: "Terminal", accent: "--sig-orchid" },
  { view: "ecosystem", title: "API & Tool Hub", desc: "Curated web dev APIs, stack builder, and AI rules.", icon: "Compass", accent: "--sig-tangerine" },
];

const CHRONICLE: ChronicleRelease[] = [
  { tag: "v1.0", title: "Token Cascade", story: "Mocha & Daylight foundations with zero-hex rules.", stat: "34 tokens", accentToken: "--sig-lavender" },
  { tag: "v3.0", title: "Chromatic Sixteen", story: "Content accents separated cleanly from structural cake UI.", stat: "26 colors", accentToken: "--sig-cobalt" },
  { tag: "v3.7", title: "Kinetic Engine", story: "Native linear() springs and rAF physics.", stat: "60fps GPU", accentToken: "--sig-cyan" },
  { tag: "v4.3", title: "Kinetic Playground v2", story: "Windows reduced-motion bypass and 6 interactive showcases.", stat: "0 violations", accentToken: "--sig-mint" },
  { tag: "v5.0", title: "Atelier Studio", story: "Precision architectural rail, 3-pane IDE, and adaptable starter kit.", stat: "9 views", accentToken: "--sig-pink-bright" },
  { tag: "v5.1", title: "Universal Dashboard & Aesthetic Packs", story: "LaTeX MathML, polyglot code, media/decks, sheets, plus Pixel & Anime packs.", stat: "11 views", accentToken: "--sig-orchid" },
];

export function IndexAtlasView({ onNavigate }: { onNavigate: (view: V5View) => void }) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [carouselMode, setCarouselMode] = useState<"paged-3" | "free-scroll">("free-scroll");

  const q = query.trim().toLowerCase();

  const filteredDoors = useMemo(
    () =>
      q === ""
        ? DOORS
        : DOORS.filter((d) => d.title.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q)),
    [q],
  );

  const filteredChronicle = useMemo(
    () =>
      q === "" || "chronicle evolution history".includes(q)
        ? CHRONICLE
        : CHRONICLE.filter(
            (r) =>
              r.tag.toLowerCase().includes(q) ||
              r.title.toLowerCase().includes(q) ||
              (r.story ?? "").toLowerCase().includes(q),
          ),
    [q],
  );

  const showShowcase =
    q === "" ||
    "archetypes deploy pipeline surface snippet pro license ana souza flipcard matchup".includes(q);

  return (
    <div className="v5-container" data-testid="v5-index">
      <header className="v5-view-head">
        <div className="v5-view-head__titles">
          <h1 className="v5-view-head__title">Master Index Atlas</h1>
          <p className="v5-view-head__sub">
            Navigate every laboratory, preview composite card archetypes, and trace the evolution of the Signature Style system.
          </p>
        </div>
      </header>

      <div className="v5-bar" role="region" aria-label="Index search">
        <div className="v5-search-wrap">
          <input
            type="search"
            className="v5-search"
            value={query}
            placeholder="Search views, archetypes & releases…"
            aria-label="Search Master Index"
            data-testid="v5-index-search"
            onChange={(e) => setQuery(e.target.value)}
          />
          {query !== "" && (
            <button type="button" className="v5-clear" aria-label="Clear search" onClick={() => setQuery("")}>
              ×
            </button>
          )}
        </div>
        <div className="v5-bar__right">
          <span className="v5-pill" data-testid="v5-index-count">
            {filteredDoors.length} views
          </span>
        </div>
      </div>

      {filteredDoors.length === 0 && !showShowcase && filteredChronicle.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-tight)", alignItems: "flex-start" }}>
          <EmptyState
            icon="Search"
            title="No matches"
            message={`Nothing in the atlas matched "${query.trim()}".`}
          />
          <Button size="sm" variant="secondary" onClick={() => setQuery("")}>
            Reset search
          </Button>
        </div>
      ) : null}

      {filteredDoors.length > 0 && (
        <section aria-label="Studio destinations">
          <div className="v5-idx-doors">
            {filteredDoors.map((door) => (
              <button
                key={door.view}
                type="button"
                className="v5-idx-door"
                style={{ "--door-accent": `var(${door.accent})` } as CSSProperties}
                data-testid={`v5-door-${door.view}`}
                onClick={() => onNavigate(door.view)}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                  <Icon name={door.icon} size={18} />
                  <span className="v5-panel__meta">#{door.view}</span>
                </div>
                <strong style={{ fontSize: "1rem", color: "var(--text-bright)" }}>{door.title}</strong>
                <span style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>{door.desc}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {showShowcase && (
        <>
          <div className="v5-idx-row-3">
            <ContentCard
              category="Platform"
              categoryToken="--sig-peach"
              meta={["25 MIN", "CANARY", "$14"]}
              accentToken="--sig-yellow"
              title="Managed Deploy Pipeline"
              description="Container-query responsive card that switches to media-object layout on wide cells."
              action={{ label: "Book Pipeline", onClick: () => toast("success", "Deploy pipeline queued.") }}
            />
            <ReferenceCard
              tag="JSX"
              title="Signature Surface"
              accentToken="--sig-sky"
              code={`<SurfaceCard meta="tokens" title="Atelier" interactive />`}
              link="#/studio"
              onCopied={() => toast("success", "Snippet copied.")}
            />
            <TierCard
              name="Starter System"
              price="$0"
              featured
              accentToken="--sig-mauve-soft"
              features={["3 verified themes", "57 React + WC primitives", "GPU-only motion tokens", "Zero runtime deps"]}
              cta="Copy Install"
              onCta={() => toast("success", "Run: npm i @carcolacha/signature-style")}
            />
          </div>

          <section className="v5-panel">
            <div className="v5-panel__head">
              <h2 className="v5-panel__title">Carousel & Archetype Strip</h2>
              <div className="v5-bar__group">
                <button
                  type="button"
                  className="v5-seg-btn"
                  aria-pressed={carouselMode === "paged-3"}
                  onClick={() => setCarouselMode("paged-3")}
                >
                  3-by-3 Paged
                </button>
                <button
                  type="button"
                  className="v5-seg-btn"
                  aria-pressed={carouselMode === "free-scroll"}
                  onClick={() => setCarouselMode("free-scroll")}
                >
                  Fluid Scroll
                </button>
              </div>
            </div>
            <Carousel label="Design pillars" mode={carouselMode}>
              {[
                { t: "Typography", d: "Inter variable optical scale." },
                { t: "Telemetry", d: "Sparklines and tabular numbers." },
                { t: "Forms", d: "Validation that teaches." },
                { t: "Graphs", d: "Deterministic radial and tree layouts." },
                { t: "Motion", d: "GPU-composited springs only." },
              ].map((item) => (
                <CarouselItem key={item.t}>
                  <div style={{ padding: "var(--space-standard)", background: "var(--bg-inset)", borderRadius: "var(--radius-ui)", minWidth: 200 }}>
                    <strong style={{ display: "block", marginBottom: 4 }}>{item.t}</strong>
                    <span style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>{item.d}</span>
                  </div>
                </CarouselItem>
              ))}
            </Carousel>
          </section>

          <div className="v5-idx-row-4">
            <ProfileCard
              name="Ana Souza"
              role="Head of Platform"
              accentToken="--sig-peach"
              stats={[{ label: "Events", value: "24" }, { label: "Members", value: "412" }, { label: "Rating", value: "4.9" }]}
              skills={[{ colorToken: "--sig-peach", label: "Platform" }, { colorToken: "--sig-green", label: "Infra" }]}
            />
            <FlipCard front="Hover or Click to Flip" back="3D rotateY(180deg) backface-hidden" />
            <AccordionCard title="Design Rules">
              <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.875rem" }}>
                Zero hex in stylesheets, hairline separation, and strict reduced-motion parity.
              </p>
            </AccordionCard>
            <MatchupCard
              left={{ name: "SSR", ringToken: "--sig-mauve-soft" }}
              right={{ name: "SPA", ringToken: "--sig-sky" }}
              stakes="Same token contract on server or client."
            />
          </div>
        </>
      )}

      {filteredChronicle.length > 0 && (
        <section className="v5-panel">
          <div className="v5-panel__head">
            <h2 className="v5-panel__title">System Evolution Chronicle</h2>
            <span className="v5-panel__meta">v1.0 to v5.0</span>
          </div>
          <ChronicleTimeline releases={filteredChronicle} />
        </section>
      )}
    </div>
  );
}
