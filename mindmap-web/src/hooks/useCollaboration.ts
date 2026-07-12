"use client";

import { useEffect, useRef, useCallback } from "react";
import { rtdb } from "@/lib/firebase/client";
import {
  ref, set, onValue, off, push, serverTimestamp, onDisconnect,
} from "firebase/database";
import { useMapStore } from "@/store/mapStore";
import type { MapNode } from "@/types/map";

interface RemoteNodeUpdate {
  nodeId:    string;
  userId:    string;
  positionX: number;
  positionY: number;
  positionZ: number;
  updatedAt: number;
}

export function useCollaboration(mapId: string, userId: string) {
  const { updateNode, nodes } = useMapStore();
  const channelRef = useRef(`collab/${mapId}`);

  const broadcastNodeMove = useCallback((node: MapNode) => {
    const updateRef = ref(rtdb, `${channelRef.current}/nodes/${node.id}`);
    set(updateRef, {
      nodeId:    node.id,
      userId,
      positionX: node.positionX,
      positionY: node.positionY,
      positionZ: node.positionZ,
      updatedAt: Date.now(),
    } as RemoteNodeUpdate);
  }, [userId]);

  useEffect(() => {
    const nodesRef = ref(rtdb, `${channelRef.current}/nodes`);

    onValue(nodesRef, (snapshot) => {
      const data = snapshot.val() as Record<string, RemoteNodeUpdate> | null;
      if (!data) return;

      Object.values(data).forEach((update) => {
        if (update.userId === userId) return;
        updateNode(update.nodeId, {
          positionX: update.positionX,
          positionY: update.positionY,
          positionZ: update.positionZ,
        });
      });
    });

    return () => off(nodesRef);
  }, [mapId, userId, updateNode]);

  const broadcastNodeEdit = useCallback((nodeId: string, label: string, summary?: string) => {
    const editRef = ref(rtdb, `${channelRef.current}/edits/${nodeId}`);
    set(editRef, { nodeId, userId, label, summary, updatedAt: Date.now() });
  }, [userId]);

  useEffect(() => {
    const editsRef = ref(rtdb, `${channelRef.current}/edits`);

    onValue(editsRef, (snapshot) => {
      const data = snapshot.val() as Record<string, any> | null;
      if (!data) return;
      Object.values(data).forEach((edit) => {
        if (edit.userId === userId) return;
        updateNode(edit.nodeId, { label: edit.label, summary: edit.summary });
      });
    });

    return () => off(editsRef);
  }, [mapId, userId, updateNode]);

  useEffect(() => {
    const userRef = ref(rtdb, `${channelRef.current}/active/${userId}`);
    set(userRef, { userId, joinedAt: Date.now() });
    onDisconnect(userRef).remove();

    return () => { set(userRef, null); };
  }, [mapId, userId]);

  return { broadcastNodeMove, broadcastNodeEdit };
}