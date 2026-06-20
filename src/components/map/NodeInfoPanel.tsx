"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, MessageSquare } from "lucide-react";
import { useMapStore } from "@/store/mapStore";

const border = "rgba(139,92,246,0.18)";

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
          className="absolute right-4 top-4 bottom-4 w-72 rounded-xl flex flex-col overflow-hidden z-30"
          style={{ background: "rgba(5,4,16,0.85)", border: `1px solid ${border}`, backdropFilter: "blur(16px)", boxShadow: "0 20px 50px -20px rgba(124,58,237,.35)" }}
        >
          <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${border}` }}>
            <h3 className="font-semibold text-sm truncate flex-1" style={{ color: "#f0ebff" }}>{selectedNode.label}</h3>
            <button onClick={() => selectNode(null)}
              className="ml-2 p-1 rounded-md transition-colors shrink-0"
              style={{ color: "rgba(196,181,253,.6)" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.12)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {selectedNode.summary ? (
              <p className="text-sm leading-relaxed" style={{ color: "rgba(196,181,253,.7)" }}>{selectedNode.summary}</p>
            ) : (
              <p className="text-sm italic" style={{ color: "rgba(196,181,253,.4)" }}>No summary yet.</p>
            )}
            {selectedNode.aiGenerated && (
              <div className="mt-3 flex items-center gap-1.5 text-xs" style={{ color: "rgba(167,139,250,.6)" }}>
                <Sparkles className="w-3 h-3" /> AI-generated node
              </div>
            )}
          </div>

          <div className="px-4 py-3 space-y-2" style={{ borderTop: `1px solid ${border}` }}>
            <button
              onClick={toggleAiPanel}
              className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-opacity"
              style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118" }}
            >
              <Sparkles className="w-3.5 h-3.5" /> Ask AI about this node
            </button>
            <button
              className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
              style={{ color: "rgba(196,181,253,.6)", background: "rgba(255,255,255,.03)", border: `1px solid ${border}` }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(139,92,246,.35)")}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = border)}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Add comment
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}