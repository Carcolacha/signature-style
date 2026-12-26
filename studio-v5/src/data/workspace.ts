import { useCallback, useEffect, useState } from "react";
import type {
  GraphEdge,
  GraphLayoutMode,
  GraphNode,
  TimelineItem,
  SigTokenName,
  ThemeOverrides,
} from "@carcolacha/signature-style/react";
import {
  hasUnsafeKeys,
  isRecord,
  isSnapshotGraphNode,
  isSnapshotLegacyLink,
  isSnapshotLink,
  isSnapshotTimelineItem,
  MAX_SNAPSHOT_ITEMS,
  sanitizeWorkspaceSnapshot,
} from "../../../shared/schema.js";
import { PALETTE } from "../../../playground/palette.js";

export type V5View =
  | "workbench"
  | "graph"
  | "planner"
  | "motion"
  | "studio"
  | "templates"
  | "media"
  | "knowledge"
  | "index"
  | "codex"
  | "ecosystem";

export interface AccentPreset {
  id: string;
  label: string;
  primaryToken: string;
  secondaryToken: string;
  overrides: ThemeOverrides;
  jsxSnippet: string;
}

export const ACCENT_PRESETS: ReadonlyArray<AccentPreset> = [
  {
    id: "canon",
    label: "Canon (Flamingo & Teal)",
    primaryToken: "--color-cake-primary",
    secondaryToken: "--color-cake-secondary",
    overrides: {},
    jsxSnippet: "<ThemeProvider>\n  <App />\n</ThemeProvider>",
  },
  {
    id: "cyber",
    label: "Cyber (Orchid & Cyan)",
    primaryToken: "--sig-orchid",
    secondaryToken: "--sig-cyan",
    overrides: {
      "--color-cake-primary": "var(--sig-orchid)",
      "--color-cake-secondary": "var(--sig-cyan)",
    },
    jsxSnippet: `<ThemeProvider theme={{ "--color-cake-primary": "var(--sig-orchid)", "--color-cake-secondary": "var(--sig-cyan)" }}>\n  <App />\n</ThemeProvider>`,
  },
  {
    id: "ember",
    label: "Ember (Peach & Mint)",
    primaryToken: "--sig-peach",
    secondaryToken: "--sig-mint",
    overrides: {
      "--color-cake-primary": "var(--sig-peach)",
      "--color-cake-secondary": "var(--sig-mint)",
    },
    jsxSnippet: `<ThemeProvider theme={{ "--color-cake-primary": "var(--sig-peach)", "--color-cake-secondary": "var(--sig-mint)" }}>\n  <App />\n</ThemeProvider>`,
  },
  {
    id: "cobalt",
    label: "Cobalt (Sky & Lavender)",
    primaryToken: "--sig-sky",
    secondaryToken: "--sig-lavender",
    overrides: {
      "--color-cake-primary": "var(--sig-sky)",
      "--color-cake-secondary": "var(--sig-lavender)",
    },
    jsxSnippet: `<ThemeProvider theme={{ "--color-cake-primary": "var(--sig-sky)", "--color-cake-secondary": "var(--sig-lavender)" }}>\n  <App />\n</ThemeProvider>`,
  },
];

export type GraphPresetId = "signature" | "fullstack" | "ml";

export const GRAPH_PRESETS: Record<
  GraphPresetId,
  { label: string; nodes: GraphNode[]; links: GraphEdge[] }
