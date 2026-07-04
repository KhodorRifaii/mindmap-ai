"use client";

import { useState, useEffect, useCallback } from "react";
import { Send, Trash2, Reply, Loader2, MessageSquare, CornerDownRight } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

interface CommentUser { id: string; fullName: string | null; email: string; avatarUrl: string | null; }
interface CommentItem {
  id: string; body: string; createdAt: string; userId: string;
  parentId: string | null; nodeId: string | null; user: CommentUser;
}

interface Props { mapId: string; nodeId: string; }

const border = "rgba(139,92,246,.16)";

function timeAgo(iso: string) {
  const d = Date.now() - new Date(iso).getTime();
  const m = Math.floor(d / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function initials(u: CommentUser) {
  const n = u.fullName ?? u.email ?? "U";
  return n.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase();
}

export default function NodeComments({ mapId, nodeId }: Props) {
  const { user } = useAuthStore();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [input,    setInput]    = useState("");
  const [posting,  setPosting]  = useState(false);
  const [replyTo,  setReplyTo]  = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/comments?mapId=${mapId}&nodeId=${nodeId}`);
      if (res.ok) {
        const d = await res.json();
        setComments(d.comments ?? []);
      }
    } catch {}
    setLoading(false);
  }, [mapId, nodeId]);

  useEffect(() => { load(); }, [load]);

  const post = async (body: string, parentId: string | null) => {
    if (!body.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mapId, nodeId, parentId, body }),
      });
      if (res.ok) {
        const d = await res.json();
        setComments((prev) => [...prev, d.comment]);
        setInput("");
        setReplyText("");
        setReplyTo(null);
      }
    } catch {}
    setPosting(false);
  };

  const remove = async (id: string) => {
    setComments((prev) => prev.filter((c) => c.id !== id && c.parentId !== id));
    try { await fetch(`/api/comments/${id}`, { method: "DELETE" }); } catch { load(); }
  };

  const roots   = comments.filter((c) => !c.parentId);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);

  const renderComment = (c: CommentItem, isReply = false) => (
    <div key={c.id} style={{ display: "flex", gap: 8, marginLeft: isReply ? 26 : 0, marginTop: 10 }}>
      {isReply && <CornerDownRight className="w-3 h-3 shrink-0 mt-2" style={{ color: "rgba(139,92,246,.4)" }} />}
      <div
        className="shrink-0 flex items-center justify-center rounded-full text-[9px] font-bold"
        style={{ width: 24, height: 24, background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118" }}
      >
        {c.user.avatarUrl
          ? <img src={c.user.avatarUrl} alt="" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
          : initials(c.user)}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span className="text-[11px] font-semibold truncate" style={{ color: "#f0ebff" }}>
            {c.user.fullName ?? c.user.email}
          </span>
          <span className="text-[10px]" style={{ color: "rgba(196,181,253,.4)" }}>{timeAgo(c.createdAt)}</span>
        </div>
        <p className="text-xs mt-0.5 leading-relaxed break-words" style={{ color: "rgba(224,214,255,.75)" }}>{c.body}</p>
        <div style={{ display: "flex", gap: 10, marginTop: 3 }}>
          {!isReply && (
            <button
              onClick={() => { setReplyTo(replyTo === c.id ? null : c.id); setReplyText(""); }}
              className="inline-flex items-center gap-1 text-[10px]"
              style={{ color: "rgba(196,181,253,.5)", background: "none", border: "none", cursor: "pointer" }}
            >
              <Reply className="w-2.5 h-2.5" /> Reply
            </button>
          )}
          {user?.id === c.userId && (
            <button
              onClick={() => remove(c.id)}
              className="inline-flex items-center gap-1 text-[10px]"
              style={{ color: "rgba(248,113,113,.6)", background: "none", border: "none", cursor: "pointer" }}
            >
              <Trash2 className="w-2.5 h-2.5" /> Delete
            </button>
          )}
        </div>

        {replyTo === c.id && (
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <input
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") post(replyText, c.id); }}
              placeholder="Reply…"
              autoFocus
              className="flex-1 text-xs rounded-lg px-2.5 py-1.5 outline-none"
              style={{ background: "rgba(255,255,255,.03)", border: `1px solid ${border}`, color: "#f0ebff" }}
            />
            <button
              onClick={() => post(replyText, c.id)}
              disabled={posting || !replyText.trim()}
              className="shrink-0 rounded-lg px-2 flex items-center justify-center"
              style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", opacity: (posting || !replyText.trim()) ? .4 : 1 }}
            >
              <Send className="w-3 h-3" />
            </button>
          </div>
        )}

        {repliesOf(c.id).map((r) => renderComment(r, true))}
      </div>
    </div>
  );

  return (
    <div className="mt-5 pt-4" style={{ borderTop: `1px solid ${border}` }}>
      <p className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: "rgba(167,139,250,.5)" }}>
        <MessageSquare className="w-3 h-3" /> Comments {roots.length > 0 && `(${comments.length})`}
      </p>

      <div style={{ display: "flex", gap: 6 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") post(input, null); }}
          placeholder="Add a comment…"
          className="flex-1 text-xs rounded-lg px-3 py-2 outline-none"
          style={{ background: "rgba(255,255,255,.03)", border: `1px solid ${border}`, color: "#f0ebff" }}
        />
        <button
          onClick={() => post(input, null)}
          disabled={posting || !input.trim()}
          className="shrink-0 rounded-lg px-2.5 flex items-center justify-center"
          style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", opacity: (posting || !input.trim()) ? .4 : 1 }}
        >
          {posting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="w-4 h-4 animate-spin" style={{ color: "rgba(167,139,250,.5)" }} />
        </div>
      ) : roots.length === 0 ? (
        <p className="text-[11px] text-center py-4" style={{ color: "rgba(196,181,253,.35)" }}>
          No comments yet. Start the discussion.
        </p>
      ) : (
        <div>{roots.map((c) => renderComment(c))}</div>
      )}
    </div>
  );
}