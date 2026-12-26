import { useMemo, useState } from "react";
import { Button, EmptyState, SigBadge, useToast } from "@carcolacha/signature-style/react";
import {
  ECOSYSTEM_CATEGORIES,
  ECOSYSTEM_ITEMS,
  buildCombinedInstallCmd,
  buildStackAgentsBlock,
} from "../data/ecosystem.js";
import type { EcosystemCategory, EcosystemItem, EcosystemTier } from "../data/ecosystem.js";
import { safeHref } from "../data/workspace.js";

const TIERS: ReadonlyArray<"all" | EcosystemTier> = ["all", "Open Source", "Free Tier", "Self-Hostable"];

export function EcosystemHubView() {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | EcosystemCategory>("all");
  const [tier, setTier] = useState<"all" | EcosystemTier>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>(["lucide-react", "zod"]);
  const [showAgentsPreview, setShowAgentsPreview] = useState(false);
  const [openSnippets, setOpenSnippets] = useState<Record<string, boolean>>({});

  const q = query.trim().toLowerCase();

  const filteredItems = useMemo(
    () =>
      ECOSYSTEM_ITEMS.filter((item) => {
        if (category !== "all" && item.category !== category) return false;
        if (tier !== "all" && item.tier !== tier) return false;
        if (q === "") return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.signaturePairing.toLowerCase().includes(q) ||
          item.aiRule.toLowerCase().includes(q)
        );
      }),
    [category, tier, q],
  );

  const selectedItems = useMemo(
    () => ECOSYSTEM_ITEMS.filter((item) => selectedIds.includes(item.id)),
    [selectedIds],
  );

  const combinedCmd = useMemo(() => buildCombinedInstallCmd(selectedItems), [selectedItems]);
  const stackAgentsMd = useMemo(() => buildStackAgentsBlock(selectedItems), [selectedItems]);

  const togglePick = (item: EcosystemItem) => {
    setSelectedIds((cur) =>
      cur.includes(item.id) ? cur.filter((id) => id !== item.id) : [...cur, item.id],
    );
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => toast("success", `Copied ${label}`))
      .catch(() => toast("error", "Clipboard unavailable"));
  };

  return (
    <div className="v5-container" data-testid="v5-ecosystem">
      <header className="v5-view-head">
        <div className="v5-view-head__titles">
          <h1 className="v5-view-head__title">API & Tool Ecosystem</h1>
          <p className="v5-view-head__sub">
            Curated web development APIs, UI primitives, and agent tools paired with Signature Style tokens. Select a stack to export one-click CLI installs and tailored AGENTS.md rules.
          </p>
        </div>
        <div className="v5-view-head__meta">
          <span className="v5-pill" data-testid="v5-eco-stack-count">
            Stack: {selectedItems.length} selected
          </span>
        </div>
      </header>

      {/* INTERACTIVE STACK BUILDER */}
      <section className="v5-panel" aria-label="Stack Builder" data-testid="v5-eco-stack">
        <div className="v5-panel__head">
          <h2 className="v5-panel__title">Dual-Layer Stack Builder</h2>
          <div className="v5-bar__group">
            <button
              type="button"
              className="v5-seg-btn"
              aria-pressed={showAgentsPreview}
              onClick={() => setShowAgentsPreview((v) => !v)}
            >
              {showAgentsPreview ? "Hide AGENTS.md" : "Preview AGENTS.md"}
            </button>
            <Button
              size="sm"
              variant="secondary"
              leftIcon="Copy"
              data-testid="v5-eco-copy-cli"
              onClick={() => copyText(combinedCmd, "CLI install command")}
            >
              Copy Install
            </Button>
            <Button
              size="sm"
              variant="primary"
              leftIcon="Copy"
              data-testid="v5-eco-copy-agents"
              onClick={() => copyText(stackAgentsMd, "Stack AGENTS.md")}
            >
              Copy Stack AGENTS.md
            </Button>
            {selectedIds.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="v5-eco-stack-bar">
          <code className="v5-eco-cmd" data-testid="v5-eco-cmd">{combinedCmd}</code>
          <div className="v5-bar__group">
            <SigBadge colorToken="--sig-lavender" label="Signature Core" />
            {selectedItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="v5-seg-btn"
                aria-pressed="true"
                onClick={() => togglePick(item)}
                title={`Remove ${item.name}`}
              >
                {item.name} ×
              </button>
            ))}
          </div>
        </div>

        {showAgentsPreview && (
          <pre className="v5-pw-code">
            <code>{stackAgentsMd}</code>
          </pre>
        )}
      </section>

      {/* FILTER BAR */}
      <div className="v5-bar" role="region" aria-label="Ecosystem filters" data-testid="v5-eco-bar">
        <div className="v5-search-wrap">
          <input
            type="search"
            className="v5-search"
            value={query}
            placeholder="Search APIs, SDKs, or AI rules…"
            aria-label="Search ecosystem"
            data-testid="v5-eco-search"
            onChange={(e) => setQuery(e.target.value)}
          />
          {query !== "" && (
            <button type="button" className="v5-clear" aria-label="Clear search" onClick={() => setQuery("")}>
              ×
            </button>
          )}
        </div>

        <div className="v5-bar__group" role="group" aria-label="Category filter">
          <button
            type="button"
            className="v5-seg-btn"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
          >
            All ({ECOSYSTEM_ITEMS.length})
          </button>
          {ECOSYSTEM_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className="v5-seg-btn"
              aria-pressed={category === cat}
              data-testid={`v5-eco-cat-${cat}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="v5-bar__group" role="group" aria-label="Tier filter">
          {TIERS.map((t) => (
            <button
              key={t}
              type="button"
              className="v5-seg-btn"
              aria-pressed={tier === t}
              onClick={() => setTier(t)}
            >
              {t === "all" ? "All Tiers" : t}
            </button>
          ))}
        </div>

        <div className="v5-bar__right">
          <span className="v5-pill" data-testid="v5-eco-count">
            {filteredItems.length} / {ECOSYSTEM_ITEMS.length}
          </span>
        </div>
      </div>

      {/* CARDS GRID */}
      {filteredItems.length === 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-tight)", alignItems: "flex-start" }}>
          <EmptyState
            icon="Search"
            title="No matching tools"
            message={`No APIs or tools matched "${query.trim()}".`}
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setTier("all");
            }}
          >
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="v5-eco-grid" data-testid="v5-eco-grid">
          {filteredItems.map((item) => {
            const picked = selectedIds.includes(item.id);
            const snippetOpen = openSnippets[item.id] === true;
            return (
              <article key={item.id} className="v5-eco-card" data-testid={`v5-eco-card-${item.id}`}>
                <div className="v5-panel__head">
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <h3 className="v5-panel__title">{item.name}</h3>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <SigBadge colorToken={item.token} label={item.category} />
                      <span className="v5-panel__meta">{item.tier}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="v5-seg-btn"
                    aria-pressed={picked}
                    data-testid={`v5-eco-pick-${item.id}`}
                    onClick={() => togglePick(item)}
                  >
                    {picked ? "In Stack" : "+ Stack"}
                  </button>
                </div>

                <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--text-main)" }}>
                  {item.summary}
                </p>

                <div className="v5-eco-pairing">
                  <span className="v5-bar__label">Signature Pairing</span>
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                    {item.signaturePairing}
                  </p>
                </div>

                <div className="v5-eco-pairing">
                  <span className="v5-bar__label">AI Agent Rule</span>
                  <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                    {item.aiRule}
                  </p>
                </div>

                {snippetOpen && (
                  <pre className="v5-pw-code">
                    <code>{item.starterSnippet}</code>
                  </pre>
                )}

                <div className="v5-bar__group">
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon="Copy"
                    onClick={() => copyText(item.installCmd, `${item.name} install`)}
                  >
                    Copy CLI
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon="Copy"
                    onClick={() => copyText(item.aiRule, `${item.name} AI rule`)}
                  >
                    Copy AI Rule
                  </Button>
                  <button
                    type="button"
                    className="v5-seg-btn"
                    aria-expanded={snippetOpen}
                    onClick={() =>
                      setOpenSnippets((cur) => ({ ...cur, [item.id]: !snippetOpen }))
                    }
                  >
                    {snippetOpen ? "Hide Code" : "Snippet"}
                  </button>
                  <a
                    className="v5-seg-btn"
                    href={safeHref(item.docsUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ textDecoration: "none" }}
                  >
                    Docs
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
