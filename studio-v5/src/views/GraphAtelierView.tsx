import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  Button,
  ConfirmDialog,
  Icon,
  Input,
  KnowledgeGraph,
  Select,
  TextArea,
  isTypingTarget,
  useToast,
} from "@carcolacha/signature-style/react";
import type {
  GraphEdge,
  GraphEdgeSelection,
  GraphLayoutMode,
  GraphNode,
  GraphNodeKind,
  GraphView,
  KnowledgeGraphHandle,
} from "@carcolacha/signature-style/react";
import { PALETTE } from "../../../playground/palette.js";
import { expandNodeIdeas } from "../../../playground/graph-expansion.js";
import { GraphMotionLayer } from "../../../playground/components/GraphMotionLayer.js";
import { GRAPH_PRESETS } from "../data/workspace.js";
import type { GraphPresetId, V5WorkspaceState } from "../data/workspace.js";

const PICKER_SWATCHES = PALETTE.filter(
  (entry) => entry.role === "fill" || entry.token === "--sig-cobalt",
);

const LAYOUT_MODES: Array<{ id: GraphLayoutMode; label: string }> = [
  { id: "free", label: "Free" },
  { id: "tree", label: "Tree" },
  { id: "radial", label: "Radial" },
];

const NODE_KINDS: Array<{ id: GraphNodeKind; label: string }> = [
  { id: "root", label: "Root" },
  { id: "branch", label: "Branch" },
  { id: "leaf", label: "Leaf" },
  { id: "note", label: "Note" },
];

export interface GraphAtelierViewProps {
  workspace: V5WorkspaceState;
  globalMotionLive: boolean;
  onToggleGlobalMotion: () => void;
}

