"use client";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Atom, Loader2, Lightbulb, CheckCircle2, MessageSquare, Send, Trash2, Reply, CornerDownRight } from "lucide-react";
import { useMapStore } from "@/store/mapStore";
import { useAuthStore } from "@/store/authStore";

const ACCENT = "#7c9cff";
const ACCENT2 = "#5ce1e6";
const GRAD = "linear-gradient(120deg,#7c9cff,#5ce1e6)";
const border = "rgba(124,156,255,0.16)";
const surface = "rgba(255,255,255,.03)";

interface Explanation {
  overview: string;
  keyPoints: string[];
  examples: { title: string; detail: string }[];
  imageUrl: string | null;
}
interface CommentUser { id: string; name: string | null; email: string; avatarUrl: string | null; }
interface CommentItem {
  id: string; body: string; createdAt: string; userId: string;
  parentId: string | null; nodeId: string | null; user: CommentUser;
}

function renderInline(text: string, keyPrefix: string) {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[2] !== undefined) parts.push(<strong key={`${keyPrefix}-b-${i}`} style={{ fontWeight: 700, color: "#fff" }}>{m[2]}</strong>);
    else if (m[3] !== undefined) parts.push(<em key={`${keyPrefix}-i-${i}`}>{m[3]}</em>);
    else if (m[4] !== undefined) parts.push(<code key={`${keyPrefix}-c-${i}`} style={{ background: "rgba(124,156,255,.16)", borderRadius: 4, padding: "1px 5px", fontSize: ".85em" }}>{m[4]}</code>);
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function timeAgo(iso: string) {
  const d = Date.now() - new Date(iso).getTime();
  const mn = Math.floor(d / 60000);
  if (mn < 1) return "just now";
  if (mn < 60) return `${mn}m`;
  const h = Math.floor(mn / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function initialsOf(u: CommentUser) {
  const n = u.name ?? u.email ?? "U";
  return n.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase();
}

function NodeComments({ mapId, nodeId }: { mapId: string; nodeId: string }) {
  const { user } = useAuthStore();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState("");
  const [posting, setPosting] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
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

  const roots = comments.filter((c) => !c.parentId);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);

  const renderComment = (c: CommentItem, isReply = false) => (
    <div key={c.id} style={{ display: "flex", gap: 8, marginLeft: isReply ? 26 : 0, marginTop: 10 }}>
      {isReply && <CornerDownRight className="w-3 h-3 shrink-0 mt-2" style={{ color: "rgba(124,156,255,.4)" }} />}
      <div
        className="shrink-0 flex items-center justify-center rounded-full text-[9px] font-bold overflow-hidden"
        style={{ width: 24, height: 24, background: GRAD, color: "#0a0c16" }}
      >
        {c.user.avatarUrl
          ? <img src={c.user.avatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : initialsOf(c.user)}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span className="text-[11px] font-semibold truncate" style={{ color: "#f2f4ff" }}>
            {c.user.name ?? c.user.email}
          </span>
          <span className="text-[10px]" style={{ color: "rgba(180,190,240,.4)" }}>{timeAgo(c.createdAt)}</span>
        </div>
        <p className="text-xs mt-0.5 leading-relaxed break-words" style={{ color: "rgba(210,215,240,.78)" }}>{c.body}</p>
        <div style={{ display: "flex", gap: 10, marginTop: 3 }}>
          {!isReply && (
            <button
              onClick={() => { setReplyTo(replyTo === c.id ? null : c.id); setReplyText(""); }}
              className="inline-flex items-center gap-1 text-[10px]"
              style={{ color: "rgba(180,190,240,.5)", background: "none", border: "none", cursor: "pointer" }}
            >
              <Reply className="w-2.5 h-2.5" /> Reply
            </button>
          )}
          {user?.id === c.userId && (
            <button
              onClick={() => remove(c.id)}
              className="inline-flex items-center gap-1 text-[10px]"
              style={{ color: "rgba(251,113,133,.6)", background: "none", border: "none", cursor: "pointer" }}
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
              className="flex-1 text-xs rounded-lg px-2.5 py-1.5 outline-none focus:border-transparent"
              style={{ background: surface, border: `1px solid ${border}`, color: "#f2f4ff" }}
            />
            <button
              onClick={() => post(replyText, c.id)}
              disabled={posting || !replyText.trim()}
              className="shrink-0 rounded-lg px-2 flex items-center justify-center"
              style={{ background: GRAD, color: "#0a0c16", opacity: (posting || !replyText.trim()) ? .4 : 1 }}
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
      <p className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "rgba(124,156,255,.6)" }}>
        <MessageSquare className="w-3 h-3" /> Discussion {comments.length > 0 && `· ${comments.length}`}
      </p>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") post(input, null); }}
          placeholder="Add a comment…"
          className="flex-1 text-xs rounded-lg px-3 py-2 outline-none"
          style={{ background: surface, border: `1px solid ${border}`, color: "#f2f4ff" }}
        />
        <button
          onClick={() => post(input, null)}
          disabled={posting || !input.trim()}
          className="shrink-0 rounded-lg px-2.5 flex items-center justify-center"
          style={{ background: GRAD, color: "#0a0c16", opacity: (posting || !input.trim()) ? .4 : 1 }}
        >
          {posting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
        </button>
      </div>
      {loading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="w-4 h-4 animate-spin" style={{ color: "rgba(124,156,255,.5)" }} />
        </div>
      ) : roots.length === 0 ? (
        <p className="text-[11px] text-center py-4" style={{ color: "rgba(180,190,240,.35)" }}>
          No comments yet. Start the discussion.
        </p>
      ) : (
        <div>{roots.map((c) => renderComment(c))}</div>
      )}
    </div>
  );
}

export default function NodeInfoPanel() {
  const { selectedNode, selectNode, toggleAiPanel, activeMap } = useMapStore();
  const [data, setData] = useState<Explanation | null>(null);
  const [loading, setLoading] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const nodeColor = selectedNode?.color || ACCENT;

  useEffect(() => {
    if (!selectedNode) { setData(null); return; }
    let cancelled = false;
    setData(null);
    setImgFailed(false);
    setLoading(true);
    fetch("/api/ai/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: selectedNode.label,
        summary: selectedNode.summary,
        mapTitle: activeMap?.title,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled && d) setData(d); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [selectedNode, activeMap?.title]);

  return (
    <AnimatePresence>
      {selectedNode && (
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="absolute right-4 top-4 bottom-4 w-80 rounded-2xl flex flex-col overflow-hidden z-30"
          style={{
            background: "linear-gradient(180deg, rgba(18,22,38,.94), rgba(8,10,20,.94))",
            border: `1px solid ${border}`,
            backdropFilter: "blur(24px)",
            boxShadow: "0 30px 70px -24px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.05)",
          }}
        >
          <div
            className="absolute left-0 top-0 h-[2px] w-full z-10"
            style={{ background: `linear-gradient(90deg, ${nodeColor}, ${ACCENT2})`, boxShadow: `0 0 12px ${nodeColor}66` }}
          />

          <div className="relative flex items-center justify-between px-4 py-3.5 shrink-0" style={{ borderBottom: `1px solid ${border}` }}>
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: `radial-gradient(circle at 38% 32%, #ffffff, ${nodeColor} 65%, #1b2140)`,
                  boxShadow: `0 0 16px -4px ${nodeColor}, inset 0 -2px 4px rgba(0,0,0,.35), inset 0 2px 3px rgba(255,255,255,.5)`,
                }}
              >
                <Atom className="w-3.5 h-3.5" style={{ color: "rgba(10,12,22,.85)" }} />
              </span>
              <h3 className="font-semibold text-sm truncate tracking-tight" style={{ color: "#f2f4ff" }}>
                {selectedNode.label}
              </h3>
            </div>
            <button
              onClick={() => selectNode(null)}
              aria-label="Close"
              className="ml-2 flex h-7 w-7 items-center justify-center rounded-lg transition-colors shrink-0"
              style={{ color: "rgba(180,190,240,.6)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(124,156,255,.12)"; e.currentTarget.style.color = "#c7d0f5"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(180,190,240,.6)"; }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative flex-1 overflow-y-auto">
            {data?.imageUrl && !imgFailed && (
              <div className="relative h-36 w-full overflow-hidden" style={{ borderBottom: `1px solid ${border}` }}>
                <img
                  src={data.imageUrl}
                  alt={selectedNode.label}
                  className="h-full w-full object-cover"
                  onError={() => setImgFailed(true)}
                />
                <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 40%, rgba(8,10,20,.95))" }} />
              </div>
            )}
            <div className="px-4 py-4">
              {loading && (
                <div className="flex items-center gap-2 py-6 justify-center">
                  <Loader2 className="w-4 h-4 animate-spin" style={{ color: nodeColor }} />
                  <span className="text-xs" style={{ color: "rgba(180,190,240,.6)" }}>Generating explanation…</span>
                </div>
              )}
              {!loading && (
                <>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "rgba(124,156,255,.6)" }}>
                    Overview
                  </p>
                  <p className="text-sm leading-relaxed" style={{ color: "rgba(210,215,240,.82)" }}>
                    {data?.overview ? renderInline(data.overview, "ov") : (selectedNode.summary || "No summary yet.")}
                  </p>

                  {data?.keyPoints && data.keyPoints.length > 0 && (
                    <div className="mt-5">
                      <p className="mb-2.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "rgba(124,156,255,.6)" }}>
                        <CheckCircle2 className="w-3 h-3" /> Key points
                      </p>
                      <ul className="space-y-2">
                        {data.keyPoints.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs leading-relaxed" style={{ color: "rgba(210,215,240,.76)" }}>
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #fff, ${nodeColor})`, boxShadow: `0 0 6px ${nodeColor}88` }} />
                            <span>{renderInline(pt, `kp-${i}`)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {data?.examples && data.examples.length > 0 && (
                    <div className="mt-5">
                      <p className="mb-2.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "rgba(124,156,255,.6)" }}>
                        <Lightbulb className="w-3 h-3" /> Examples
                      </p>
                      <div className="space-y-2">
                        {data.examples.map((ex, i) => (
                          <div
                            key={i}
                            className="rounded-xl px-3 py-2.5"
                            style={{ background: "rgba(124,156,255,.06)", border: "1px solid rgba(124,156,255,.12)" }}
                          >
                            <p className="text-xs font-semibold" style={{ color: "#f2f4ff" }}>{renderInline(ex.title, `ext-${i}`)}</p>
                            <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: "rgba(180,190,240,.65)" }}>{renderInline(ex.detail, `exd-${i}`)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedNode.aiGenerated && (
                    <div
                      className="mt-5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
                      style={{ background: `${nodeColor}1f`, color: nodeColor, border: `1px solid ${nodeColor}33` }}
                    >
                      <Sparkles className="w-3 h-3" /> AI generated
                    </div>
                  )}

                  {activeMap && <NodeComments mapId={activeMap.id} nodeId={selectedNode.id} />}
                </>
              )}
            </div>
          </div>

          <div className="relative px-4 py-3.5 shrink-0" style={{ borderTop: `1px solid ${border}` }}>
            <button
              onClick={toggleAiPanel}
              className="group w-full flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-[filter]"
              style={{ background: `linear-gradient(120deg, ${nodeColor}, ${ACCENT2})`, color: "#0a0c16", boxShadow: `0 0 24px -6px ${nodeColor}99` }}
              onMouseEnter={(e) => (e.currentTarget.style.filter = "brightness(1.08)")}
              onMouseLeave={(e) => (e.currentTarget.style.filter = "brightness(1)")}
            >
              <Sparkles className="w-3.5 h-3.5 transition-transform group-hover:rotate-12" /> Ask AI about this node
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}