> = {
  signature: {
    label: "Signature System",
    nodes: [
      { id: "v5-core", label: "Signature Core", nodeKind: "root", categoryToken: "--sig-lavender", note: "Design tokens, cascade layers, and mechanical physics." },
      { id: "v5-tokens", label: "Token Cascade", parentId: "v5-core", nodeKind: "branch", categoryToken: "--sig-azure", note: "color-mix() states derived from Mocha, OLED, and Daylight." },
      { id: "v5-motion", label: "Kinetic Engine", parentId: "v5-core", nodeKind: "branch", categoryToken: "--sig-cyan", note: "GPU-only transforms, springs, and reduced-motion parity." },
      { id: "v5-wc", label: "Web Components", parentId: "v5-core", nodeKind: "leaf", categoryToken: "--sig-mint", note: "Framework-free custom elements driven by CSS variables." },
      { id: "v5-mcp", label: "Visual Cortex", parentId: "v5-tokens", nodeKind: "note", categoryToken: "--sig-tangerine", note: "Contrast, layout, and motion treaty audits." },
    ],
    links: [
      { id: "v5-link-1", fromId: "v5-tokens", toId: "v5-motion" },
    ],
  },
  fullstack: {
    label: "Full-Stack Product",
    nodes: [
      { id: "fs-app", label: "Web Client", nodeKind: "root", categoryToken: "--sig-cyan", note: "React 18 shell with scoped ThemeProvider." },
      { id: "fs-edge", label: "Edge Auth", parentId: "fs-app", nodeKind: "branch", categoryToken: "--sig-orchid", note: "Session verification and rate-limit guard." },
      { id: "fs-api", label: "API Gateway", parentId: "fs-app", nodeKind: "branch", categoryToken: "--sig-cobalt", note: "Typed RPC and schema validation boundary." },
      { id: "fs-db", label: "Postgres Store", parentId: "fs-api", nodeKind: "leaf", categoryToken: "--sig-mint", note: "Row-level security and event log tables." },
      { id: "fs-worker", label: "Queue Workers", parentId: "fs-api", nodeKind: "leaf", categoryToken: "--sig-peach", note: "Async jobs and webhook retries." },
    ],
    links: [
      { id: "fs-link-1", fromId: "fs-edge", toId: "fs-api" },
    ],
  },
  ml: {
    label: "ML Pipeline",
    nodes: [
      { id: "ml-data", label: "Dataset Registry", nodeKind: "root", categoryToken: "--sig-mint", note: "Versioned parquet shards and lineage." },
      { id: "ml-feat", label: "Feature Store", parentId: "ml-data", nodeKind: "branch", categoryToken: "--sig-sky", note: "Deterministic transforms for train and serve." },
      { id: "ml-train", label: "Trainer Cluster", parentId: "ml-feat", nodeKind: "branch", categoryToken: "--sig-tangerine", note: "Mixed-precision runs with checkpointing." },
      { id: "ml-eval", label: "Eval Harness", parentId: "ml-train", nodeKind: "leaf", categoryToken: "--sig-citron", note: "Calibration, slice metrics, and regression gates." },
      { id: "ml-serve", label: "Model Serving", parentId: "ml-eval", nodeKind: "leaf", categoryToken: "--sig-pink-bright", note: "Canary rollout with latency telemetry." },
    ],
    links: [
      { id: "ml-link-1", fromId: "ml-feat", toId: "ml-serve" },
    ],
  },
};

export const SEED_V5_TIMELINE: TimelineItem[] = [
  { id: "v5-tm-1", date: "December 2026", title: "Atelier Rail & Surface Dial", category: "--sig-lavender", categoryLabel: "Shell", settled: true },
  { id: "v5-tm-2", date: "December 2026", title: "Workbench Accent Customizer", category: "--sig-cyan", categoryLabel: "Tokens", settled: true },
  { id: "v5-tm-3", date: "January 2027", title: "Pattern Workbench IDE", category: "--sig-mint", categoryLabel: "Catalog" },
  { id: "v5-tm-4", date: "January 2027", title: "Graph Architecture Presets", category: "--sig-tangerine", categoryLabel: "Graph" },
  { id: "v5-tm-5", date: "February 2027", title: "Starter Blueprint Export", category: "--sig-pink-bright", categoryLabel: "Release" },
];

const KEYS = {
  graph: "sig.v5.graph",
  links: "sig.v5.links",
  positions: "sig.v5.positions",
  timeline: "sig.v5.timeline",
  layout: "sig.v5.layout",
} as const;

const MAX_STORED_BYTES = 2 * 1024 * 1024;

export function safeHref(url: string): string {
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    // Reject non-HTTP(S) schemes such as javascript: or data:.
  }
  return "#";
}

function isGraphArray(value: unknown): boolean {
  return Array.isArray(value) && value.length <= MAX_SNAPSHOT_ITEMS && value.every(isSnapshotGraphNode);
}

function isLinksArray(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length <= MAX_SNAPSHOT_ITEMS &&
    value.every((item) => isSnapshotLink(item) || isSnapshotLegacyLink(item))
  );
}

function isPositionsRecord(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const entries = Object.entries(value);
  if (entries.length > MAX_SNAPSHOT_ITEMS) return false;
  return entries.every(
    ([key, pos]) =>
      key.length > 0 &&
      key.length <= 128 &&
      isRecord(pos) &&
      typeof pos.x === "number" &&
      Number.isFinite(pos.x) &&
      typeof pos.y === "number" &&
      Number.isFinite(pos.y),
  );
}

function isTimelineArray(value: unknown): boolean {
  return Array.isArray(value) && value.length <= MAX_SNAPSHOT_ITEMS && value.every(isSnapshotTimelineItem);
}

function isGraphLayout(value: unknown): boolean {
  return value === "free" || value === "tree" || value === "radial";
}

function readStored<T>(key: string, fallback: T, validate?: (value: unknown) => boolean): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw.length > MAX_STORED_BYTES) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (hasUnsafeKeys(parsed)) return fallback;
    if (validate !== undefined && !validate(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

function writeStored<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted contexts.
  }
}

