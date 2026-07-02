"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, MessageSquare, Hash } from "lucide-react";
import { useMapStore } from "@/store/mapStore";

const border = "rgba(139,92,246,0.2)";

export default function NodeInfoPanel() {
  const { selectedNode, selectNode, toggleAiPanel } = useMapStore();

  return (
    <AnimatePresence>
      {selectedNode && (
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="absolute right-4 top-4 bottom-4 w-72 rounded-2xl flex flex-col overflow-hidden z-30"
          style={{
            background: "rgba(4,3,8,0.92)",
            border: `1px solid ${border}`,
            backdropFilter: "blur(20px)",
            boxShadow: "0 24px 60px -20px rgba(124,58,237,.5), inset 0 1px 0 rgba(255,255,255,.06)",
          }}
        >
          <div
            className="absolute left-0 top-0 h-[2px] w-full"
            style={{ background: "linear-gradient(90deg,#a78bfa,#22d3ee)", boxShadow: "0 0 12px rgba(139,92,246,.6)" }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "linear-gradient(160deg,rgba(139,92,246,.06),transparent 55%)" }}
          />

          <div className="relative flex items-center justify-between px-4 py-3.5" style={{ borderBottom: `1px solid ${border}` }}>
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

          <div className="relative flex-1 overflow-y-auto px-4 py-4">
            <p
              className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: "rgba(167,139,250,.5)" }}
            >
              Summary
            </p>
            {selectedNode.summary ? (
              <p className="text-sm leading-relaxed" style={{ color: "rgba(224,214,255,.75)" }}>
                {selectedNode.summary}
              </p>
            ) : (
              <p className="text-sm italic" style={{ color: "rgba(196,181,253,.38)" }}>
                No summary yet.
              </p>
            )}

            {selectedNode.aiGenerated && (
              <div
                className="mt-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
                style={{ background: "rgba(139,92,246,.12)", color: "rgba(196,181,253,.75)", border: "1px solid rgba(139,92,246,.18)" }}
              >
                <Sparkles className="w-3 h-3" style={{ color: "#a78bfa" }} /> AI-generated
              </div>
            )}
          </div>

          <div className="relative px-4 py-3.5 space-y-2" style={{ borderTop: `1px solid ${border}` }}>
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