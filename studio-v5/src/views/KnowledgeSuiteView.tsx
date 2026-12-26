import { useMemo, useState } from "react";
import {
  Button,
  Callout,
  Input,
  SigBadge,
  SurfaceCard,
  TextArea,
  useToast,
} from "@carcolacha/signature-style/react";
import { LatexMath } from "../lib/latex-mathml.js";
import { CodeBlock, type CodeLanguage } from "../lib/syntax-highlight.js";
import { evaluateCell, gridToCsv } from "../lib/sheet-formula.js";
import { safeHref } from "../data/workspace.js";

const MATH_PRESETS = [
  { id: "euler", label: "Euler's Identity", tex: "e^{i\\pi} + 1 = 0" },
  {
    id: "attention",
    label: "Scaled Attention",
    tex: "\\text{Attention}(Q,K,V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V",
  },
  {
    id: "gaussian",
    label: "Gaussian Integral",
    tex: "\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}",
  },
  {
    id: "bayes",
    label: "Bayes' Theorem",
    tex: "P(A \\mid B) = \\frac{P(B \\mid A) P(A)}{P(B)}",
  },
  {
    id: "grad",
    label: "Gradient Descent",
    tex: "\\theta_{t+1} = \\theta_t - \\eta \\nabla_{\\theta} \\mathcal{L}(\\theta_t)",
  },
  {
    id: "rot",
    label: "2x2 Rotation",
    tex: "R(\\theta) = \\begin{bmatrix} \\cos\\theta & -\\sin\\theta \\\\ \\sin\\theta & \\cos\\theta \\end{bmatrix}",
  },
] as const;

const CODE_EXAMPLES: Record<
  CodeLanguage,
  { filename: string; code: string; diffLines?: Record<number, "add" | "del"> }
> = {
  typescript: {
    filename: "src/tokens.ts",
    code: `export function applyToken(el: HTMLElement, token: string, value: string): void {\n  // Enforce var(--sig-*) cascade without inline hex literals\n  el.style.setProperty(token, value);\n}`,
    diffLines: { 3: "add" },
  },
  python: {
    filename: "src/core/audit.py",
    code: `def gate_failed(checks: list[dict]) -> bool:\n    # Critical or high findings block merge onto main\n    return any(c["severity"] in ("critical", "high") for c in checks)`,
  },
  rust: {
    filename: "src/spring.rs",
    code: `pub fn clamp_ratio(fg: f64, bg: f64) -> Result<f64, &'static str> {\n    if fg <= 0.0 || bg <= 0.0 { return Err("invalid luminance"); }\n    Ok((fg.max(bg) + 0.05) / (fg.min(bg) + 0.05))\n}`,
  },
  cpp: {
    filename: "include/matrix.hpp",
    code: `template <typename T>\nconstexpr T dot2(const T ax, const T ay, const T bx, const T by) {\n    return ax * bx + ay * by;\n}`,
  },
  sql: {
    filename: "queries/metrics.sql",
    code: `SELECT category, COUNT(*) AS components, AVG(contrast_ratio) AS mean_wcag\nFROM ui_audit_runs\nWHERE status = 'pass'\nGROUP BY category\nORDER BY mean_wcag DESC;`,
  },
  bash: {
    filename: "scripts/verify.sh",
    code: `#!/usr/bin/env bash\nset -euo pipefail\nnpm run studio:v5:context && npm run verify:style`,
  },
  latex: {
    filename: "paper/main.tex",
    code: `\\section{Energy-Minimizing Springs}\nLet $\\theta \\in \\mathbb{R}^d$ denote the layout state:\n\\begin{equation}\n  \\theta_{t+1} = \\theta_t - \\eta \\nabla_\\theta \\mathcal{L}(\\theta_t)\n\\end{equation}`,
  },
  json: {
    filename: "ecosystem.json",
    code: `{\n  "system": "signature-style",\n  "version": "5.1.0",\n  "aestheticPacks": ["atelier", "pixel", "anime"]\n}`,
  },
};

