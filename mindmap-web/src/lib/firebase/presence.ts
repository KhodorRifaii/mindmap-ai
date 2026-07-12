import { rtdb } from "./client";
import {
  ref,
  set,
  onDisconnect,
  serverTimestamp,
  onValue,
  off,
} from "firebase/database";
 
export interface PresenceUser {
  userId:    string;
  name:      string;
  avatarUrl: string | null;
  color:     string;
  onlineAt:  number;
}
 
export function joinRoom(
  mapId:  string,
  user:   Omit<PresenceUser, "onlineAt">
) {
  const presenceRef = ref(rtdb, `presence/${mapId}/${user.userId}`);
 
  const data: PresenceUser = {
    ...user,
    onlineAt: Date.now(),
  };
 
  set(presenceRef, data);
 
  onDisconnect(presenceRef).remove();
 
  return () => {
    set(presenceRef, null);
  };
}
 
export function subscribeToRoom(
  mapId:    string,
  callback: (users: PresenceUser[]) => void
) {
  const roomRef = ref(rtdb, `presence/${mapId}`);
 
  onValue(roomRef, (snapshot) => {
    const data = snapshot.val();
    if (!data) return callback([]);
    callback(Object.values(data) as PresenceUser[]);
  });
 
  return () => off(roomRef);
}
 
export function updateCursor(
  mapId:  string,
  userId: string,
  pos:    { x: number; y: number; z: number }
) {
  const cursorRef = ref(rtdb, `cursors/${mapId}/${userId}`);
  set(cursorRef, { ...pos, updatedAt: serverTimestamp() });
}
 
export function subscribeToCursors(
  mapId:    string,
  callback: (cursors: Record<string, { x: number; y: number; z: number }>) => void
) {
  const cursorsRef = ref(rtdb, `cursors/${mapId}`);
 
  onValue(cursorsRef, (snapshot) => {
    callback(snapshot.val() ?? {});
  });
 
  return () => off(cursorsRef);
}
