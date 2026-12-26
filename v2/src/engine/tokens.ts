export type FlavorId = "mocha" | "oled" | "daylight" | "editorial";
export type RadiusId = "standard" | "sharp" | "soft";
export type DensityId = "compact" | "comfortable" | "spacious";
export type FontPairingId = "sans" | "editorial" | "mono";
export type MotionMode = "live" | "reduced";
export type MotionScale = 1 | 0.5 | 0.25 | 0.1;

export type CoreTokenKey =
  | "--bg-base"
  | "--bg-surface"
  | "--bg-inset"
  | "--text-main"
  | "--text-bright"
  | "--text-muted"
  | "--color-cake-primary"
  | "--color-cake-secondary"
  | "--color-on-cake";

export type ChromaticTokenKey =
  | "--sig-cobalt"
  | "--sig-orchid"
  | "--sig-cyan"
  | "--sig-magenta"
  | "--sig-mint"
  | "--sig-spring"
  | "--sig-citron"
  | "--sig-violet-glow"
  | "--sig-pink-glow"
  | "--sig-rose-glow"
  | "--sig-lime-glow"
  | "--sig-mint-glow"
  | "--sig-crimson"
  | "--sig-azure"
  | "--sig-tangerine"
  | "--sig-neon-green";

export type ColorTokenKey = CoreTokenKey | ChromaticTokenKey;

export interface FlavorDefinition {
  id: FlavorId;
  name: string;
  tagline: string;
  scheme: "dark" | "light";
  core: Record<CoreTokenKey, string>;
  chromatic: Record<ChromaticTokenKey, string>;
}

export const CORE_TOKEN_META: ReadonlyArray<{
  key: CoreTokenKey;
  label: string;
  tailwind: string;
  role: string;
}> = [
  { key: "--bg-base", label: "Canvas", tailwind: "bg-canvas", role: "Page backdrop" },
  { key: "--bg-surface", label: "Surface", tailwind: "bg-surface", role: "Cards & panels" },
  { key: "--bg-inset", label: "Inset", tailwind: "bg-inset", role: "Inputs & wells" },
  { key: "--color-cake-primary", label: "Primary accent", tailwind: "bg-accent", role: "Actions & focus ring" },
  { key: "--color-cake-secondary", label: "Secondary accent", tailwind: "bg-accent-alt", role: "Supporting highlights" },
  { key: "--color-on-cake", label: "On accent", tailwind: "text-on-accent", role: "Ink over accent fill" },
  { key: "--text-main", label: "Primary ink", tailwind: "text-ink", role: "Body text" },
  { key: "--text-bright", label: "Bright ink", tailwind: "text-ink-bright", role: "Headings & values" },
  { key: "--text-muted", label: "Muted ink", tailwind: "text-ink-muted", role: "Labels & captions" },
];

export const CHROMATIC_TOKEN_KEYS: ReadonlyArray<ChromaticTokenKey> = [
  "--sig-cobalt",
  "--sig-orchid",
  "--sig-cyan",
  "--sig-magenta",
  "--sig-mint",
  "--sig-spring",
  "--sig-citron",
  "--sig-violet-glow",
  "--sig-pink-glow",
  "--sig-rose-glow",
  "--sig-lime-glow",
  "--sig-mint-glow",
  "--sig-crimson",
  "--sig-azure",
  "--sig-tangerine",
  "--sig-neon-green",
];

const MOCHA_CHROMATIC: Record<ChromaticTokenKey, string> = {
  "--sig-cobalt": "#89B4FA",
  "--sig-orchid": "#F5C2E7",
  "--sig-cyan": "#64DFDF",
  "--sig-magenta": "#CF64DF",
  "--sig-mint": "#64DF99",
  "--sig-spring": "#6EDF64",
  "--sig-citron": "#DBDF64",
  "--sig-violet-glow": "#C29EFF",
  "--sig-pink-glow": "#F29EFF",
  "--sig-rose-glow": "#FF9EDB",
  "--sig-lime-glow": "#DBFF9E",
  "--sig-mint-glow": "#9EFFC2",
  "--sig-crimson": "#F25555",
  "--sig-azure": "#3B9EFF",
  "--sig-tangerine": "#F27244",
  "--sig-neon-green": "#56F222",
};

const DAYLIGHT_CHROMATIC: Record<ChromaticTokenKey, string> = {
  "--sig-cobalt": "#2563EB",
  "--sig-orchid": "#BE185D",
  "--sig-cyan": "#0E7490",
  "--sig-magenta": "#A21CAF",
  "--sig-mint": "#047857",
  "--sig-spring": "#15803D",
  "--sig-citron": "#4D7C0F",
  "--sig-violet-glow": "#6D28D9",
  "--sig-pink-glow": "#A21CAF",
  "--sig-rose-glow": "#BE185D",
  "--sig-lime-glow": "#3F6212",
  "--sig-mint-glow": "#065F46",
  "--sig-crimson": "#DC2626",
  "--sig-azure": "#1D4ED8",
  "--sig-tangerine": "#C2410C",
  "--sig-neon-green": "#166534",
};

