import { CHROMATIC_TOKEN_KEYS } from "./tokens";
import type { ChromaticTokenKey, ColorTokenKey } from "./tokens";

export interface WcagResult {
  ratio: number;
  label: "AAA" | "AA" | "UI 3:1" | "FAIL";
  passAA: boolean;
  passAAA: boolean;
  passUI: boolean;
}

export interface ContrastAuditRow {
  id: string;
  label: string;
  fgToken: ColorTokenKey;
  bgToken: ColorTokenKey;
  fg: string;
  bg: string;
  kind: "text" | "ui";
  wcag: WcagResult;
}

export interface ContrastReport {
  core: ContrastAuditRow[];
  chromatic: ContrastAuditRow[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    aaaCount: number;
  };
}

export function parseHex(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? `${clean[0] ?? "0"}${clean[0] ?? "0"}${clean[1] ?? "0"}${clean[1] ?? "0"}${clean[2] ?? "0"}${clean[2] ?? "0"}`
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return [0, 0, 0];
  }
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

function channelToLinear(value: number): number {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

export function wcagBadge(ratio: number, kind: "text" | "ui"): WcagResult {
  const passUI = ratio >= 3;
  const passAA = ratio >= 4.5;
  const passAAA = ratio >= 7;

  let label: WcagResult["label"] = "FAIL";
  if (kind === "ui") {
    if (passAAA) label = "AAA";
    else if (passAA) label = "AA";
    else if (passUI) label = "UI 3:1";
  } else {
    if (passAAA) label = "AAA";
    else if (passAA) label = "AA";
  }

  return { ratio, label, passAA, passAAA, passUI };
}

function makeRow(
  id: string,
  label: string,
  fgToken: ColorTokenKey,
  bgToken: ColorTokenKey,
  tokens: Record<ColorTokenKey, string>,
  kind: "text" | "ui",
): ContrastAuditRow {
  const fg = tokens[fgToken];
  const bg = tokens[bgToken];
  return {
    id,
    label,
    fgToken,
    bgToken,
    fg,
    bg,
    kind,
    wcag: wcagBadge(contrastRatio(fg, bg), kind),
  };
}

export function auditActiveTokens(tokens: Record<ColorTokenKey, string>): ContrastReport {
  const core: ContrastAuditRow[] = [
    makeRow("ink-base", "Primary ink on canvas", "--text-main", "--bg-base", tokens, "text"),
    makeRow("ink-surface", "Primary ink on surface", "--text-main", "--bg-surface", tokens, "text"),
    makeRow("bright-surface", "Bright ink on surface", "--text-bright", "--bg-surface", tokens, "text"),
    makeRow("muted-base", "Muted ink on canvas", "--text-muted", "--bg-base", tokens, "text"),
    makeRow("muted-surface", "Muted ink on surface", "--text-muted", "--bg-surface", tokens, "text"),
    makeRow("muted-inset", "Muted ink on inset", "--text-muted", "--bg-inset", tokens, "text"),
    makeRow("accent-on", "On-accent over primary", "--color-on-cake", "--color-cake-primary", tokens, "text"),
    makeRow("accent2-on", "On-accent over secondary", "--color-on-cake", "--color-cake-secondary", tokens, "text"),
    makeRow("accent-surface", "Primary accent on surface", "--color-cake-primary", "--bg-surface", tokens, "ui"),
    makeRow("accent2-surface", "Secondary accent on surface", "--color-cake-secondary", "--bg-surface", tokens, "ui"),
  ];

  const chromatic: ContrastAuditRow[] = CHROMATIC_TOKEN_KEYS.map((key: ChromaticTokenKey) =>
    makeRow(
      `chrom-${key}`,
      key.replace("--sig-", ""),
      key,
      "--bg-surface",
      tokens,
      "ui",
    ),
  );

  const all = [...core, ...chromatic];
  let passed = 0;
  let aaaCount = 0;
  for (const row of all) {
    const ok = row.kind === "text" ? row.wcag.passAA : row.wcag.passUI;
    if (ok) passed += 1;
    if (row.wcag.passAAA) aaaCount += 1;
  }

  return {
    core,
    chromatic,
    summary: {
      total: all.length,
      passed,
      failed: all.length - passed,
      aaaCount,
    },
  };
}
