import { createElement, type ReactNode } from "react";

const GREEK: Record<string, string> = {
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  epsilon: "ε",
  varepsilon: "ϵ",
  zeta: "ζ",
  eta: "η",
  theta: "θ",
  vartheta: "ϑ",
  iota: "ι",
  kappa: "κ",
  lambda: "λ",
  mu: "μ",
  nu: "ν",
  xi: "ξ",
  pi: "π",
  rho: "ρ",
  sigma: "σ",
  tau: "τ",
  upsilon: "υ",
  phi: "φ",
  varphi: "ϕ",
  chi: "χ",
  psi: "ψ",
  omega: "ω",
  Gamma: "Γ",
  Delta: "Δ",
  Theta: "Θ",
  Lambda: "Λ",
  Xi: "Ξ",
  Pi: "Π",
  Sigma: "Σ",
  Phi: "Φ",
  Psi: "Ψ",
  Omega: "Ω",
};

const BLACKBOARD: Record<string, string> = {
  R: "ℝ",
  N: "ℕ",
  Z: "ℤ",
  Q: "ℚ",
  C: "ℂ",
  E: "𝔼",
  P: "ℙ",
};

const SYMBOLS: Record<string, string> = {
  infty: "∞",
  partial: "∂",
  nabla: "∇",
  pm: "±",
  mp: "∓",
  times: "×",
  cdot: "·",
  div: "÷",
  leq: "≤",
  le: "≤",
  geq: "≥",
  ge: "≥",
  neq: "≠",
  ne: "≠",
  approx: "≈",
  equiv: "≡",
  sim: "∼",
  in: "∈",
  notin: "∉",
  subset: "⊂",
  subseteq: "⊆",
  cup: "∪",
  cap: "∩",
  forall: "∀",
  exists: "∃",
  rightarrow: "→",
  to: "→",
  leftarrow: "←",
  Rightarrow: "⇒",
  Leftarrow: "⇐",
  leftrightarrow: "↔",
  iff: "⇔",
  ldots: "…",
  cdots: "⋯",
  dots: "…",
  quad: " ",
  ",": " ",
  ";": " ",
  " ": " ",
  "|": "‖",
  "{": "{",
  "}": "}",
  "%": "%",
  "&": "&",
  $: "$",
};

const BIG_OPS: Record<string, string> = {
  sum: "∑",
  prod: "∏",
  int: "∫",
  lim: "lim",
};

const ACCENTS: Record<string, string> = {
  hat: "^",
  bar: "¯",
  vec: "→",
  tilde: "~",
};

let keyCounter = 0;
function k(prefix: string): string {
  keyCounter += 1;
  return `${prefix}-${keyCounter}`;
}

function mml(
  tag: string,
  props: Record<string, unknown> | null,
  ...children: ReactNode[]
): ReactNode {
  return createElement(tag, { key: k(tag), ...(props ?? {}) }, ...children);
}

class Parser {
  private i = 0;
  constructor(private readonly src: string) {}

  private skipWs() {
    while (this.i < this.src.length && /\s/.test(this.src[this.i])) {
      this.i += 1;
    }
  }

  private peek(): string {
    return this.src[this.i] ?? "";
  }

  private readRawBraceGroup(): string {
    this.skipWs();
    if (this.peek() !== "{") {
      const ch = this.src[this.i] ?? "";
      this.i += ch ? 1 : 0;
      return ch;
    }
    this.i += 1; // skip '{'
    let depth = 1;
    const start = this.i;
    while (this.i < this.src.length && depth > 0) {
      const c = this.src[this.i];
      if (c === "{") depth += 1;
      else if (c === "}") depth -= 1;
      this.i += 1;
    }
    return this.src.slice(start, Math.max(start, this.i - (depth === 0 ? 1 : 0)));
  }

