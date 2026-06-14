"use client";

import { useEffect, useState, useCallback } from "react";
import {
  joinRoom,
  subscribeToRoom,
  updateCursor,
  subscribeToCursors,
  type PresenceUser,
} from "@/lib/firebase/presence";
import { randomColor } from "@/lib/utils";

export function usePresence(
  mapId:     string,
  userId:    string,
  userName:  string,
  avatarUrl: string | null
) {
  const [onlineUsers, setOnlineUsers] = useState<PresenceUser[]>([]);
  const [cursors,     setCursors]     = useState<Record<string, { x: number; y: number; z: number }>>({});
  const colorRef = useCallback(() => randomColor(), []);

  useEffect(() => {
    const leave = joinRoom(mapId, {
      userId,
      name:      userName,
      avatarUrl,
      color:     colorRef(),
    });

    const unsubPresence = subscribeToRoom(mapId, setOnlineUsers);
    const unsubCursors  = subscribeToCursors(mapId, setCursors);

    return () => {
      leave();
      unsubPresence();
      unsubCursors();
    };
  }, [mapId, userId]);

  const broadcastCursor = useCallback(
    (pos: { x: number; y: number; z: number }) => {
      updateCursor(mapId, userId, pos);
    },
    [mapId, userId]
  );

  return { onlineUsers, cursors, broadcastCursor };
}