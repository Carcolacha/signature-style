/**
 * useSigTheme — THE LIVE THEME HOOK (3.2.0; 3.6.0 the merged prefs).
 *
 * ONE owner of the surface-theme + geometry state for the whole playground:
 * the Shell calls this hook, the customizer panel and the command palette
 * receive its state/callbacks — there is never a second instance fighting
 * over documentElement.
 *
 * Persistence (3.6.0): ONE merged object under the versioned key
 *   sig.workspace.v3.prefs   ({ theme, radius })
 * replacing the two v3.2.0 per-axis keys (sig.workspace.v3.theme /
 * .radius). THE ONE-TIME MIGRATION: when the prefs key has never been
 * written but a legacy axis key has, the stored legacy values are
 * adopted as the initial prefs (the user's pick survives the upgrade);
 * from then on ONLY the merged key is written. The absent-default
 * contract stands: until the user PICKS (now or in a pre-3.6.0
 * session), BOTH attributes stay ABSENT on <html> — absent means mocha
 * + the :root 6px/12px defaults, so the untouched playground renders
 * byte-identically to v3.1.0. A stored pick re-applies on load.
 *
 * DOM writes: one effect mirrors state → documentElement.dataset
 * (sig-theme / sig-radius). The DOM operations (download blob, clipboard
 * — including the 3.6.0 Copy Theme Snippet) live here so the panel and
 * the palette commands share ONE dance.
 */