export function downloadJsonFile(payload: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const CHROMATIC_TOKENS = PALETTE.filter((p) => p.role === "fill" || p.token === "--sig-cobalt");

export function useV5Workspace(onNotify?: (kind: "success" | "error", msg: string) => void) {
  const [graph, setGraph] = useState<GraphNode[]>(() => readStored(KEYS.graph, GRAPH_PRESETS.signature.nodes, isGraphArray));
  const [links, setLinks] = useState<GraphEdge[]>(() => readStored(KEYS.links, GRAPH_PRESETS.signature.links, isLinksArray));
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>(() =>
    readStored(KEYS.positions, {}, isPositionsRecord),
  );
  const [timeline, setTimeline] = useState<TimelineItem[]>(() => readStored(KEYS.timeline, SEED_V5_TIMELINE, isTimelineArray));
  const [graphLayout, setGraphLayout] = useState<GraphLayoutMode>(() => readStored(KEYS.layout, "tree", isGraphLayout));

  useEffect(() => writeStored(KEYS.graph, graph), [graph]);
  useEffect(() => writeStored(KEYS.links, links), [links]);
  useEffect(() => writeStored(KEYS.positions, positions), [positions]);
  useEffect(() => writeStored(KEYS.timeline, timeline), [timeline]);
  useEffect(() => writeStored(KEYS.layout, graphLayout), [graphLayout]);

  const applyGraphPreset = useCallback(
    (presetId: GraphPresetId) => {
      const preset = GRAPH_PRESETS[presetId];
      setGraph(preset.nodes);
      setLinks(preset.links);
      setPositions({});
      onNotify?.("success", `Loaded ${preset.label} preset.`);
    },
    [onNotify],
  );

  const updateNode = useCallback(
    (id: string, patch: Partial<Pick<GraphNode, "label" | "categoryToken" | "note" | "tags" | "nodeKind">>) => {
      setGraph((current) => current.map((n) => (n.id === id ? { ...n, ...patch } : n)));
    },
    [],
  );

  const unlinkEdge = useCallback(
    (edgeId: string) => {
      if (edgeId.startsWith("parent:")) {
        const childId = edgeId.slice("parent:".length);
        setGraph((current) => current.map((n) => (n.id === childId ? { ...n, parentId: undefined } : n)));
      } else {
        setLinks((current) => current.filter((l) => l.id !== edgeId));
      }
      onNotify?.("success", "Edge unlinked.");
    },
    [onNotify],
  );

  const nextTokenFor = (count: number): GraphNode["categoryToken"] => {
    const entry = CHROMATIC_TOKENS[count % CHROMATIC_TOKENS.length];
    return (entry?.token ?? "--sig-cyan") as GraphNode["categoryToken"];
  };

  const addChild = useCallback(
    (parentId?: string) => {
      setGraph((current) => {
        const id = `v5-n-${Date.now().toString(36)}-${current.length}`;
        const label = `Node ${current.length + 1}`;
        return [
          ...current,
          {
            id,
            label,
            parentId,
            nodeKind: parentId === undefined ? "root" : "leaf",
            categoryToken: nextTokenFor(current.length),
          },
        ];
      });
      onNotify?.("success", "Node added to canvas.");
    },
    [onNotify],
  );

  const spawnLinkedChild = useCallback(
    (parentId: string) => {
      addChild(parentId);
    },
    [addChild],
  );

  const expandNode = useCallback(
    (parentId: string, ideas: Array<{ label: string; token: string }>) => {
      setGraph((current) => [
        ...current,
        ...ideas.map((idea, idx) => ({
          id: `v5-exp-${Date.now().toString(36)}-${idx}`,
          label: idea.label,
          parentId,
          nodeKind: "leaf" as const,
          categoryToken: idea.token as GraphNode["categoryToken"],
        })),
      ]);
      onNotify?.("success", `Expanded ${ideas.length} child nodes.`);
    },
    [onNotify],
  );

  const deleteNode = useCallback(
    (id: string) => {
      setGraph((current) =>
        current
          .filter((n) => n.id !== id)
          .map((n) => (n.parentId === id ? { ...n, parentId: undefined } : n)),
      );
      setLinks((current) => current.filter((l) => l.fromId !== id && l.toId !== id));
      onNotify?.("success", "Node removed; children promoted.");
    },
    [onNotify],
  );

  const moveNode = useCallback((id: string, pos: { x: number; y: number }) => {
    setPositions((current) => ({ ...current, [id]: pos }));
  }, []);

  const linkNodes = useCallback(
    (fromId: string, toId: string) => {
      if (fromId === toId) return;
      setLinks((current) => {
        const exists = current.some(
          (l) => (l.fromId === fromId && l.toId === toId) || (l.fromId === toId && l.toId === fromId),
        );
        if (exists) return current;
        return [...current, { id: `v5-e-${Date.now().toString(36)}`, fromId, toId }];
      });
      onNotify?.("success", "Nodes tethered.");
    },
    [onNotify],
  );

  const addNodeAt = useCallback(
    (point: { x: number; y: number }, parentId?: string) => {
      const id = `v5-pt-${Date.now().toString(36)}`;
      setGraph((current) => [
        ...current,
        {
          id,
          label: `Idea ${current.length + 1}`,
          parentId,
          nodeKind: parentId === undefined ? "root" : "leaf",
          categoryToken: nextTokenFor(current.length),
        },
      ]);
      setPositions((current) => ({ ...current, [id]: point }));
    },
    [],
  );

  const autoArrange = useCallback(() => {
    setPositions({});
  }, []);

  const resetCanvas = useCallback(() => {
    setGraph(GRAPH_PRESETS.signature.nodes);
    setLinks(GRAPH_PRESETS.signature.links);
    setPositions({});
    onNotify?.("success", "Canvas restored to Signature System seed.");
  }, [onNotify]);

  const exportGraph = useCallback(() => {
    downloadJsonFile({ version: "5.0", graph, links, positions }, "signature-v5-graph.json");
    onNotify?.("success", "Exported signature-v5-graph.json.");
  }, [graph, links, positions, onNotify]);

  const addMilestone = useCallback(
    (item: { date: string; title: string; category: SigTokenName; categoryLabel: string }) => {
      setTimeline((current) => [
        ...current,
        {
          id: `v5-tm-${Date.now().toString(36)}`,
          date: item.date,
          title: item.title,
          category: item.category,
          categoryLabel: item.categoryLabel,
          settled: false,
        },
      ]);
      onNotify?.("success", `Milestone "${item.title}" added.`);
    },
    [onNotify],
  );

  const toggleSettled = useCallback((id: string) => {
    setTimeline((current) =>
      current.map((item) => (item.id === id ? { ...item, settled: item.settled !== true } : item)),
    );
  }, []);

  const deleteMilestone = useCallback(
    (id: string) => {
      setTimeline((current) => current.filter((item) => item.id !== id));
      onNotify?.("success", "Milestone removed.");
    },
    [onNotify],
  );

  const exportSnapshot = useCallback(() => {
    downloadJsonFile({ version: "sig.workspace.v3", graph, links, positions, timeline }, "signature-v5-workspace.json");
    onNotify?.("success", "Exported signature-v5-workspace.json.");
  }, [graph, links, positions, timeline, onNotify]);

  const importSnapshot = useCallback(
    async (file: File) => {
      try {
        if (file.size > MAX_STORED_BYTES) {
          onNotify?.("error", "Snapshot file exceeds the 2 MiB limit.");
          return;
        }
        const text = await file.text();
        if (text.length > MAX_STORED_BYTES) {
          onNotify?.("error", "Snapshot file exceeds the 2 MiB limit.");
          return;
        }
        const rawJson: unknown = JSON.parse(text);
        if (hasUnsafeKeys(rawJson)) {
          onNotify?.("error", "Invalid snapshot: unsafe keys rejected.");
          return;
        }
        const parsed = sanitizeWorkspaceSnapshot(rawJson);
        if (parsed.status !== "ok") {
          onNotify?.("error", `Invalid snapshot: ${parsed.reason}`);
          return;
        }
        setGraph(parsed.graph as GraphNode[]);
        setLinks(parsed.links);
        setTimeline(parsed.timeline as TimelineItem[]);
        setPositions({});
        onNotify?.("success", "Workspace snapshot imported.");
      } catch {
        onNotify?.("error", "Could not parse JSON snapshot.");
      }
    },
    [onNotify],
  );

  const resetAll = useCallback(() => {
    setGraph(GRAPH_PRESETS.signature.nodes);
    setLinks(GRAPH_PRESETS.signature.links);
    setPositions({});
    setTimeline(SEED_V5_TIMELINE);
    onNotify?.("success", "All v5 workspace data reset to seeds.");
  }, [onNotify]);

  return {
    graph,
    links,
    positions,
    timeline,
    graphLayout,
    setGraphLayout,
    applyGraphPreset,
    updateNode,
    unlinkEdge,
    addChild,
    spawnLinkedChild,
    expandNode,
    deleteNode,
    moveNode,
    linkNodes,
    addNodeAt,
    autoArrange,
    resetCanvas,
    exportGraph,
    addMilestone,
    toggleSettled,
    deleteMilestone,
    exportSnapshot,
    importSnapshot,
    resetAll,
  };
}

export type V5WorkspaceState = ReturnType<typeof useV5Workspace>;
