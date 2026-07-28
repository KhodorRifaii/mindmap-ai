export interface MapNode {
  id:          string;
  mapId:       string;
  label:       string;
  summary?:    string;
  positionX:   number;
  positionY:   number;
  positionZ:   number;
  color?:      string;
  aiGenerated: boolean;
  createdAt:   string;
  updatedAt:   string;
}

export interface MapEdge {
  id:           string;
  mapId:        string;
  sourceNodeId: string;
  targetNodeId: string;
  label?:       string;
  aiGenerated:  boolean;
}

export interface KnowledgeMap {
  id:          string;
  title:       string;
  description?: string;
  isPublic:    boolean;
  forkOf?:     string;
  ownerId:     string;
  createdAt:   string;
  updatedAt:   string;
  nodes?:      MapNode[];
  edges?:      MapEdge[];
  nodeCount?:  number;
}

export interface Flashcard {
  id:          string;
  mapId:       string;
  nodeId?:     string;
  question:    string;
  answer:      string;
  aiGenerated: boolean;
}

export interface AiGeneratedMap {
  nodes: { label: string; summary: string }[];
  edges: { source: string; target: string; label: string }[];
}