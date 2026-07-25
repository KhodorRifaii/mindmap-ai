import {
  collection,
  doc,
  query,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  deleteDoc,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { ensureFirebaseAuth } from "@/lib/firebaseAuth";

const MAX_BODY = 2000;
const PAGE_SIZE = 200;

export type Comment = {
  id: string;
  mapId: string;
  nodeId: string | null;
  userId: string;
  authorName: string;
  authorAvatar: string | null;
  body: string;
  createdAt: Date | null;
};

export type CommentAuthor = {
  id: string;
  name: string;
  avatarUrl?: string | null;
};

function commentsCollection(mapId: string) {
  return collection(db, "maps", mapId, "comments");
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const maybe = value as { toDate?: () => Date };
  if (typeof maybe.toDate === "function") {
    try {
      return maybe.toDate();
    } catch {
      return null;
    }
  }
  return null;
}

export function subscribeToComments(
  mapId: string,
  onChange: (comments: Comment[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  let unsub: Unsubscribe | null = null;
  let cancelled = false;

  ensureFirebaseAuth()
    .then((user) => {
      if (cancelled) return;
      if (!user) {
        onError?.(new Error("Could not authenticate for comments."));
        return;
      }

      const q = query(
        commentsCollection(mapId),
        orderBy("createdAt", "desc"),
        limit(PAGE_SIZE),
      );

      unsub = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const rows: Comment[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              mapId,
              nodeId: data.nodeId ?? null,
              userId: String(data.userId ?? ""),
              authorName: String(data.authorName ?? "Unknown"),
              authorAvatar: data.authorAvatar ?? null,
              body: String(data.body ?? ""),
              createdAt: toDate(data.createdAt),
            };
          });
          onChange(rows);
        },
        (error) => {
          if (!cancelled) onError?.(error);
        },
      );
    })
    .catch((err) => {
      if (!cancelled) onError?.(err as Error);
    });

  return () => {
    cancelled = true;
    if (unsub) unsub();
  };
}

export async function postComment(
  mapId: string,
  author: CommentAuthor,
  body: string,
  nodeId?: string | null,
): Promise<void> {
  const trimmed = body.trim();
  if (!trimmed) throw new Error("Write something before posting.");
  if (!author.id) throw new Error("You need to be signed in to comment.");

  const user = await ensureFirebaseAuth();
  if (!user) throw new Error("Could not authenticate for comments.");

  await addDoc(commentsCollection(mapId), {
    userId: author.id,
    authorName: author.name || "Unknown",
    authorAvatar: author.avatarUrl ?? null,
    body: trimmed.slice(0, MAX_BODY),
    nodeId: nodeId ?? null,
    createdAt: serverTimestamp(),
  });
}

export async function deleteComment(
  mapId: string,
  commentId: string,
): Promise<void> {
  const user = await ensureFirebaseAuth();
  if (!user) throw new Error("Could not authenticate for comments.");

  await deleteDoc(doc(db, "maps", mapId, "comments", commentId));
}

export function timeAgo(date: Date | null): string {
  if (!date) return "just now";
  const diff = Date.now() - date.getTime();
  const min = 60000;
  const hr = 3600000;
  const day = 86400000;
  if (diff < min) return "just now";
  if (diff < hr) return `${Math.floor(diff / min)}m ago`;
  if (diff < day) return `${Math.floor(diff / hr)}h ago`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`;
  return date.toLocaleDateString();
}