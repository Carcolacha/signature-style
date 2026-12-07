import { useMemo, useState } from "react";
import { Button, EmptyState, SigBadge, useToast } from "@carcolacha/signature-style/react";
import { SET_BLURBS, SET_NAMES, SNIPPETS } from "../../../playground/snippets.js";
import type { SetId } from "../../../playground/snippets.js";
import { V5_PREVIEWS, V5_SET_FRAMES, V5_SET_ORDER } from "../data/patternPreviews.js";

const STAGE_WIDTHS: Record<"full" | "medium" | "compact", string> = {
  full: "100%",
  medium: "640px",
  compact: "360px",
};

export function PatternWorkbenchView() {
  const toast = useToast();
  const [activeSet, setActiveSet] = useState<SetId | "all">("all");
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState("Button");
  const [viewMode, setViewMode] = useState<"ide" | "gallery">("ide");
  const [stageTheme, setStageTheme] = useState<"mocha" | "oled" | "daylight">("mocha");
  const [stageWidth, setStageWidth] = useState<"full" | "medium" | "compact">("full");
  const [codeTab, setCodeTab] = useState<"jsx" | "html">("jsx");
  const [resetEpoch, setResetEpoch] = useState(0);

  const allEntries = useMemo(() => {
    const list: Array<{ setId: SetId; key: string; name: string }> = [];
    for (const setId of V5_SET_ORDER) {
      for (const key of V5_SET_FRAMES[setId]) {
        const snippet = SNIPPETS[key];
        list.push({ setId, key, name: snippet?.componentName ?? key });
      }
    }
    return list;
  }, []);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter((item) => {
      if (activeSet !== "all" && item.setId !== activeSet) return false;
      if (q === "") return true;
      const snippet = SNIPPETS[item.key];
      return (
        item.key.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        SET_NAMES[item.setId].toLowerCase().includes(q) ||
        (snippet?.jsx ?? "").toLowerCase().includes(q)
      );
    });
  }, [allEntries, activeSet, query]);

  const currentItem = useMemo(
    () => allEntries.find((item) => item.key === selectedKey) ?? filteredEntries[0] ?? allEntries[0],
    [allEntries, filteredEntries, selectedKey],
  );

  const activeSnippet = currentItem !== undefined ? SNIPPETS[currentItem.key] : undefined;
  const codeText =
    codeTab === "html"
      ? activeSnippet?.html ?? activeSnippet?.jsx ?? ""
      : activeSnippet?.jsx ?? "";

  const copyCode = (text: string, label: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => toast("success", `Copied ${label}`))
      .catch(() => toast("error", "Clipboard unavailable"));
  };

  return (
    <div className="v5-container" data-testid="v5-pattern-workbench">
      <header className="v5-view-head">
        <div className="v5-view-head__titles">
          <h1 className="v5-view-head__title">Pattern Workbench</h1>
          <p className="v5-view-head__sub">
            Explore all 57 React primitives and Web Components in a fast IDE stage or switch to Gallery mode.
          </p>
        </div>
        <div className="v5-view-head__meta">
          <div className="v5-bar__group" role="group" aria-label="Explorer layout mode">
            <button
              type="button"
              className="v5-seg-btn"
              aria-pressed={viewMode === "ide"}
              data-testid="v5-pw-mode-ide"
              onClick={() => setViewMode("ide")}
            >
              IDE Workbench
            </button>
            <button
              type="button"
              className="v5-seg-btn"
              aria-pressed={viewMode === "gallery"}
              data-testid="v5-pw-mode-gallery"
              onClick={() => setViewMode("gallery")}
            >
              Grid Gallery
            </button>
          </div>
        </div>
      </header>

      <div className="v5-bar" role="region" aria-label="Pattern filters">
        <div className="v5-search-wrap">
          <input
            type="search"
            className="v5-search"
            value={query}
            placeholder="Search 57 components…"
            aria-label="Search components"
            data-testid="v5-pw-search"
            onChange={(e) => setQuery(e.target.value)}
          />
          {query !== "" && (
            <button type="button" className="v5-clear" aria-label="Clear search" onClick={() => setQuery("")}>
              ×
            </button>
          )}
        </div>
        <div className="v5-bar__group" role="group" aria-label="Filter by component set">
          <button
            type="button"
            className="v5-seg-btn"
            aria-pressed={activeSet === "all"}
            onClick={() => setActiveSet("all")}
          >
            All ({allEntries.length})
          </button>
          {V5_SET_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className="v5-seg-btn"
              aria-pressed={activeSet === id}
              onClick={() => setActiveSet(id)}
            >
              Set {id}
            </button>
          ))}
        </div>
        <div className="v5-bar__right">
          <span className="v5-pill" data-testid="v5-pw-count">
            {filteredEntries.length} / {allEntries.length}
          </span>
        </div>
      </div>

      {viewMode === "gallery" ? (
        filteredEntries.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-tight)", alignItems: "flex-start" }}>
            <EmptyState
              icon="Search"
              title="No matching components"
              message={`No components matched "${query.trim()}".`}
            />
            <Button size="sm" variant="secondary" onClick={() => { setQuery(""); setActiveSet("all"); }}>
              Clear filter
            </Button>
          </div>
        ) : (
          <div className="v5-pw-gallery" data-testid="v5-pw-gallery">
            {filteredEntries.map((item) => (
              <section key={item.key} className="v5-panel">
                <div className="v5-panel__head">
                  <h2 className="v5-panel__title">{item.name}</h2>
                  <SigBadge colorToken="--sig-cyan" label={`Set ${item.setId}`} />
                </div>
                <div>{V5_PREVIEWS[item.key]}</div>
                <div className="v5-bar__group">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSelectedKey(item.key);
                      setViewMode("ide");
                    }}
                  >
                    Open in IDE
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon="Copy"
                    onClick={() => copyCode(SNIPPETS[item.key]?.jsx ?? "", `${item.name} JSX`)}
                  >
                    Copy JSX
                  </Button>
                </div>
              </section>
            ))}
          </div>
        )
      ) : (
        <div className="v5-pw-shell">
          <nav className="v5-pw-tree" aria-label="Component list">
            <span className="v5-bar__label">Components</span>
            <div className="v5-pw-list">
              {filteredEntries.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className="v5-pw-item"
                  aria-current={currentItem?.key === item.key ? "true" : undefined}
                  data-testid={`v5-pw-item-${item.key}`}
                  onClick={() => setSelectedKey(item.key)}
                >
                  <span>{item.name}</span>
                  <span className="v5-panel__meta">{item.setId}</span>
                </button>
              ))}
            </div>
          </nav>

          {currentItem !== undefined && activeSnippet !== undefined && (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-standard)", minWidth: 0 }}>
              <section className="v5-panel">
                <div className="v5-panel__head">
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--space-tight)", flexWrap: "wrap" }}>
                    <h2 className="v5-panel__title" data-testid="v5-pw-active-title">{currentItem.name}</h2>
                    <SigBadge colorToken="--sig-lavender" label={`Set ${currentItem.setId}: ${SET_NAMES[currentItem.setId]}`} />
                  </div>
                  <div className="v5-bar__group">
                    {(["mocha", "oled", "daylight"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className="v5-seg-btn"
                        aria-pressed={stageTheme === t}
                        onClick={() => setStageTheme(t)}
                      >
                        {t}
                      </button>
                    ))}
                    {(["full", "medium", "compact"] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        className="v5-seg-btn"
                        aria-pressed={stageWidth === w}
                        onClick={() => setStageWidth(w)}
                      >
                        {w}
                      </button>
                    ))}
                    <Button size="sm" variant="secondary" leftIcon="RotateCcw" onClick={() => setResetEpoch((k) => k + 1)}>
                      Reset
                    </Button>
                  </div>
                </div>
                <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.875rem" }}>
                  {SET_BLURBS[currentItem.setId]}
                </p>
                <div
                  className="v5-pw-stage-wrap"
                  data-sig-theme={stageTheme === "mocha" ? undefined : stageTheme}
                  data-testid="v5-pw-stage"
                >
                  <div
                    key={`${currentItem.key}-${resetEpoch}`}
                    className="v5-pw-stage"
                    style={{ width: STAGE_WIDTHS[stageWidth] }}
                  >
                    {V5_PREVIEWS[currentItem.key] ?? (
                      <EmptyState icon="Hammer" title="Preview pending" message="Check JSX source below." />
                    )}
                  </div>
                </div>
              </section>

              <section className="v5-panel">
                <div className="v5-panel__head">
                  <div className="v5-bar__group" role="group" aria-label="Snippet format">
                    <button
                      type="button"
                      className="v5-seg-btn"
                      aria-pressed={codeTab === "jsx"}
                      onClick={() => setCodeTab("jsx")}
                    >
                      JSX
                    </button>
                    <button
                      type="button"
                      className="v5-seg-btn"
                      aria-pressed={codeTab === "html"}
                      onClick={() => setCodeTab("html")}
                    >
                      HTML
                    </button>
                  </div>
                  <div className="v5-bar__group">
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon="Copy"
                      onClick={() =>
                        copyCode(
                          `import { ${currentItem.name} } from "@carcolacha/signature-style/react";`,
                          `${currentItem.name} import`,
                        )
                      }
                    >
                      Copy Import
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon="Copy"
                      onClick={() => copyCode(codeText, `${currentItem.name} ${codeTab.toUpperCase()}`)}
                    >
                      Copy Snippet
                    </Button>
                  </div>
                </div>
                <pre className="v5-pw-code">
                  <code>{codeText}</code>
                </pre>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