export function GraphAtelierView({
  workspace,
  globalMotionLive,
  onToggleGlobalMotion,
}: GraphAtelierViewProps) {
  const toast = useToast();
  const graphRef = useRef<KnowledgeGraphHandle | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageHeight, setStageHeight] = useState(640);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdgeSelection | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [view, setView] = useState<GraphView>({ x: 0, y: 0, zoom: 1 });
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (el === null || typeof ResizeObserver === "undefined") return undefined;
    setStageHeight(Math.max(360, Math.round(el.getBoundingClientRect().height)));
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setStageHeight(Math.max(360, Math.round(entry.contentRect.height)));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      if (isTypingTarget(event.target)) return;
      if (selectedNodeId === null || deleteTargetId !== null || resetConfirmOpen) return;
      event.preventDefault();
      setDeleteTargetId(selectedNodeId);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedNodeId, deleteTargetId, resetConfirmOpen]);

  const selectedNode = workspace.graph.find((n) => n.id === selectedNodeId) ?? null;
  const deleteTarget = deleteTargetId !== null ? workspace.graph.find((n) => n.id === deleteTargetId) ?? null : null;

  const edgeCount = useMemo(
    () => workspace.graph.filter((n) => n.parentId !== undefined).length + workspace.links.length,
    [workspace.graph, workspace.links],
  );

  const matchedCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q === "") return workspace.graph.length;
    return workspace.graph.filter(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        (n.note ?? "").toLowerCase().includes(q) ||
        (n.tags ?? []).some((t) => t.toLowerCase().includes(q)),
    ).length;
  }, [workspace.graph, searchQuery]);

  const connectedEdges = useMemo(() => {
    if (selectedNode === null) return [];
    const out: Array<{ id: string; kind: "parent" | "link"; otherId: string }> = [];
    if (selectedNode.parentId !== undefined) {
      out.push({ id: `parent:${selectedNode.id}`, kind: "parent", otherId: selectedNode.parentId });
    }
    for (const link of workspace.links) {
      if (link.fromId === selectedNode.id || link.toId === selectedNode.id) {
        out.push({
          id: link.id,
          kind: "link",
          otherId: link.fromId === selectedNode.id ? link.toId : link.fromId,
        });
      }
    }
    return out;
  }, [selectedNode, workspace.links]);

  const labelOf = (id: string) => workspace.graph.find((n) => n.id === id)?.label ?? id;

  const handleExpand = () => {
    if (selectedNode === null) return;
    const allLabels = workspace.graph.map((n) => n.label);
    const ideas = expandNodeIdeas(selectedNode, allLabels).map((i) => ({ label: i.label, token: i.token }));
    workspace.expandNode(selectedNode.id, ideas);
  };

  return (
    <main className="v5-graph" data-testid="v5-graph-studio">
      <div className="v5-graph__stage" ref={stageRef}>
        <KnowledgeGraph
          ref={graphRef}
          nodes={workspace.graph}
          links={workspace.links}
          searchQuery={searchQuery}
          positions={workspace.positions}
          layoutMode={workspace.graphLayout}
          onMoveNode={workspace.moveNode}
          onLinkNodes={workspace.linkNodes}
          onAddNodeAt={workspace.addNodeAt}
          onSelectNode={(node: GraphNode) => {
            setSelectedNodeId(node.id);
            setSelectedEdge(null);
            setInspectorOpen(true);
          }}
          onSelectEdge={(edge: GraphEdgeSelection) => {
            setSelectedNodeId(null);
            setSelectedEdge(edge);
            setInspectorOpen(true);
          }}
          onUnlinkEdge={workspace.unlinkEdge}
          onViewChange={setView}
          onAutoArrange={workspace.autoArrange}
          height={stageHeight}
          label="Graph Atelier canvas"
        />
        <GraphMotionLayer
          graph={workspace.graph}
          links={workspace.links}
          positions={workspace.positions}
          layoutMode={workspace.graphLayout}
          view={view}
          motionOverride={globalMotionLive ? "force" : "reduced"}
        />
      </div>

      {/* TOP-LEFT HUD TOOLBAR */}
      <div className="v5-graph__hud v5-graph__hud--top" role="toolbar" aria-label="Graph tools">
        <div className="v5-search-wrap" style={{ minWidth: 160, maxWidth: 210 }}>
          <input
            type="search"
            className="v5-search"
            value={searchQuery}
            placeholder="Filter nodes…"
            aria-label="Filter graph nodes"
            data-testid="v5-graph-search"
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery !== "" && (
            <button type="button" className="v5-clear" aria-label="Clear search" onClick={() => setSearchQuery("")}>
              ×
            </button>
          )}
        </div>
        {searchQuery !== "" && (
          <span className="v5-pill">
            {matchedCount} / {workspace.graph.length}
          </span>
        )}
        <div className="v5-bar__group" role="group" aria-label="Graph architecture presets">
          {(["signature", "fullstack", "ml"] as GraphPresetId[]).map((presetId) => (
            <button
              key={presetId}
              type="button"
              className="v5-seg-btn"
              data-testid={`v5-graph-preset-${presetId}`}
              onClick={() => {
                setSelectedNodeId(null);
                setSelectedEdge(null);
                workspace.applyGraphPreset(presetId);
              }}
            >
              {GRAPH_PRESETS[presetId].label}
            </button>
          ))}
        </div>
        <div className="v5-bar__group" role="group" aria-label="Layout mode">
          {LAYOUT_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="v5-seg-btn"
              aria-pressed={workspace.graphLayout === m.id}
              onClick={() => workspace.setGraphLayout(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          variant="secondary"
          leftIcon="LocateFixed"
          onClick={() => {
            graphRef.current?.autoArrange();
            toast("success", "Auto-layout restored.");
          }}
        >
          Auto-Layout
        </Button>
        <div className="v5-bar__group">
          <button type="button" className="v5-seg-btn" aria-label="Zoom out" onClick={() => graphRef.current?.zoomOut()}>
            −
          </button>
          <span className="v5-pill">{Math.round(view.zoom * 100)}%</span>
          <button type="button" className="v5-seg-btn" aria-label="Zoom in" onClick={() => graphRef.current?.zoomIn()}>
            +
          </button>
        </div>
        <span className="v5-pill" data-testid="v5-graph-count">
          Nodes {workspace.graph.length}, Edges {edgeCount}
        </span>
        <button
          type="button"
          className="v5-seg-btn"
          aria-pressed={globalMotionLive}
          data-testid="v5-graph-motion"
          onClick={onToggleGlobalMotion}
        >
          {globalMotionLive ? "Motion: Live" : "Motion: Reduced"}
        </button>
      </div>

      {/* BOTTOM ACTION DOCK */}
      <div className="v5-graph__hud v5-graph__hud--dock" role="toolbar" aria-label="Graph actions">
        {selectedNode !== null ? (
          <span className="v5-pill" style={{ "--pill-accent": `var(${selectedNode.categoryToken})` } as CSSProperties}>
            {selectedNode.label}
          </span>
        ) : (
          workspace.graph[0] !== undefined && (
            <button
              type="button"
              className="v5-seg-btn"
              data-testid="v5-graph-select-root"
              onClick={() => graphRef.current?.selectNode(workspace.graph[0].id)}
            >
              Select Root
            </button>
          )
        )}
        <Button
          size="sm"
          variant="secondary"
          leftIcon="Plus"
          data-testid="v5-graph-add"
          onClick={() => workspace.addChild(selectedNode?.id)}
        >
          Add Node
        </Button>
        <Button
          size="sm"
          variant="secondary"
          leftIcon="GitBranch"
          disabled={selectedNode === null}
          onClick={() => selectedNode !== null && workspace.spawnLinkedChild(selectedNode.id)}
        >
          Spawn Branch
        </Button>
        <Button
          size="sm"
          variant="primary"
          leftIcon="Lightbulb"
          disabled={selectedNode === null}
          onClick={handleExpand}
        >
          AI Expand
        </Button>
        <Button size="sm" variant="danger" leftIcon="RotateCcw" onClick={() => setResetConfirmOpen(true)}>
          Reset
        </Button>
        <Button size="sm" variant="secondary" leftIcon="Download" onClick={workspace.exportGraph}>
          Export JSON
        </Button>
      </div>

      {/* RIGHT INSPECTOR */}
      {inspectorOpen && (selectedNode !== null || selectedEdge !== null) && (
        <aside className="v5-graph__hud v5-graph__hud--inspector" aria-label="Graph inspector">
          <div className="v5-graph__inspector-head">
            <span>{selectedEdge !== null ? "Edge Inspector" : "Node Inspector"}</span>
            <button type="button" className="v5-seg-btn" aria-label="Close inspector" onClick={() => setInspectorOpen(false)}>
              ×
            </button>
          </div>
          <div className="v5-graph__inspector-body">
            {selectedEdge !== null ? (
              <>
                <p style={{ margin: 0, fontSize: "0.875rem" }}>
                  {labelOf(selectedEdge.fromId)} to {labelOf(selectedEdge.toId)}
                </p>
                <Button
                  size="sm"
                  variant="danger"
                  leftIcon="Unlink"
                  onClick={() => {
                    workspace.unlinkEdge(selectedEdge.id);
                    setSelectedEdge(null);
                  }}
                >
                  Unlink Edge
                </Button>
              </>
            ) : (
              selectedNode !== null && (
                <>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="v5-bar__label">Title</span>
                    <Input
                      value={selectedNode.label}
                      onChange={(e) => workspace.updateNode(selectedNode.id, { label: e.target.value })}
                    />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="v5-bar__label">Kind</span>
                    <Select
                      value={selectedNode.nodeKind ?? "branch"}
                      onChange={(e) => workspace.updateNode(selectedNode.id, { nodeKind: e.target.value as GraphNodeKind })}
                    >
                      {NODE_KINDS.map((k) => (
                        <option key={k.id} value={k.id}>{k.label}</option>
                      ))}
                    </Select>
                  </label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <span className="v5-bar__label">Chromatic Ring</span>
                    <div className="v5-graph__swatches">
                      {PICKER_SWATCHES.map(({ token, label }) => (
                        <button
                          key={token}
                          type="button"
                          className="v5-graph__swatch"
                          style={{ "--swatch": `var(${token})` } as CSSProperties}
                          aria-label={`Color ${label}`}
                          aria-pressed={selectedNode.categoryToken === token}
                          onClick={() => workspace.updateNode(selectedNode.id, { categoryToken: token as GraphNode["categoryToken"] })}
                        />
                      ))}
                    </div>
                  </div>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span className="v5-bar__label">Notes</span>
                    <TextArea
                      rows={3}
                      value={selectedNode.note ?? ""}
                      onChange={(e) => workspace.updateNode(selectedNode.id, { note: e.target.value })}
                    />
                  </label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <span className="v5-bar__label">Connected Edges</span>
                    {connectedEdges.map((edge) => (
                      <div key={edge.id} className="v5-graph__edge-row">
                        <button
                          type="button"
                          className="v5-seg-btn"
                          onClick={() => graphRef.current?.selectNode(edge.otherId)}
                        >
                          {labelOf(edge.otherId)}
                        </button>
                        <button
                          type="button"
                          className="v5-seg-btn"
                          onClick={() => workspace.unlinkEdge(edge.id)}
                          aria-label={`Unlink ${labelOf(edge.otherId)}`}
                        >
                          <Icon name="Unlink" size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="danger"
                    leftIcon="Trash"
                    onClick={() => setDeleteTargetId(selectedNode.id)}
                  >
                    Delete Node
                  </Button>
                </>
              )
            )}
          </div>
        </aside>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Node?"
        description={`Removes "${deleteTarget?.label ?? ""}" and promotes direct children to roots.`}
        cancelLabel="No"
        confirmLabel="Yes, Delete"
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId !== null) workspace.deleteNode(deleteTargetId);
          setDeleteTargetId(null);
          setSelectedNodeId(null);
        }}
      />
      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Graph Canvas?"
        description="Restores the Signature System seed graph and clears custom positions."
        cancelLabel="No"
        confirmLabel="Yes, Reset"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          setResetConfirmOpen(false);
          setSelectedNodeId(null);
          setSelectedEdge(null);
          workspace.resetCanvas();
        }}
      />
    </main>
  );
}