const SOURCES = [
  {
    id: 1,
    domain: "arxiv.org",
    title: "Attention Is All You Need",
    authors: "Vaswani et al.",
    year: "2017",
    readTime: "15 min",
    url: "https://arxiv.org/abs/1706.03762",
    summary: "Introduces scaled dot-product self-attention and multi-head sequence modeling.",
    bibtex: `@inproceedings{vaswani2017attention,\n  title={Attention Is All You Need},\n  author={Vaswani, Ashish and Shazeer, Noam and others},\n  booktitle={NeurIPS},\n  year={2017}\n}`,
    apa: "Vaswani, A., et al. (2017). Attention Is All You Need. Advances in Neural Information Processing Systems (NeurIPS).",
    ieee: '[1] A. Vaswani et al., "Attention Is All You Need," in NeurIPS, 2017.',
  },
  {
    id: 2,
    domain: "w3.org",
    title: "WCAG 2.2 Contrast & Non-Text Minimums",
    authors: "W3C Accessibility Guidelines Working Group",
    year: "2023",
    readTime: "8 min",
    url: "https://www.w3.org/TR/WCAG22/",
    summary: "Defines 4.5:1 body text contrast and 3.0:1 UI graphical-object luminance floors.",
    bibtex: `@techreport{w3c2023wcag22,\n  title={Web Content Accessibility Guidelines (WCAG) 2.2},\n  author={{W3C}},\n  institution={World Wide Web Consortium},\n  year={2023}\n}`,
    apa: "W3C. (2023). Web Content Accessibility Guidelines (WCAG) 2.2. World Wide Web Consortium.",
    ieee: '[2] W3C, "Web Content Accessibility Guidelines (WCAG) 2.2," W3C Recommendation, 2023.',
  },
  {
    id: 3,
    domain: "modelcontextprotocol.io",
    title: "Model Context Protocol Specification",
    authors: "MCP Maintainers",
    year: "2025",
    readTime: "10 min",
    url: "https://modelcontextprotocol.io/",
    summary: "Standardizes tools and read-only resources between AI coding agents and local design/dev servers.",
    bibtex: `@misc{mcp2025spec,\n  title={Model Context Protocol Specification},\n  author={{MCP Contributors}},\n  year={2025},\n  url={https://modelcontextprotocol.io/}\n}`,
    apa: "MCP Contributors. (2025). Model Context Protocol Specification. https://modelcontextprotocol.io/.",
    ieee: '[3] MCP Contributors, "Model Context Protocol Specification," 2025.',
  },
] as const;

const COLS = ["A", "B", "C", "D", "E"] as const;
const ROW_COUNT = 7;

const INITIAL_GRID: Record<string, string> = {
  A1: "Workstream",
  B1: "Hours",
  C1: "Rate ($)",
  D1: "Total ($)",
  E1: "Tier",
  A2: "Token System",
  B2: "18",
  C2: "95",
  D2: "=B2*C2",
  E2: "Core",
  A3: "Motion Engine",
  B3: "12",
  C3: "110",
  D3: "=B3*C3",
  E3: "Core",
  A4: "MCP Server",
  B4: "14",
  C4: "125",
  D4: "=B4*C4",
  E4: "AI",
  A5: "MathML & Code",
  B5: "10",
  C5: "105",
  D5: "=B5*C5",
  E5: "Docs",
  A6: "Security Audit",
  B6: "8",
  C6: "130",
  D6: "=B6*C6",
  E6: "Ops",
  A7: "Summary",
  B7: "=SUM(B2:B6)",
  C7: "=AVG(C2:C6)",
  D7: "=SUM(D2:D6)",
  E7: "=MAX(D2:D6)",
};

