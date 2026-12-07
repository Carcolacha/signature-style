export interface CellEvaluation {
  display: string;
  numeric: number | null;
  error?: string;
}

const CELL_REF_RE = /^([A-Z]+)(\d+)$/;

function colToIndex(col: string): number {
  let acc = 0;
  for (let i = 0; i < col.length; i += 1) {
    acc = acc * 26 + (col.charCodeAt(i) - 64);
  }
  return acc - 1;
}

function indexToCol(idx: number): string {
  let n = idx + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function expandRange(startRef: string, endRef: string): string[] {
  const m1 = startRef.toUpperCase().match(CELL_REF_RE);
  const m2 = endRef.toUpperCase().match(CELL_REF_RE);
  if (!m1 || !m2) return [];
  const c1 = colToIndex(m1[1]);
  const r1 = Number(m1[2]);
  const c2 = colToIndex(m2[1]);
  const r2 = Number(m2[2]);
  const minC = Math.min(c1, c2);
  const maxC = Math.max(c1, c2);
  const minR = Math.min(r1, r2);
  const maxR = Math.max(r1, r2);
  const refs: string[] = [];
  for (let r = minR; r <= maxR; r += 1) {
    for (let c = minC; c <= maxC; c += 1) {
      refs.push(`${indexToCol(c)}${r}`);
    }
  }
  return refs;
}

type Token =
  | { type: "num"; value: number }
  | { type: "id"; value: string }
  | { type: "op"; value: string };

function tokenizeExpr(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      const m = expr.slice(i).match(/^\d+(?:\.\d+)?/);
      if (!m) throw new Error("#ERR!");
      tokens.push({ type: "num", value: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      const m = expr.slice(i).match(/^[A-Za-z0-9_]+/);
      if (!m) throw new Error("#ERR!");
      tokens.push({ type: "id", value: m[0].toUpperCase() });
      i += m[0].length;
      continue;
    }
    if ("+-*/():,".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }
    throw new Error("#ERR!");
  }
  return tokens;
}

function evalInternal(
  cellId: string,
  grid: Record<string, string>,
  visited: Set<string>,
): CellEvaluation {
  const key = cellId.toUpperCase();
  if (visited.has(key)) {
    return { display: "#CYCLE!", numeric: null, error: "#CYCLE!" };
  }
  const raw = (grid[key] ?? "").trim();
  if (raw === "") return { display: "", numeric: null };

  if (!raw.startsWith("=")) {
    const num = Number(raw);
    if (Number.isFinite(num) && raw !== "") {
      return { display: raw, numeric: num };
    }
    return { display: raw, numeric: null };
  }

  const nextVisited = new Set(visited);
  nextVisited.add(key);

  try {
    const tokens = tokenizeExpr(raw.slice(1));
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => {
      const t = tokens[pos];
      pos += 1;
      return t;
    };

    const parseRangeOrArg = (): number[] => {
      const t0 = peek();
      const t1 = tokens[pos + 1];
      const t2 = tokens[pos + 2];
      if (
        t0?.type === "id" &&
        t1?.type === "op" &&
        t1.value === ":" &&
        t2?.type === "id"
      ) {
        pos += 3;
        const refs = expandRange(t0.value, t2.value);
        if (!refs.length) throw new Error("#ERR!");
        const vals: number[] = [];
        for (const r of refs) {
          const res = evalInternal(r, grid, nextVisited);
          if (res.error) throw new Error(res.error);
          if (res.numeric !== null) vals.push(res.numeric);
        }
        return vals;
      }
      return [parseAddSub()];
    };

    const parsePrimary = (): number => {
      const t = peek();
      if (!t) throw new Error("#ERR!");
      if (t.type === "num") {
        consume();
        return t.value;
      }
      if (t.type === "op" && t.value === "(") {
        consume();
        const v = parseAddSub();
        const close = consume();
        if (close?.type !== "op" || close.value !== ")") throw new Error("#ERR!");
        return v;
      }
      if (t.type === "id") {
        consume();
        const next = peek();
        if (next?.type === "op" && next.value === "(") {
          consume();
          const args: number[] = [];
          while (peek() && !(peek()?.type === "op" && peek()?.value === ")")) {
            args.push(...parseRangeOrArg());
            if (peek()?.type === "op" && peek()?.value === ",") consume();
            else break;
          }
          const close = consume();
          if (close?.type !== "op" || close.value !== ")") throw new Error("#ERR!");
          if (t.value === "SUM") return args.reduce((a, b) => a + b, 0);
          if (t.value === "AVG" || t.value === "AVERAGE") {
            return args.length ? args.reduce((a, b) => a + b, 0) / args.length : 0;
          }
          if (t.value === "MIN") return args.length ? Math.min(...args) : 0;
          if (t.value === "MAX") return args.length ? Math.max(...args) : 0;
          if (t.value === "COUNT") return args.length;
          throw new Error("#ERR!");
        }
        if (CELL_REF_RE.test(t.value)) {
          const res = evalInternal(t.value, grid, nextVisited);
          if (res.error) throw new Error(res.error);
          return res.numeric ?? 0;
        }
        throw new Error("#ERR!");
      }
      throw new Error("#ERR!");
    };

    const parseUnary = (): number => {
      const t = peek();
      if (t?.type === "op" && t.value === "-") {
        consume();
        return -parseUnary();
      }
      if (t?.type === "op" && t.value === "+") {
        consume();
        return parseUnary();
      }
      return parsePrimary();
    };

    const parseMulDiv = (): number => {
      let left = parseUnary();
      while (peek()?.type === "op" && (peek()?.value === "*" || peek()?.value === "/")) {
        const op = consume().value;
        const right = parseUnary();
        if (op === "/") {
          if (right === 0) throw new Error("#DIV/0!");
          left /= right;
        } else {
          left *= right;
        }
      }
      return left;
    };

    const parseAddSub = (): number => {
      let left = parseMulDiv();
      while (peek()?.type === "op" && (peek()?.value === "+" || peek()?.value === "-")) {
        const op = consume().value;
        const right = parseMulDiv();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    };

    const result = parseAddSub();
    if (pos !== tokens.length || !Number.isFinite(result)) {
      return { display: "#ERR!", numeric: null, error: "#ERR!" };
    }
    const formatted = Number.isInteger(result)
      ? String(result)
      : Number(result.toFixed(2)).toString();
    return { display: formatted, numeric: result };
  } catch (err) {
    const code = err instanceof Error ? err.message : "#ERR!";
    return { display: code, numeric: null, error: code };
  }
}

export function evaluateCell(
  cellId: string,
  grid: Record<string, string>,
): CellEvaluation {
  return evalInternal(cellId, grid, new Set());
}

export function gridToCsv(
  cols: ReadonlyArray<string>,
  rowCount: number,
  grid: Record<string, string>,
): string {
  const lines: string[] = [];
  for (let r = 1; r <= rowCount; r += 1) {
    const row = cols.map((c) => {
      const val = evaluateCell(`${c}${r}`, grid).display;
      const escaped = val.replace(/"/g, '""');
      return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
    });
    lines.push(row.join(","));
  }
  return lines.join("\n");
}
