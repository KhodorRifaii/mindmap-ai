"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, MessageSquare, Hash, Loader2, Lightbulb, CheckCircle2, ImageOff } from "lucide-react";
import { useMapStore } from "@/store/mapStore";

const border = "rgba(139,92,246,0.2)";

function renderInline(text: string) {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[2] !== undefined) parts.push(<strong key={i} style={{ fontWeight: 700, color: "#fff" }}>{m[2]}</strong>);
    else if (m[3] !== undefined) parts.push(<em key={i}>{m[3]}</em>);
    else if (m[4] !== undefined) parts.push(<code key={i} style={{ background: "rgba(139,92,246,.18)", borderRadius: 4, padding: "1px 5px", fontSize: ".85em" }}>{m[4]}</code>);
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

interface Explanation {
  overview: string;
  keyPoints: string[];
  examples: { title: string; detail: string }[];
  imageUrl: string | null;
}

export default function NodeInfoPanel() {
  const { selectedNode, selectNode, toggleAiPanel, activeMap } = useMapStore();
  const [data, setData] = useState<Explanation | null>(null);
  const [loading, setLoading] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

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
            background: "rgba(4,3,8,0.92)",
            border: `1px solid ${border}`,
            backdropFilter: "blur(20px)",
            boxShadow: "0 24px 60px -20px rgba(124,58,237,.5), inset 0 1px 0 rgba(255,255,255,.06)",
          }}
        >
          <div
            className="absolute left-0 top-0 h-[2px] w-full z-10"
            style={{ background: "linear-gradient(90deg,#a78bfa,#22d3ee)", boxShadow: "0 0 12px rgba(139,92,246,.6)" }}
          />

          <div className="relative flex items-center justify-between px-4 py-3.5 shrink-0" style={{ borderBottom: `1px solid ${border}` }}>
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                style={{ background: "rgba(139,92,246,.16)", border: "1px solid rgba(139,92,246,.2)" }}
              >
                <Hash className="w-3 h-3" style={{ color: "#a78bfa" }} />
              </span>
              <h3 className="font-semibold text-sm truncate" style={{ color: "#f0ebff" }}>
                {selectedNode.label}
              </h3>
            </div>
            <button
              onClick={() => selectNode(null)}
              aria-label="Close"
              className="ml-2 flex h-7 w-7 items-center justify-center rounded-lg transition-colors shrink-0"
              style={{ color: "rgba(196,181,253,.6)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(139,92,246,.14)"; e.currentTarget.style.color = "#c4b5fd"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.6)"; }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative flex-1 overflow-y-auto">
            {/* image */}
            {data?.imageUrl && !imgFailed && (
              <div className="relative h-36 w-full overflow-hidden" style={{ borderBottom: `1px solid ${border}` }}>
                <img
                  src={data.imageUrl}
                  alt={selectedNode.label}
                  className="h-full w-full object-cover"
                  onError={() => setImgFailed(true)}
                />
                <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 40%, rgba(4,3,8,.9))" }} />
              </div>
            )}

            <div className="px-4 py-4">
              {loading && (
                <div className="flex items-center gap-2 py-6 justify-center">
                  <Loader2 className="w-4 h-4 animate-spin" style={{ color: "rgba(167,139,250,.7)" }} />
                  <span className="text-xs" style={{ color: "rgba(196,181,253,.55)" }}>Generating explanation…</span>
                </div>
              )}

              {!loading && (
                <>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: "rgba(167,139,250,.5)" }}>
                    Overview
                  </p>
                  <p className="text-sm leading-relaxed" style={{ color: "rgba(224,214,255,.78)" }}>
                    {data?.overview ? renderInline(data.overview) : (selectedNode.summary || "No summary yet.")}
                  </p>

                  {data?.keyPoints && data.keyPoints.length > 0 && (
                    <div className="mt-5">
                      <p className="mb-2.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: "rgba(167,139,250,.5)" }}>
                        <CheckCircle2 className="w-3 h-3" /> Key points
                      </p>
                      <ul className="space-y-2">
                        {data.keyPoints.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs leading-relaxed" style={{ color: "rgba(224,214,255,.72)" }}>
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full" style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)" }} />
                            <span>{renderInline(pt)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {data?.examples && data.examples.length > 0 && (
                    <div className="mt-5">
                      <p className="mb-2.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: "rgba(167,139,250,.5)" }}>
                        <Lightbulb className="w-3 h-3" /> Examples
                      </p>
                      <div className="space-y-2">
                        {data.examples.map((ex, i) => (
                          <div
                            key={i}
                            className="rounded-lg px-3 py-2"
                            style={{ background: "rgba(139,92,246,.08)", border: "1px solid rgba(139,92,246,.14)" }}
                          >
                            <p className="text-xs font-semibold" style={{ color: "#f0ebff" }}>{renderInline(ex.title)}</p>
                            <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: "rgba(196,181,253,.6)" }}>{renderInline(ex.detail)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedNode.aiGenerated && (
                    <div
                      className="mt-5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
                      style={{ background: "rgba(139,92,246,.12)", color: "rgba(196,181,253,.75)", border: "1px solid rgba(139,92,246,.18)" }}
                    >
                      <Sparkles className="w-3 h-3" style={{ color: "#a78bfa" }} /> AI-generated
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="relative px-4 py-3.5 space-y-2 shrink-0" style={{ borderTop: `1px solid ${border}` }}>
            <button
              onClick={toggleAiPanel}
              className="group w-full flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-[filter]"
              style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", boxShadow: "0 0 24px -6px rgba(167,139,250,.6)" }}
              onMouseEnter={(e) => (e.currentTarget.style.filter = "brightness(1.08)")}
              onMouseLeave={(e) => (e.currentTarget.style.filter = "brightness(1)")}
            >
              <Sparkles className="w-3.5 h-3.5 transition-transform group-hover:rotate-12" /> Ask AI about this node
            </button>
            <button
              className="w-full flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors"
              style={{ color: "rgba(196,181,253,.65)", background: "rgba(255,255,255,.04)", border: `1px solid ${border}` }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.4)"; e.currentTarget.style.color = "#c4b5fd"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.color = "rgba(196,181,253,.65)"; }}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Add comment
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}