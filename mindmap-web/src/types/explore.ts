import type { MapNode, MapEdge } from "@/types/map";

export interface PublicMapOwner {
  id: string;
  name: string | null;
  avatarUrl: string | null;
}

export interface PublicMap {
  id: string;
  title: string;
  description?: string | null;
  isPublic: boolean;
  forkOf?: string | null;
  ownerId: string;
  owner: PublicMapOwner | null;
  nodes?: MapNode[];
  edges?: MapEdge[];
  createdAt: string;
}

export interface ExploreMap {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  forkOf: string | null;
  ownerId: string;
  owner: PublicMapOwner | null;
  _count?: { nodes?: number; collaborators?: number };
  forks: number;
  isForkedByMe: boolean;
}