export function KnowledgeSuiteView() {
  const toast = useToast();
  const [sectionFilter, setSectionFilter] = useState<"all" | "math" | "code" | "links" | "sheets">("all");

  // LaTeX state
  const [texInput, setTexInput] = useState<string>(MATH_PRESETS[1].tex);

  // Polyglot Code state
  const [lang, setLang] = useState<CodeLanguage>("typescript");

  // Links & Citations state
  const [selectedSourceId, setSelectedSourceId] = useState<number>(1);
  const [citationFmt, setCitationFmt] = useState<"bibtex" | "apa" | "ieee">("bibtex");
  const [bookmarked, setBookmarked] = useState<Record<number, boolean>>({ 1: true });

  // Sheets state
  const [grid, setGrid] = useState<Record<string, string>>(INITIAL_GRID);
  const [selectedCell, setSelectedCell] = useState<string>("D7");

  const selectedSource = SOURCES.find((s) => s.id === selectedSourceId) ?? SOURCES[0];
  const activeCitation = selectedSource[citationFmt];
  const selectedRaw = grid[selectedCell] ?? "";

  const renderedMath = useMemo(() => <LatexMath tex={texInput} display />, [texInput]);
  const evaluatedGrid = useMemo(() => {
    const out: Record<string, ReturnType<typeof evaluateCell>> = {};
    for (let r = 1; r <= ROW_COUNT; r += 1) {
      for (const c of COLS) {
        const id = `${c}${r}`;
        out[id] = evaluateCell(id, grid);
      }
    }
    return out;
  }, [grid]);
  const selectedEval = evaluatedGrid[selectedCell] ?? { display: "", numeric: null };

  const codeEntry = CODE_EXAMPLES[lang];
  const polyglotCodeNode = useMemo(
    () => (
      <CodeBlock
        code={codeEntry.code}
        language={lang}
        filename={codeEntry.filename}
        diffLines={codeEntry.diffLines}
        onCopy={() => {
          navigator.clipboard?.writeText(codeEntry.code);
          toast("success", `Copied ${lang} snippet.`);
        }}
      />
    ),
    [codeEntry, lang, toast],
  );

  return (
    <div className="v5-container v5-univ-stack" data-testid="v5-knowledge">
      <header className="v5-view-head">
        <div className="v5-view-head__titles">
          <h1 className="v5-view-head__title">Math, Docs &amp; Sheets Studio</h1>
          <p className="v5-view-head__sub">
            Zero-dependency LaTeX MathML typesetting, polyglot syntax highlighting, rich citations, interactive formula spreadsheets, and structured academic docs.
          </p>
        </div>
        <div className="v5-view-head__actions">
          <SigBadge colorToken="--sig-lavender" label="Zero External Deps" />
        </div>
      </header>

      <div className="v5-bar" role="region" aria-label="Knowledge studio filter">
        <div className="v5-seg" role="group" aria-label="Filter modules">
          {(["all", "math", "code", "links", "sheets"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className="v5-seg-btn"
              aria-pressed={sectionFilter === tab}
              onClick={() => setSectionFilter(tab)}
            >
              {tab === "all" ? "All Modules" : tab === "math" ? "LaTeX & Math" : tab === "code" ? "Polyglot Code" : tab === "links" ? "Links & Citations" : "Sheets & Docs"}
            </button>
          ))}
        </div>
      </div>

      {(sectionFilter === "all" || sectionFilter === "math") && (
        <SurfaceCard elevation="raised">
          <div className="v5-panel__head">
            <div>
              <h2 className="v5-panel__title">LaTeX &amp; MathML Workbench</h2>
              <p className="v5-panel__meta">Live native browser MathML renderer · presets · Theorem &amp; Proof blocks</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                navigator.clipboard?.writeText(texInput);
                toast("success", "Copied LaTeX source.");
              }}
            >
              Copy LaTeX
            </Button>
          </div>

          <div className="v5-seg" role="group" aria-label="LaTeX presets" style={{ marginBottom: 12 }}>
            {MATH_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="v5-seg-btn"
                aria-pressed={texInput === p.tex}
                onClick={() => setTexInput(p.tex)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="v5-math-split">
            <TextArea
              aria-label="LaTeX expression input"
              value={texInput}
              onChange={(e) => setTexInput(e.target.value)}
              rows={4}
            />
            <div className="v5-math-preview" data-testid="v5-math-preview">
              {renderedMath}
              <span className="v5-timecode">(1.1)</span>
            </div>
          </div>

          <div className="v5-theorem-box" style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>Theorem 1.1 (WCAG Luminance Monotonicity)</strong>
              <SigBadge colorToken="--sig-mint" label="Verified" />
            </div>
            <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.875rem" }}>
              For any surface luminance <LatexMath tex="L_1 \ge L_2 \ge 0" />, the contrast ratio{" "}
              <LatexMath tex="C = \frac{L_1 + 0.05}{L_2 + 0.05}" /> is strictly bounded below by{" "}
              <LatexMath tex="1.0" /> and reaches <LatexMath tex="C \ge 4.5" /> for Mocha text tokens. ∎
            </p>
          </div>
        </SurfaceCard>
      )}

      {(sectionFilter === "all" || sectionFilter === "code") && (
        <SurfaceCard elevation="raised">
          <div className="v5-panel__head">
            <div>
              <h2 className="v5-panel__title">Polyglot Code Workbench</h2>
              <p className="v5-panel__meta">Zero-dependency tokenizer for 8 languages with line numbers and diff markers</p>
            </div>
            <SigBadge colorToken="--sig-sky" label={lang.toUpperCase()} />
          </div>

          <div className="v5-seg" role="group" aria-label="Select programming language" style={{ marginBottom: 12 }}>
            {(Object.keys(CODE_EXAMPLES) as CodeLanguage[]).map((l) => (
              <button
                key={l}
                type="button"
                className="v5-seg-btn"
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
              >
                {l}
              </button>
            ))}
          </div>

          {polyglotCodeNode}
        </SurfaceCard>
      )}

      {(sectionFilter === "all" || sectionFilter === "links") && (
        <SurfaceCard elevation="raised">
          <div className="v5-panel__head">
            <div>
              <h2 className="v5-panel__title">Rich Links, Footnotes &amp; Academic Citations</h2>
              <p className="v5-panel__meta">Click any inline footnote or card to switch BibTeX / APA / IEEE output</p>
            </div>
            <SigBadge colorToken="--sig-peach" label={`Source [${selectedSource.id}]`} />
          </div>

          <p style={{ marginTop: 0, lineHeight: 1.7 }}>
            Modern agentic UI systems combine attention-based reasoning
            <button
              type="button"
              className="v5-footnote-btn"
              onClick={() => setSelectedSourceId(1)}
            >
              [1]
            </button>{" "}
            with verifiable contrast floors
            <button
              type="button"
              className="v5-footnote-btn"
              onClick={() => setSelectedSourceId(2)}
            >
              [2]
            </button>{" "}
            and standardized MCP tool/resource interfaces
            <button
              type="button"
              className="v5-footnote-btn"
              onClick={() => setSelectedSourceId(3)}
            >
              [3]
            </button>
            .
          </p>

          <div className="v5-links-grid">
            {SOURCES.map((src) => (
              <div
                key={src.id}
                className="v5-link-card"
                data-selected={src.id === selectedSourceId ? "true" : "false"}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <SigBadge colorToken="--sig-cyan" label={`${src.domain} · ${src.readTime}`} />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setBookmarked((b) => ({ ...b, [src.id]: !b[src.id] }))
                    }
                  >
                    {bookmarked[src.id] ? "Saved" : "Save"}
                  </Button>
                </div>
                <strong style={{ fontSize: "0.9375rem" }}>
                  [{src.id}] {src.title}
                </strong>
                <span style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>
                  {src.authors} ({src.year}) — {src.summary}
                </span>
                <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedSourceId(src.id)}
                  >
                    Cite
                  </Button>
                  <a
                    href={safeHref(src.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="v5-rail__action-link"
                  >
                    Open Source
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 14 }}>
            <div className="v5-seg" role="group" aria-label="Citation format" style={{ marginBottom: 8 }}>
              {(["bibtex", "apa", "ieee"] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  className="v5-seg-btn"
                  aria-pressed={citationFmt === fmt}
                  onClick={() => setCitationFmt(fmt)}
                >
                  {fmt.toUpperCase()}
                </button>
              ))}
            </div>
            <CodeBlock
              code={activeCitation}
              language={citationFmt === "bibtex" ? "latex" : "json"}
              filename={`citation-${selectedSource.id}.${citationFmt === "bibtex" ? "bib" : "txt"}`}
              onCopy={() => {
                navigator.clipboard?.writeText(activeCitation);
                toast("success", `Copied ${citationFmt.toUpperCase()} citation.`);
              }}
            />
          </div>
        </SurfaceCard>
      )}

      {(sectionFilter === "all" || sectionFilter === "sheets") && (
        <div className="v5-univ-stack">
          <SurfaceCard elevation="raised">
            <div className="v5-panel__head">
              <div>
                <h2 className="v5-panel__title">Interactive Sheets / Excel Grid</h2>
                <p className="v5-panel__meta">Safe formula parser (`=SUM`, `=AVG`, `=MIN`, `=MAX`, `=B2*C2`) · CSV export</p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const csv = gridToCsv(COLS, ROW_COUNT, grid);
                    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "signature-sheet.csv";
                    a.click();
                    URL.revokeObjectURL(url);
                    toast("success", "Exported signature-sheet.csv.");
                  }}
                >
                  Export CSV
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setGrid(INITIAL_GRID);
                    toast("success", "Reset sheet values.");
                  }}
                >
                  Reset
                </Button>
              </div>
            </div>

            <div className="v5-sheet-bar">
              <SigBadge colorToken="--sig-cobalt" label={`${selectedCell} = ${selectedEval.display}`} />
              <div style={{ flex: "1 1 220px" }}>
                <Input
                  aria-label="Formula bar input"
                  value={selectedRaw}
                  onChange={(e) =>
                    setGrid((prev) => ({ ...prev, [selectedCell]: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="v5-sheet-wrap">
              <table className="v5-sheet-table">
                <thead>
                  <tr>
                    <th aria-label="Row" />
                    {COLS.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: ROW_COUNT }, (_, rIdx) => {
                    const row = rIdx + 1;
                    return (
                      <tr key={row}>
                        <th>{row}</th>
                        {COLS.map((col) => {
                          const id = `${col}${row}`;
                          const ev = evaluatedGrid[id];
                          return (
                            <td
                              key={id}
                              className="v5-sheet-td"
                              data-selected={selectedCell === id ? "true" : "false"}
                              data-testid={`v5-cell-${id}`}
                              onClick={() => setSelectedCell(id)}
                            >
                              <div className="v5-sheet-cell">{ev.display}</div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SurfaceCard>

          <SurfaceCard elevation="raised">
            <div className="v5-panel__head">
              <div>
                <h2 className="v5-panel__title">Rich Document Monograph</h2>
                <p className="v5-panel__meta">Outline TOC + inline LaTeX + embedded code + callouts</p>
              </div>
              <SigBadge colorToken="--sig-orchid" label="v5.1 Spec" />
            </div>

            <div className="v5-doc-layout">
              <nav className="v5-doc-toc" aria-label="Document outline">
                <strong>Contents</strong>
                <a href="#/knowledge">1. Abstract</a>
                <a href="#/knowledge">2. Mathematical Basis</a>
                <a href="#/knowledge">3. Code Contract</a>
              </nav>
              <div style={{ display: "grid", gap: 10 }}>
                <p style={{ margin: 0 }}>
                  <strong>1. Abstract.</strong> Studio v5 unifies dashboards, presentations, spreadsheets, and technical monographs under a single semantic token layer.
                </p>
                <p style={{ margin: 0 }}>
                  <strong>2. Mathematical Basis.</strong> Formula evaluation avoids dynamic code execution by parsing expressions into an AST in <LatexMath tex="O(n)" /> time.
                </p>
                <Callout status="success">
                  <strong>3. Ready for Human + AI Workflows.</strong> Switch between Atelier, Pixel, and Anime packs in the left rail to preview how every math, code, sheet, and media component adapts without losing contrast.
                </Callout>
              </div>
            </div>
          </SurfaceCard>
        </div>
      )}
    </div>
  );
}
