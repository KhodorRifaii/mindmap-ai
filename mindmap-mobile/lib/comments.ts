import { apiFetch } from "@/lib/api";

const MAX_BODY = 2000;
const POLL_MS = 4000;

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

export type Unsubscribe = () => void;

function mapRow(c: any, mapId: string): Comment {
  return {
    id: c.id,
    mapId,
    nodeId: c.nodeId ?? null,
    userId: c.userId ?? c.user?.id ?? "",
    authorName: c.user?.name ?? c.user?.email ?? "Unknown",
    authorAvatar: c.user?.avatarUrl ?? null,
    body: String(c.body ?? ""),
    createdAt: c.createdAt ? new Date(c.createdAt) : null,
  };
}

async function fetchComments(mapId: string): Promise<Comment[]> {
  const { comments } = await apiFetch<{ comments: any[] }>(
    `/api/comments?mapId=${encodeURIComponent(mapId)}`,
  );
  return (comments ?? []).map((c) => mapRow(c, mapId)).reverse();
}

export function subscribeToComments(
  mapId: string,
  onChange: (comments: Comment[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  let active = true;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const tick = async () => {
    try {
      const rows = await fetchComments(mapId);
      if (active) onChange(rows);
    } catch (err) {
      if (active && onError) onError(err as Error);
    } finally {
      if (active) timer = setTimeout(tick, POLL_MS);
    }
  };

  tick();

  return () => {
    active = false;
    if (timer) clearTimeout(timer);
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

  await apiFetch("/api/comments", {
    method: "POST",
    body: JSON.stringify({
      mapId,
      nodeId: nodeId ?? null,
      body: trimmed.slice(0, MAX_BODY),
    }),
  });
}

export async function deleteComment(
  mapId: string,
  commentId: string,
): Promise<void> {
  await apiFetch(`/api/comments/${commentId}`, { method: "DELETE" });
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