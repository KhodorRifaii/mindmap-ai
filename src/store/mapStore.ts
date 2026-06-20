import { create } from "zustand";
import type { KnowledgeMap, MapNode, MapEdge } from "@/types/map";

interface MapState {
  activeMap:     KnowledgeMap | null;
  nodes:         MapNode[];
  edges:         MapEdge[];
  selectedNode:  MapNode | null;
  isAiPanelOpen:  boolean;
  isLoading:      boolean;

  zoomIn?:    () => void;
  zoomOut?:   () => void;
  resetView?: () => void;
  registerControls: (controls: {
    zoomIn: () => void;
    zoomOut: () => void;
    resetView: () => void;
  }) => void;

  setActiveMap:    (map: KnowledgeMap) => void;
  setNodes:        (nodes: MapNode[]) => void;
  setEdges:        (edges: MapEdge[]) => void;
  addNode:         (node: MapNode) => void;
  updateNode:      (id: string, data: Partial<MapNode>) => void;
  removeNode:      (id: string) => void;
  addEdge:         (edge: MapEdge) => void;
  removeEdge:      (id: string) => void;
  selectNode:      (node: MapNode | null) => void;
  toggleAiPanel:   () => void;
  setLoading:      (loading: boolean) => void;
  reset:           () => void;
}

export const useMapStore = create<MapState>((set) => ({
  activeMap:      null,
  nodes:          [],
  edges:          [],
  selectedNode:   null,
  isAiPanelOpen:  false,
  isLoading:      false,

  zoomIn:    undefined,
  zoomOut:   undefined,
  resetView: undefined,
  registerControls: (controls) =>
    set({
      zoomIn:    controls.zoomIn,
      zoomOut:   controls.zoomOut,
      resetView: controls.resetView,
    }),

  setActiveMap:  (map)   => set({ activeMap: map }),
  setNodes:      (nodes) => set({ nodes }),
  setEdges:      (edges) => set({ edges }),
  addNode: (node) =>
    set((s) => ({ nodes: [...s.nodes, node] })),
  updateNode: (id, data) =>
    set((s) => ({
      nodes: s.nodes.map((n) => (n.id === id ? { ...n, ...data } : n)),
    })),
  removeNode: (id) =>
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      edges: s.edges.filter(
        (e) => e.sourceNodeId !== id && e.targetNodeId !== id
      ),
    })),
  addEdge: (edge) =>
    set((s) => ({ edges: [...s.edges, edge] })),
  removeEdge: (id) =>
    set((s) => ({ edges: s.edges.filter((e) => e.id !== id) })),
  selectNode:    (node) => set({ selectedNode: node }),
  toggleAiPanel: ()     => set((s) => ({ isAiPanelOpen: !s.isAiPanelOpen })),
  setLoading:    (b)    => set({ isLoading: b }),
  reset: () =>
    set({ activeMap: null, nodes: [], edges: [], selectedNode: null }),
}));