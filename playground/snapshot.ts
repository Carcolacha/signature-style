/**
 * snapshot — the workspace snapshot helpers (2.9.0 "Power-User
 * Utilities").
 *
 * The v2.7.0 snapshot story, extracted so BOTH export paths share ONE
 * payload builder:
 *
 *   1. the Milestone Manager toolbar's "Export JSON" button (App.tsx —
 *      the DOM anchor dance lives THERE, in App.tsx, since the (ps1)
 *      contract pins it in the composition layer), and
 *   2. the command palette's "Export Workspace JSON" (this module
 *      reads the PERSISTED MIRROR — usePersistentState writes through
 *      to localStorage on every change, so the mirror is current —
 *      and hands the payload back to the same App-side download).
 *
 * The payload shape is the v2.7.0 contract, unchanged: `{ version:
 * "sig.workspace.v3", graph, timeline }` — the storage-key contract's shape
 * prefix and the download filename ride with it.
 */
import type { GraphNode, TimelineItem } from "@carcolacha/signature-style/react";
// 4.2.1 SECURITY: the persisted mirror reads through the shared
// exhaustive guards — invalid entries drop (an export never re-exports
// junk), and a pollution key in a stored array section rejects it whole.
import {
  hasUnsafeKeys,
  isSnapshotGraphNode,
  isSnapshotTimelineItem,
} from "../shared/schema.js";

/** The payload's shape prefix — matches the sig.workspace.v3.* storage keys. */
export const WORKSPACE_SNAPSHOT_VERSION = "sig.workspace.v3";

/** The canonical download filename (the v2.7.0 contract). */
export const WORKSPACE_SNAPSHOT_FILENAME = "signature-workspace.json";

export interface WorkspaceSnapshot {
  version: string;
  graph: GraphNode[];
  timeline: TimelineItem[];
  /** 3.6.0 — the explicit links (the GraphEdge shape), optional for older payloads. */
  links?: Array<{ id: string; fromId: string; toId: string }>;
}

/**
 * Build the pretty-printed snapshot JSON from in-memory state (the
 * toolbar path). One source of truth for the payload shape.
 */
export function buildWorkspaceSnapshot(
  graph: GraphNode[],
  timeline: TimelineItem[],
  links: Array<{ id: string; fromId: string; toId: string }> = [],
): string {
  const payload: WorkspaceSnapshot = {
    version: WORKSPACE_SNAPSHOT_VERSION,
    graph,
    timeline,
    ...(links.length > 0 ? { links } : {}),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Read the PERSISTED workspace mirror out of localStorage (the command
 * path — the palette lives outside the Graph Studio view, so it reads
 * the mirror that usePersistentState keeps current). Corrupt or missing
 * keys fall back to empty arrays; an export of an empty workspace is an
 * honest export. 3.6.0: the links array joins the payload (normalized
 * to the GraphEdge { id, fromId, toId } shape — legacy { from, to }
 * entries migrate through a synthetic id).
 */
export function readStoredWorkspace(): {
  graph: GraphNode[];
  timeline: TimelineItem[];
  links: Array<{ id: string; fromId: string; toId: string }>;
} {
  const readArray = (key: string, isItem: (value: unknown) => boolean): unknown[] => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || hasUnsafeKeys(parsed)) return [];
      // 4.2.1: per-item drop — a stored hostile/malformed entry never
      // reaches the export payload.
      return parsed.filter(isItem);
    } catch {
      return [];
    }
  };
  // 4.2.1: the id strings are bounded (the shared validators cap ids at
  // 128 — the legacy migration keeps the same discipline).
  const isBoundedId = (value: unknown): value is string =>
    typeof value === "string" && value.length > 0 && value.length <= 128;
  const normalizeEdge = (raw: unknown): { id: string; fromId: string; toId: string } | null => {
    if (typeof raw !== "object" || raw === null) return null;
    const edge = raw as { id?: unknown; fromId?: unknown; toId?: unknown; from?: unknown; to?: unknown };
    if (isBoundedId(edge.id) && isBoundedId(edge.fromId) && isBoundedId(edge.toId)) {
      return { id: edge.id, fromId: edge.fromId, toId: edge.toId };
    }
    if (isBoundedId(edge.from) && isBoundedId(edge.to)) {
      return { id: `legacy:${edge.from}:${edge.to}`, fromId: edge.from, toId: edge.to };
    }
    return null;
  };
  return {
    graph: readArray("sig.workspace.v3.graph", isSnapshotGraphNode) as GraphNode[],
    timeline: readArray("sig.workspace.v3.timeline", isSnapshotTimelineItem) as TimelineItem[],
    links: readArray(
      "sig.workspace.v3.links",
      (value) => typeof value === "object" && value !== null,
    )
      .map(normalizeEdge)
      .filter((edge): edge is { id: string; fromId: string; toId: string } => edge !== null),
  };
}

/**
 * The command-path payload: the persisted mirror, built through the
 * SAME builder as the toolbar path (one payload shape, always).
 */
export function buildStoredWorkspaceSnapshot(): string {
  const { graph, timeline } = readStoredWorkspace();
  return buildWorkspaceSnapshot(graph, timeline);
}
