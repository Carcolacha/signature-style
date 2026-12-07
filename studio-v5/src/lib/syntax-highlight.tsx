import { Fragment, type ReactNode } from "react";
import { Button } from "@carcolacha/signature-style/react";

export type CodeLanguage =
  | "typescript"
  | "python"
  | "rust"
  | "cpp"
  | "sql"
  | "bash"
  | "latex"
  | "json";

const KEYWORDS: Record<CodeLanguage, Set<string>> = {
  typescript: new Set([
    "import", "from", "export", "const", "let", "function", "return", "async",
    "await", "type", "interface", "if", "else", "for", "of", "in", "new", "true", "false",
  ]),
  python: new Set([
    "import", "from", "def", "class", "return", "async", "await", "if", "elif",
    "else", "for", "in", "with", "as", "try", "except", "raise", "True", "False", "None",
  ]),
  rust: new Set([
    "use", "fn", "pub", "struct", "enum", "impl", "let", "mut", "match", "if",
    "else", "for", "in", "return", "async", "await", "Result", "Ok", "Err", "Some", "None",
  ]),
  cpp: new Set([
    "include", "template", "typename", "constexpr", "const", "auto", "class",
    "struct", "return", "if", "else", "for", "using", "namespace", "std", "true", "false",
  ]),
  sql: new Set([
    "SELECT", "FROM", "WHERE", "JOIN", "ON", "GROUP", "BY", "ORDER", "LIMIT",
    "WITH", "AS", "INSERT", "INTO", "VALUES", "CREATE", "TABLE", "AND", "OR", "NOT", "NULL",
  ]),
  bash: new Set([
    "if", "then", "else", "fi", "for", "in", "do", "done", "export", "local", "echo", "set",
  ]),
  latex: new Set(["begin", "end", "frac", "sqrt", "sum", "int", "text", "mathbb", "section"]),
  json: new Set(["true", "false", "null"]),
};

const TYPES = new Set([
  "string", "number", "boolean", "void", "Promise", "Record", "Vec", "Option",
  "int", "float", "str", "bool", "Path", "size_t", "uint32_t", "INT", "TEXT", "REAL",
]);

function tokenizeLine(line: string, lang: CodeLanguage): ReactNode[] {
  const kw = KEYWORDS[lang];
  const nodes: ReactNode[] = [];
  let i = 0;
  let segKey = 0;

  const push = (cls: string | null, text: string) => {
    segKey += 1;
    if (cls) {
      nodes.push(
        <span key={segKey} className={cls}>
          {text}
        </span>,
      );
    } else {
      nodes.push(<Fragment key={segKey}>{text}</Fragment>);
    }
  };

  while (i < line.length) {
    // Line comments
    if (
      ((lang === "typescript" || lang === "rust" || lang === "cpp") && line.startsWith("//", i)) ||
      ((lang === "python" || lang === "bash") && line[i] === "#") ||
      (lang === "sql" && line.startsWith("--", i)) ||
      (lang === "latex" && line[i] === "%")
    ) {
      push("v5-tok-cmt", line.slice(i));
      break;
    }

    // Strings
    if (line[i] === '"' || line[i] === "'" || line[i] === "`") {
      const quote = line[i];
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === "\\") {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      push("v5-tok-str", line.slice(i, j));
      i = j;
      continue;
    }

    // LaTeX commands
    if (lang === "latex" && line[i] === "\\") {
      const m = line.slice(i).match(/^\\[A-Za-z]+/);
      if (m) {
        push("v5-tok-cmd", m[0]);
        i += m[0].length;
        continue;
      }
    }

    // Numbers
    if (/[0-9]/.test(line[i]) && (i === 0 || !/[A-Za-z_]/.test(line[i - 1]))) {
      const m = line.slice(i).match(/^(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?)/);
      if (m) {
        push("v5-tok-num", m[0]);
        i += m[0].length;
        continue;
      }
    }

    // Identifiers & keywords
    if (/[A-Za-z_]/.test(line[i])) {
      const m = line.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      if (m) {
        const word = m[0];
        const nextChar = line[i + word.length];
        if (kw.has(word) || (lang === "sql" && kw.has(word.toUpperCase()))) {
          push("v5-tok-kw", word);
        } else if (TYPES.has(word) || /^[A-Z][A-Za-z0-9_]*$/.test(word)) {
          push("v5-tok-type", word);
        } else if (nextChar === "(") {
          push("v5-tok-fn", word);
        } else {
          push(null, word);
        }
        i += word.length;
        continue;
      }
    }

    // Operators & punctuation
    if (/[=+\-*/<>!&|?:;,.{}()[\]]/.test(line[i])) {
      push("v5-tok-op", line[i]);
      i += 1;
      continue;
    }

    // Whitespace run
    const ws = line.slice(i).match(/^\s+/);
    if (ws) {
      push(null, ws[0]);
      i += ws[0].length;
      continue;
    }

    push(null, line[i]);
    i += 1;
  }

  return nodes;
}

export interface CodeBlockProps {
  code: string;
  language: CodeLanguage;
  filename?: string;
  diffLines?: Record<number, "add" | "del">;
  highlightLines?: number[];
  onCopy?: () => void;
}

export function CodeBlock({
  code,
  language,
  filename,
  diffLines,
  highlightLines,
  onCopy,
}: CodeBlockProps) {
  const lines = code.replace(/\r\n/g, "\n").split("\n");
  const highlighted = new Set(highlightLines ?? []);

  return (
    <div className="v5-codeblock">
      <div className="v5-codeblock__head">
        <div className="v5-codeblock__meta">
          <span className="v5-codeblock__lang">{language.toUpperCase()}</span>
          {filename && <span className="v5-codeblock__file">{filename}</span>}
        </div>
        {onCopy && (
          <Button variant="secondary" size="sm" onClick={onCopy}>
            Copy
          </Button>
        )}
      </div>
      <pre className="v5-codeblock__pre">
        <code>
          {lines.map((line, idx) => {
            const lineNum = idx + 1;
            const diff = diffLines?.[lineNum];
            const isHi = highlighted.has(lineNum);
            return (
              <div
                key={lineNum}
                className={`v5-codeblock__line${diff ? ` v5-codeblock__line--${diff}` : ""}${isHi ? " v5-codeblock__line--hi" : ""}`}
              >
                <span className="v5-codeblock__ln" aria-hidden="true">
                  {diff === "add" ? "+" : diff === "del" ? "-" : lineNum}
                </span>
                <span className="v5-codeblock__src">
                  {line.length > 0 ? tokenizeLine(line, language) : " "}
                </span>
              </div>
            );
          })}
        </code>
      </pre>
    </div>
  );
}