  private readBracketGroup(): string | null {
    this.skipWs();
    if (this.peek() !== "[") return null;
    this.i += 1;
    const start = this.i;
    while (this.i < this.src.length && this.src[this.i] !== "]") {
      this.i += 1;
    }
    const content = this.src.slice(start, this.i);
    if (this.peek() === "]") this.i += 1;
    return content;
  }

  private readCommandName(): string {
    this.i += 1; // skip '\'
    if (this.i >= this.src.length) return "";
    const first = this.src[this.i];
    if (!/[A-Za-z]/.test(first)) {
      this.i += 1;
      return first;
    }
    const start = this.i;
    while (this.i < this.src.length && /[A-Za-z]/.test(this.src[this.i])) {
      this.i += 1;
    }
    return this.src.slice(start, this.i);
  }

  parseSequence(stopTokens: string[] = []): ReactNode[] {
    const out: ReactNode[] = [];
    while (this.i < this.src.length) {
      this.skipWs();
      if (this.i >= this.src.length) break;
      if (stopTokens.some((tok) => this.src.startsWith(tok, this.i))) break;
      const node = this.parseAtomWithScripts();
      if (node !== null) out.push(node);
    }
    return out;
  }

  private parseGroupOrAtom(): ReactNode {
    this.skipWs();
    if (this.i >= this.src.length) return mml("mrow", null);
    if (this.peek() === "{") {
      this.i += 1;
      const items = this.parseSequence(["}"]);
      if (this.peek() === "}") this.i += 1;
      return items.length === 1 ? items[0] : mml("mrow", null, ...items);
    }
    return this.parseAtom() ?? mml("mrow", null);
  }

  private parseAtomWithScripts(): ReactNode | null {
    const base = this.parseAtom();
    if (base === null) return null;

    let sub: ReactNode | null = null;
    let sup: ReactNode | null = null;

    while (this.i < this.src.length) {
      this.skipWs();
      const ch = this.peek();
      if (ch === "_" && sub === null) {
        this.i += 1;
        sub = this.parseGroupOrAtom();
      } else if (ch === "^" && sup === null) {
        this.i += 1;
        sup = this.parseGroupOrAtom();
      } else {
        break;
      }
    }

    if (sub === null && sup === null) return base;

    const isBigOp =
      typeof base === "object" &&
      base !== null &&
      "props" in base &&
      Boolean((base as { props?: { "data-big-op"?: boolean } }).props?.["data-big-op"]);

    if (isBigOp) {
      if (sub && sup) return mml("munderover", null, base, sub, sup);
      if (sub) return mml("munder", null, base, sub);
      return mml("mover", null, base, sup);
    }

    if (sub && sup) return mml("msubsup", null, base, sub, sup);
    if (sub) return mml("msub", null, base, sub);
    return mml("msup", null, base, sup);
  }

