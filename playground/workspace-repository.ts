/**
 * WorkspaceRepository — THE ASYNC PERSISTENCE ADAPTER (3.6.0).
 *
 * A clean seam between the playground's UI state and WHERE the workspace
 * actually lives. Today the backing store is localStorage (the same
 * sig.workspace.v3.* keys usePersistentState mirrors); the POINT of the
 * adapter is the CONTRACT: async writes with configurable latency,
 * skeleton-while-in-flight rendering, and error toasts — the FULL async
 * path rehearsed ahead of the real backend.
 *
 * >>> Swap this adapter for the FastAPI HTTP adapter when the backend
 * >>> ships (see docs/SCHEMA_V3.md). The interface below is the seam:
 * >>> getGraph / saveGraph etc. per aggregate + `latency`; an HTTP
 * >>> implementation replaces the localStorage body, every consumer
 * >>> stays untouched.
 *
 * LATENCY SIMULATION (the rehearsal): `createLocalStorageRepository({
 * latencyMs })` — 0ms is instant (production today), 600ms is the
 * studio HUD's "Simulate 600ms latency" toggle. During a save's
 * in-flight window the consumers render SkeletonCard/SkeletonTableRow
 * in the AFFECTED card (the inspector while the graph saves, the
 * Milestone Manager while the timeline saves); on completion the
 * content returns. THE ERROR PATH is validation, not a toggle:
 * saveGraph rejects when any node lacks a non-empty id/label (the wire
 * contract shared/schema.ts enforces the same shape) — clear a node's
 * Title in the inspector and watch the save reject into an error toast.
 *
 * WRITE DISCIPLINE: the repo write is the ASYNC leg only — the
 * reactive mirror (usePersistentState's debounced localStorage write)
 * stays the source of UI truth, so a reload never depends on a timer.
 * The adapter's own writes land on the SAME keys (idempotent with the
 * mirror), which is exactly what makes the FastAPI swap honest: when
 * the HTTP adapter arrives, the mirror's flush is replaced by the
 * server round-trip and nothing else moves.
 */
import type { GraphEdge, GraphNode, TimelineItem } from "@carcolacha/signature-style/react";
// 4.2.1 SECURITY: the read path validates through the shared exhaustive
// guards — mirroring the write path's validation (a tampered
// sig.workspace.v3.* key reads as null → the seed, never junk).
import {
  hasUnsafeKeys,
  isRecord,
  isSnapshotGraphNode,
  isSnapshotLegacyLink,
  isSnapshotLink,
  isSnapshotTimelineItem,
} from "../shared/schema.js";
import type { SigPrefs } from "./theme-utils.js";

/** The versioned storage keys — the sig.workspace.v3 contract. */
const KEYS = {
  graph: "sig.workspace.v3.graph",
  timeline: "sig.workspace.v3.timeline",
  prefs: "sig.workspace.v3.prefs",
  links: "sig.workspace.v3.links",
} as const;

/** The aggregate shapes the repository carries. */
export interface WorkspaceGraph extends Array<GraphNode> {}
export type WorkspaceTimeline = Array<TimelineItem>;

export interface WorkspaceRepository {
  /** The persisted graph — SYNC (localStorage reads are synchronous). */
  getGraph(): GraphNode[];
  /** The persisted milestones — SYNC. */
  getTimeline(): TimelineItem[];
  /** The persisted theme/radius prefs, or null when never picked — SYNC. */
  getPrefs(): SigPrefs | null;
  /** The persisted explicit links — SYNC (3.6.0 GraphEdge model). */
  getLinks(): GraphEdge[];
  /** Async graph save — the latency window + validation live here. */
  saveGraph(nodes: GraphNode[]): Promise<void>;
  /** Async timeline save. */
  saveTimeline(items: TimelineItem[]): Promise<void>;
  /** Async prefs save. */
  savePrefs(prefs: SigPrefs): Promise<void>;
  /** Async links save (GraphEdge[]). */
  saveLinks(links: GraphEdge[]): Promise<void>;
  /** The configured simulated latency in ms (0 = instant). */
  readonly latency: number;
}

/** One node must carry a non-empty id + label (the wire contract). */
function isValidGraph(nodes: GraphNode[]): boolean {
  return (
    Array.isArray(nodes) &&
    nodes.every(
      (node) =>
        typeof node.id === "string" &&
        node.id !== "" &&
        typeof node.label === "string" &&
        node.label !== "",
    )
  );
}