const EDITORIAL_CHROMATIC: Record<ChromaticTokenKey, string> = {
  "--sig-cobalt": "#8BB4FA",
  "--sig-orchid": "#EBB5D9",
  "--sig-cyan": "#6CD3C9",
  "--sig-magenta": "#CA8CE0",
  "--sig-mint": "#6FD69E",
  "--sig-spring": "#82DB79",
  "--sig-citron": "#D9DB78",
  "--sig-violet-glow": "#B99CF5",
  "--sig-pink-glow": "#EAA2EE",
  "--sig-rose-glow": "#F29DC4",
  "--sig-lime-glow": "#C9EC96",
  "--sig-mint-glow": "#94ECC0",
  "--sig-crimson": "#EF6060",
  "--sig-azure": "#5CA4F5",
  "--sig-tangerine": "#EE8454",
  "--sig-neon-green": "#7BE65A",
};

export const FLAVORS: Record<FlavorId, FlavorDefinition> = {
  mocha: {
    id: "mocha",
    name: "Mocha",
    tagline: "Catppuccin Flamingo & Teal dark default",
    scheme: "dark",
    core: {
      "--bg-base": "#1E1E2E",
      "--bg-surface": "#313244",
      "--bg-inset": "#282A36",
      "--text-main": "#CDD6F4",
      "--text-bright": "#F8F8F2",
      "--text-muted": "#A6ADC8",
      "--color-cake-primary": "#F2CDCD",
      "--color-cake-secondary": "#94E2D5",
      "--color-on-cake": "#1E1E2E",
    },
    chromatic: MOCHA_CHROMATIC,
  },
  oled: {
    id: "oled",
    name: "OLED",
    tagline: "True black canvas for crisp contrast",
    scheme: "dark",
    core: {
      "--bg-base": "#000000",
      "--bg-surface": "#0B0C10",
      "--bg-inset": "#12141C",
      "--text-main": "#CDD6F4",
      "--text-bright": "#F8F8F2",
      "--text-muted": "#8E95B0",
      "--color-cake-primary": "#F2CDCD",
      "--color-cake-secondary": "#94E2D5",
      "--color-on-cake": "#0B0C10",
    },
    chromatic: MOCHA_CHROMATIC,
  },
  daylight: {
    id: "daylight",
    name: "Daylight",
    tagline: "High-contrast crisp light workspace",
    scheme: "light",
    core: {
      "--bg-base": "#F8FAFC",
      "--bg-surface": "#FFFFFF",
      "--bg-inset": "#F1F5F9",
      "--text-main": "#0F172A",
      "--text-bright": "#020617",
      "--text-muted": "#475569",
      "--color-cake-primary": "#B93848",
      "--color-cake-secondary": "#0F766E",
      "--color-on-cake": "#FFFFFF",
    },
    chromatic: DAYLIGHT_CHROMATIC,
  },
  editorial: {
    id: "editorial",
    name: "Editorial Ink",
    tagline: "Deep slate, rose-copper & verdigris",
    scheme: "dark",
    core: {
      "--bg-base": "#131418",
      "--bg-surface": "#1C1E26",
      "--bg-inset": "#171920",
      "--text-main": "#ECEEF4",
      "--text-bright": "#FFFFFF",
      "--text-muted": "#949BB0",
      "--color-cake-primary": "#E89292",
      "--color-cake-secondary": "#6FD6C5",
      "--color-on-cake": "#131418",
    },
    chromatic: EDITORIAL_CHROMATIC,
  },
};

export const FLAVOR_LIST: ReadonlyArray<FlavorDefinition> = [
  FLAVORS.mocha,
  FLAVORS.oled,
  FLAVORS.daylight,
  FLAVORS.editorial,
];

export const RADIUS_PRESETS: ReadonlyArray<{
  id: RadiusId;
  label: string;
  ui: string;
  card: string;
}> = [
  { id: "standard", label: "Standard (8px)", ui: "8px", card: "12px" },
  { id: "sharp", label: "Sharp (0px)", ui: "0px", card: "0px" },
  { id: "soft", label: "Soft (12px)", ui: "12px", card: "18px" },
];

export const DENSITY_PRESETS: ReadonlyArray<{
  id: DensityId;
  label: string;
  cardPad: string;
  controlPad: string;
  gap: string;
}> = [
  { id: "compact", label: "Compact", cardPad: "0.875rem", controlPad: "0.375rem 0.75rem", gap: "0.75rem" },
  { id: "comfortable", label: "Comfortable", cardPad: "1.25rem", controlPad: "0.625rem 1rem", gap: "1.25rem" },
  { id: "spacious", label: "Spacious", cardPad: "1.75rem", controlPad: "0.75rem 1.25rem", gap: "1.75rem" },
];