  private parseAtom(): ReactNode | null {
    this.skipWs();
    if (this.i >= this.src.length) return null;
    const ch = this.peek();

    if (ch === "{") {
      this.i += 1;
      const items = this.parseSequence(["}"]);
      if (this.peek() === "}") this.i += 1;
      return items.length === 1 ? items[0] : mml("mrow", null, ...items);
    }

    if (ch === "}") {
      this.i += 1;
      return null;
    }

    if (ch === "\\") {
      const cmd = this.readCommandName();
      if (!cmd) return null;

      if (cmd === "frac" || cmd === "dfrac") {
        const num = this.parseGroupOrAtom();
        const den = this.parseGroupOrAtom();
        return mml("mfrac", null, num, den);
      }

      if (cmd === "sqrt") {
        const idx = this.readBracketGroup();
        const radicand = this.parseGroupOrAtom();
        if (idx !== null) {
          const idxNode = new Parser(idx).parseGroupOrAtom();
          return mml("mroot", null, radicand, idxNode);
        }
        return mml("msqrt", null, radicand);
      }

      if (cmd === "text" || cmd === "mathrm" || cmd === "operatorname") {
        const raw = this.readRawBraceGroup();
        return mml(cmd === "text" ? "mtext" : "mi", { mathvariant: "normal" }, raw);
      }

      if (cmd === "mathbf") {
        const raw = this.readRawBraceGroup();
        return mml("mi", { mathvariant: "bold" }, raw);
      }

      if (cmd === "mathbb") {
        const raw = this.readRawBraceGroup().trim();
        const mapped = raw
          .split("")
          .map((c) => BLACKBOARD[c] ?? c)
          .join("");
        return mml("mi", null, mapped);
      }

      if (cmd in ACCENTS) {
        const inner = this.parseGroupOrAtom();
        return mml("mover", { accent: "true" }, inner, mml("mo", null, ACCENTS[cmd]));
      }

      if (cmd === "left" || cmd === "right") {
        this.skipWs();
        const delim = this.src[this.i] ?? "";
        if (delim === "\\") {
          const dCmd = this.readCommandName();
          return mml("mo", { stretchy: "true" }, SYMBOLS[dCmd] ?? dCmd);
        }
        if (delim === ".") {
          this.i += 1;
          return mml("mo", null, "");
        }
        this.i += delim ? 1 : 0;
        return mml("mo", { stretchy: "true" }, delim);
      }

      if (cmd === "begin") {
        const env = this.readRawBraceGroup().trim();
        const endMarker = `\\end{${env}}`;
        const endIdx = this.src.indexOf(endMarker, this.i);
        const body = endIdx === -1 ? this.src.slice(this.i) : this.src.slice(this.i, endIdx);
        this.i = endIdx === -1 ? this.src.length : endIdx + endMarker.length;

        const rows = body
          .split(/\\\\/)
          .map((r) => r.trim())
          .filter((r) => r.length > 0)
          .map((row) =>
            mml(
              "mtr",
              null,
              ...row.split("&").map((cell) => {
                const cellNodes = new Parser(cell.trim()).parseSequence();
                return mml("mtd", null, ...(cellNodes.length ? cellNodes : [mml("mrow", null)]));
              }),
            ),
          );
        const table = mml("mtable", null, ...rows);
        if (env === "pmatrix") {
          return mml("mrow", null, mml("mo", null, "("), table, mml("mo", null, ")"));
        }
        if (env === "bmatrix") {
          return mml("mrow", null, mml("mo", null, "["), table, mml("mo", null, "]"));
        }
        return table;
      }

      if (cmd in BIG_OPS) {
        return mml("mo", { "data-big-op": true, largeop: "true" }, BIG_OPS[cmd]);
      }

      if (cmd in GREEK) {
        return mml("mi", null, GREEK[cmd]);
      }

      if (cmd in SYMBOLS) {
        return mml("mo", null, SYMBOLS[cmd]);
      }

      return mml("mi", null, cmd);
    }

    // Number literal
    if (/[0-9]/.test(ch)) {
      const start = this.i;
      while (this.i < this.src.length && /[0-9.]/.test(this.src[this.i])) {
        this.i += 1;
      }
      return mml("mn", null, this.src.slice(start, this.i));
    }

    // Single identifier letter
    if (/[A-Za-z]/.test(ch)) {
      this.i += 1;
      return mml("mi", null, ch);
    }

    // Operator or punctuation
    this.i += 1;
    if (ch === "-") return mml("mo", null, "−");
    return mml("mo", null, ch);
  }
}

export function LatexMath({
  tex,
  display = false,
  className = "",
}: {
  tex: string;
  display?: boolean;
  className?: string;
}) {
  keyCounter = 0;
  let children: ReactNode[];
  try {
    children = new Parser(tex).parseSequence();
  } catch {
    children = [mml("mtext", null, tex)];
  }

  return createElement(
    "math",
    {
      xmlns: "http://www.w3.org/1998/Math/MathML",
      display: display ? "block" : "inline",
      className: `v5-math ${display ? "v5-math--block" : "v5-math--inline"} ${className}`.trim(),
      "aria-label": tex,
    },
    ...(children.length ? children : [mml("mrow", null)]),
  );
}