import { useCallback, useEffect, useMemo, useRef } from "react";
import { usePersistentState } from "./persistence.js";
import {
  buildTokensCss,
  contrastBadges,
  PREFS_STORAGE_KEY,
  RADIUS_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from "./theme-utils.js";
import type { SigPrefs, SigGraphLayout, SigRadiusName, SigThemeName } from "./theme-utils.js";
import type { WorkspaceRepository } from "./workspace-repository.js";
// 4.2.1 SECURITY: the shared pollution walk guards the prefs hydration.
import { hasUnsafeKeys, isRecord } from "../shared/schema.js";

/** The prefs axes' enum sets (theme-utils' unions, runtime form). */
const THEME_NAMES: ReadonlySet<string> = new Set(["mocha", "oled", "daylight"]);
const RADIUS_NAMES: ReadonlySet<string> = new Set(["standard", "sharp"]);
const LAYOUT_NAMES: ReadonlySet<string> = new Set(["free", "tree", "radial"]);

/**
 * 4.2.1 — the prefs hydration guard: a tampered sig.workspace.v3.prefs
 * key falls back to the seed unless every axis carries a REAL enum
 * value (the legacy per-axis keys keep their fallbacks below).
 */
function isPrefsShape(value: unknown): boolean {
  if (hasUnsafeKeys(value) || !isRecord(value)) return false;
  if (!THEME_NAMES.has(String(value.theme)) || !RADIUS_NAMES.has(String(value.radius))) return false;
  return value.graphLayout === undefined || LAYOUT_NAMES.has(String(value.graphLayout));
}

/** True when the key has a stored value (quota/private mode → absent). */
function readStored<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (hasUnsafeKeys(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

/** The one-time legacy adoption: per-axis picks → the merged prefs seed. */
function legacyPrefsSeed(fallback: SigPrefs): { seed: SigPrefs; picked: boolean } {
  // 4.2.1: the stored axes hydrate only through the enum guards — a
  // tampered axis value falls back to the default, never applies.
  const stored = readStored<Record<string, unknown>>(PREFS_STORAGE_KEY);
  if (stored !== null && isRecord(stored) && !hasUnsafeKeys(stored)) {
    const theme = THEME_NAMES.has(String(stored.theme)) ? (stored.theme as SigThemeName) : fallback.theme;
    const radius = RADIUS_NAMES.has(String(stored.radius)) ? (stored.radius as SigRadiusName) : fallback.radius;
    const graphLayout = LAYOUT_NAMES.has(String(stored.graphLayout))
      ? (stored.graphLayout as SigGraphLayout)
      : fallback.graphLayout;
    return {
      seed: { theme, radius, ...(graphLayout !== undefined ? { graphLayout } : {}) },
      picked: true,
    };
  }
  const rawLegacyTheme = readStored<unknown>(THEME_STORAGE_KEY);
  const rawLegacyRadius = readStored<unknown>(RADIUS_STORAGE_KEY);
  const legacyTheme =
    typeof rawLegacyTheme === "string" && THEME_NAMES.has(rawLegacyTheme)
      ? (rawLegacyTheme as SigThemeName)
      : null;
  const legacyRadius =
    typeof rawLegacyRadius === "string" && RADIUS_NAMES.has(rawLegacyRadius)
      ? (rawLegacyRadius as SigRadiusName)
      : null;
  if (legacyTheme === null && legacyRadius === null) {
    return { seed: fallback, picked: false };
  }
  return {
    seed: {
      theme: legacyTheme ?? fallback.theme,
      radius: legacyRadius ?? fallback.radius,
      graphLayout: fallback.graphLayout,
    },
    picked: true,
  };
}

export interface UseSigTheme {
  readonly theme: SigThemeName;
  readonly radius: SigRadiusName;
  /** 3.9.0 — the Graph Studio's active layout mode (prefs-persisted). */
  readonly graphLayout: SigGraphLayout;
  setTheme(theme: SigThemeName): void;
  setRadius(radius: SigRadiusName): void;
  /** 3.9.0 — the layout-mode commit (the prefs object's optional field). */
  setGraphLayout(layout: SigGraphLayout): void;
  /** The 16 chromatic contrast badges for the ACTIVE theme. */
  readonly badges: ReturnType<typeof contrastBadges>;
  /** The Blob download of the ACTIVE theme's resolved :root block. */
  downloadTokensCss(): void;
  /** The clipboard write of the ACTIVE theme's resolved :root block. */
  copyTokensCss(): Promise<boolean>;
  /**
   * 3.6.0 — the clipboard write of the CURRENT theme + radius as the
   * `<html data-sig-theme data-sig-radius>` snippet a consumer pastes
   * onto their own document root.
   */
  copyThemeSnippet(): Promise<boolean>;
}

export function useSigTheme(repo?: WorkspaceRepository): UseSigTheme {
  // THE MERGED PREFS (3.6.0) — one object, one key, one writer. With a
  // WorkspaceRepository injected, every pick ALSO rides repo.savePrefs
  // (the async leg of the FastAPI rehearsal — errors toast).
  const [prefs, setPrefs] = usePersistentState<SigPrefs>(
    PREFS_STORAGE_KEY,
    { theme: "mocha", radius: "standard" },
    isPrefsShape,
  );
  // The pick flag: a persisted prefs object (or an adopted legacy axis
  // pick) re-applies on load; otherwise the attributes stay ABSENT.
  const initial = useRef(legacyPrefsSeed({ theme: "mocha", radius: "standard" }));
  const theme = prefs.theme;
  const radius = prefs.radius;
  // 3.9.0 — the layout mode rides the SAME prefs object (absent = "free").
  const graphLayout: SigGraphLayout = prefs.graphLayout ?? "free";
  const applied = useRef<boolean>(initial.current.picked);
  // ADOPT the legacy seed into the merged key on first mount (one
  // write; afterwards only the merged key exists).
  useEffect(() => {
    if (initial.current.picked) setPrefs(initial.current.seed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // THE MIRROR — state → documentElement (one writer for the whole app).
  useEffect(() => {
    if (applied.current) document.documentElement.dataset.sigTheme = theme;
  }, [theme]);
  useEffect(() => {
    if (applied.current) document.documentElement.dataset.sigRadius = radius;
  }, [radius]);

  const setTheme = useCallback(
    (next: SigThemeName): void => {
      applied.current = true;
      // IMMEDIATE mirror (not effect-only): picking a value that equals the
      // current state (mocha default → "mocha") bails out of the state
      // update, so the effect would never re-fire — the pick must still
      // land in the DOM.
      document.documentElement.dataset.sigTheme = next;
      const nextPrefs: SigPrefs = { ...prefs, theme: next };
      setPrefs(nextPrefs);
      // The async leg (the FastAPI rehearsal) — the mirror write already
      // landed, so a rejection only costs the rehearsal toast.
      repo?.savePrefs(nextPrefs).catch(() => {});
    },
    [setPrefs, repo, prefs],
  );
  const setRadius = useCallback(
    (next: SigRadiusName): void => {
      applied.current = true;
      document.documentElement.dataset.sigRadius = next;
      const nextPrefs: SigPrefs = { ...prefs, radius: next };
      setPrefs(nextPrefs);
      repo?.savePrefs(nextPrefs).catch(() => {});
    },
    [setPrefs, repo, prefs],
  );
  // 3.9.0 — the layout-mode commit: the merged prefs object keeps ONE
  // writer; the optional field joins the payload (older readers ignore it).
  const setGraphLayout = useCallback(
    (layout: SigGraphLayout): void => {
      const nextPrefs: SigPrefs = { ...prefs, graphLayout: layout };
      setPrefs(nextPrefs);
      repo?.savePrefs(nextPrefs).catch(() => {});
    },
    [setPrefs, repo, prefs],
  );

  const badges = useMemo(() => contrastBadges(theme), [theme]);

  const downloadTokensCss = useCallback((): void => {
    // The documented export dance: object URL → anchor click → revoke.
    const blob = new Blob([buildTokensCss(theme)], { type: "text/css" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "tokens.css";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }, [theme]);

  const copyTokensCss = useCallback((): Promise<boolean> => {
    const css = buildTokensCss(theme);
    if (navigator.clipboard === undefined) {
      return Promise.resolve(false);
    }
    return navigator.clipboard
      .writeText(css)
      .then(() => true)
      .catch(() => false);
  }, [theme]);

  const copyThemeSnippet = useCallback((): Promise<boolean> => {
    // THE 3.6.0 SNIPPET: the canonical attribute pair a consumer pastes
    // onto their <html> — the current surface theme + geometry preset.
    const snippet = `<html data-sig-theme="${theme}" data-sig-radius="${radius}">`;
    if (navigator.clipboard === undefined) {
      return Promise.resolve(false);
    }
    return navigator.clipboard
      .writeText(snippet)
      .then(() => true)
      .catch(() => false);
  }, [theme, radius]);

  return {
    theme,
    radius,
    graphLayout,
    setTheme,
    setRadius,
    setGraphLayout,
    badges,
    downloadTokensCss,
    copyTokensCss,
    copyThemeSnippet,
  };
}