export const FONT_PAIRINGS: ReadonlyArray<{
  id: FontPairingId;
  label: string;
  heading: string;
  body: string;
}> = [
  {
    id: "sans",
    label: "Plus Jakarta",
    heading: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
    body: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  },
  {
    id: "editorial",
    label: "Newsreader Serif",
    heading: '"Newsreader", Georgia, Cambria, serif',
    body: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  },
  {
    id: "mono",
    label: "JetBrains Mono",
    heading: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
    body: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  },
];

export const MOTION_SCALES: ReadonlyArray<{ value: MotionScale; label: string }> = [
  { value: 1, label: "1x Normal" },
  { value: 0.5, label: "0.5x" },
  { value: 0.25, label: "0.25x Slow-Mo" },
  { value: 0.1, label: "0.1x Study" },
];

export interface SignatureV2State {
  flavor: FlavorId;
  radius: RadiusId;
  density: DensityId;
  font: FontPairingId;
  motionMode: MotionMode;
  motionScale: MotionScale;
  overrides: Partial<Record<ColorTokenKey, string>>;
}

export const DEFAULT_STATE: SignatureV2State = {
  flavor: "mocha",
  radius: "standard",
  density: "comfortable",
  font: "sans",
  motionMode: "live",
  motionScale: 1,
  overrides: {},
};

const STORAGE_KEY = "sig-v2-state";
const MAX_STORAGE_BYTES = 65536;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function hasUnsafeKeys(value: unknown, depth = 0): boolean {
  if (depth > 20 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeKeys(item, depth + 1));
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.getOwnPropertyNames(obj)) {
    if (UNSAFE_KEYS.has(key)) return true;
    if (hasUnsafeKeys(obj[key], depth + 1)) return true;
  }
  return false;
}

export function getPreferredMotionMode(): MotionMode {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "reduced" : "live";
  }
  return "live";
}

export function isValidHex(value: unknown): value is string {
  return typeof value === "string" && HEX_RE.test(value);
}

export function resolveTokens(state: SignatureV2State): Record<ColorTokenKey, string> {
  const base = Object.hasOwn(FLAVORS, state.flavor) ? FLAVORS[state.flavor] : FLAVORS.mocha;
  const merged: Record<ColorTokenKey, string> = {
    ...base.core,
    ...base.chromatic,
  };
  for (const [k, v] of Object.entries(state.overrides)) {
    if (isValidHex(v) && Object.hasOwn(merged, k)) {
      merged[k as ColorTokenKey] = v.toUpperCase();
    }
  }
  return merged;
}

export function loadPersistedState(): SignatureV2State {
  const fallbackState: SignatureV2State = {
    ...DEFAULT_STATE,
    motionMode: getPreferredMotionMode(),
  };
  if (typeof window === "undefined") return fallbackState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > MAX_STORAGE_BYTES) return fallbackState;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || hasUnsafeKeys(parsed)) {
      return fallbackState;
    }
    const obj = parsed as Record<string, unknown>;

    const flavor: FlavorId =
      typeof obj.flavor === "string" && Object.hasOwn(FLAVORS, obj.flavor)
        ? (obj.flavor as FlavorId)
        : fallbackState.flavor;

    const radius: RadiusId =
      obj.radius === "standard" || obj.radius === "sharp" || obj.radius === "soft"
        ? obj.radius
        : fallbackState.radius;

    const density: DensityId =
      obj.density === "compact" ||
      obj.density === "comfortable" ||
      obj.density === "spacious"
        ? obj.density
        : fallbackState.density;

    const font: FontPairingId =
      obj.font === "sans" || obj.font === "editorial" || obj.font === "mono"
        ? obj.font
        : fallbackState.font;

    const motionMode: MotionMode =
      obj.motionMode === "live" || obj.motionMode === "reduced"
        ? obj.motionMode
        : fallbackState.motionMode;

    const motionScale: MotionScale =
      obj.motionScale === 1 ||
      obj.motionScale === 0.5 ||
      obj.motionScale === 0.25 ||
      obj.motionScale === 0.1
        ? obj.motionScale
        : fallbackState.motionScale;

    const overrides: Partial<Record<ColorTokenKey, string>> = {};
    if (obj.overrides && typeof obj.overrides === "object" && !Array.isArray(obj.overrides)) {
      const validKeys = new Set<string>([
        ...CORE_TOKEN_META.map((m) => m.key),
        ...CHROMATIC_TOKEN_KEYS,
      ]);
      const rawOverrides = obj.overrides as Record<string, unknown>;
      for (const [k, v] of Object.entries(rawOverrides)) {
        if (Object.hasOwn(rawOverrides, k) && validKeys.has(k) && isValidHex(v)) {
          overrides[k as ColorTokenKey] = v.toUpperCase();
        }
      }
    }

    return { flavor, radius, density, font, motionMode, motionScale, overrides };
  } catch {
    return fallbackState;
  }
}

export function persistState(state: SignatureV2State): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