/* -- 4.2.1 READ-PATH GUARDS (shared exhaustive validators, mirrored on
   the repository's reads — the write path validates the same shapes). */
function isGraphArrayRead(value: unknown): boolean {
  return !hasUnsafeKeys(value) && Array.isArray(value) && value.every(isSnapshotGraphNode);
}

function isTimelineArrayRead(value: unknown): boolean {
  return !hasUnsafeKeys(value) && Array.isArray(value) && value.every(isSnapshotTimelineItem);
}

function isLinksArrayRead(value: unknown): boolean {
  return (
    !hasUnsafeKeys(value) &&
    Array.isArray(value) &&
    value.every((item) => isSnapshotLink(item) || isSnapshotLegacyLink(item))
  );
}

const PREF_THEMES: ReadonlySet<string> = new Set(["mocha", "oled", "daylight"]);
const PREF_RADII: ReadonlySet<string> = new Set(["standard", "sharp"]);
const PREF_LAYOUTS: ReadonlySet<string> = new Set(["free", "tree", "radial"]);

/** Prefs: a plain record with no pollution keys and exact enum axes. */
function isPrefsRecord(value: unknown): boolean {
  if (hasUnsafeKeys(value) || !isRecord(value)) return false;
  if (typeof value.theme !== "string" || !PREF_THEMES.has(value.theme)) return false;
  if (typeof value.radius !== "string" || !PREF_RADII.has(value.radius)) return false;
  return (
    value.graphLayout === undefined ||
    (typeof value.graphLayout === "string" && PREF_LAYOUTS.has(value.graphLayout))
  );
}

export interface RepositoryOptions {
  /** The simulated write latency in ms. Default 0 (instant). */
  latencyMs?: number;
}

/**
 * The localStorage-backed WorkspaceRepository — the 3.6.0 rehearsal
 * adapter. Swap for the FastAPI HTTP adapter when the backend ships.
 */
export function createLocalStorageRepository(
  options: RepositoryOptions = {},
): WorkspaceRepository {
  const latency = options.latencyMs ?? 0;

  /**
   * The validated read leg (4.2.1): parse + guard through the shared
   * exhaustive validators — a tampered-but-valid-JSON key reads as
   * null (the seed path), mirroring the write path's rejection.
   */
  function readJson<T>(key: string, validate?: (value: unknown) => boolean): T | null {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return null;
      const parsed: unknown = JSON.parse(raw);
      if (validate !== undefined && !validate(parsed)) return null;
      return parsed as T;
    } catch {
      return null;
    }
  }

  /** The async write leg: latency window → validate → persist. */
  function writeJson(key: string, value: unknown, validate?: () => boolean): Promise<void> {
    return new Promise((resolve, reject) => {
      const commit = (): void => {
        if (validate !== undefined && !validate()) {
          reject(new Error(`Invalid ${key} payload — the save was rejected`));
          return;
        }
        try {
          window.localStorage.setItem(key, JSON.stringify(value));
          resolve();
        } catch (error) {
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      };
      if (latency <= 0) {
        commit();
        return;
      }
      window.setTimeout(commit, latency);
    });
  }

  return {
    latency,
    getGraph(): GraphNode[] {
      return readJson<GraphNode[]>(KEYS.graph, isGraphArrayRead) ?? [];
    },
    getTimeline(): TimelineItem[] {
      return readJson<TimelineItem[]>(KEYS.timeline, isTimelineArrayRead) ?? [];
    },
    getPrefs(): SigPrefs | null {
      return readJson<SigPrefs>(KEYS.prefs, isPrefsRecord);
    },
    getLinks(): GraphEdge[] {
      // Legacy { from, to } entries read through (the normalized view
      // migrates them); current GraphEdge records pass verbatim.
      return readJson<GraphEdge[]>(KEYS.links, isLinksArrayRead) ?? [];
    },
    saveGraph(nodes: GraphNode[]): Promise<void> {
      return writeJson(KEYS.graph, nodes, () => isValidGraph(nodes));
    },
    saveTimeline(items: TimelineItem[]): Promise<void> {
      return writeJson(KEYS.timeline, items, () => Array.isArray(items));
    },
    savePrefs(prefs: SigPrefs): Promise<void> {
      return writeJson(KEYS.prefs, prefs, () => isPrefsRecord(prefs));
    },
    saveLinks(links: GraphEdge[]): Promise<void> {
      return writeJson("sig.workspace.v3.links", links, () => Array.isArray(links));
    },
  };
}
