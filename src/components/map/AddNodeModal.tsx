"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2 } from "lucide-react";
import { useMapStore } from "@/store/mapStore";
import type { MapNode } from "@/types/map";

interface Props {
  open: boolean;
  mapId: string;
  onClose: () => void;
}

const border = "rgba(139,92,246,0.18)";
const fieldStyle: React.CSSProperties = {
  width: "100%", borderRadius: 10, border: `1px solid ${border}`, background: "rgba(255,255,255,.03)",
  padding: ".55rem .75rem", fontSize: ".85rem", color: "#f0ebff", outline: "none",
};
const labelStyle: React.CSSProperties = {
  fontSize: ".7rem", fontWeight: 500, color: "rgba(167,139,250,.6)", textTransform: "uppercase", letterSpacing: ".06em",
};
const focus = {
  onFocus: (e: React.FocusEvent<any>) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.5)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(139,92,246,.12)"; },
  onBlur:  (e: React.FocusEvent<any>) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; },
};

export default function AddNodeModal({ open, mapId, onClose }: Props) {
  const { addNode, nodes } = useMapStore();
  const [label,   setLabel]   = useState("");
  const [summary, setSummary] = useState("");
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    setSaving(true);
    setError(null);

    const angle = (nodes.length / Math.max(1, nodes.length)) * Math.PI * 2;
    const radius = Math.max(6, nodes.length * 1.5);
    const position = {
      positionX: Math.cos(angle) * radius,
      positionY: Math.sin(angle) * radius,
      positionZ: (Math.random() - 0.5) * 4,
    };

    try {
      const res  = await fetch("/api/nodes", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ mapId, label: label.trim(), summary: summary.trim(), ...position }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      addNode(data.node as MapNode);
      setLabel("");
      setSummary("");
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-40 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0"
            style={{ background: "rgba(5,4,16,.6)", backdropFilter: "blur(6px)" }}
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative rounded-2xl w-full max-w-sm mx-4 p-5 z-50"
            style={{ background: "rgba(10,5,24,0.95)", border: `1px solid ${border}`, boxShadow: "0 30px 60px -20px rgba(124,58,237,.4)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-sm" style={{ color: "#f0ebff" }}>Add node</h3>
              <button onClick={onClose} className="p-1 rounded-md transition-colors" style={{ color: "rgba(196,181,253,.6)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.12)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <label style={labelStyle}>Concept label</label>
                <input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. T-Cells" style={fieldStyle} {...focus} />
              </div>
              <div className="space-y-1.5">
                <label style={labelStyle}>Summary <span style={{ textTransform: "none" }}>(optional)</span></label>
                <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Brief description of this concept..." style={{ ...fieldStyle, resize: "none" }} {...focus} />
              </div>

              {error && <p className="text-xs" style={{ color: "#f87171" }}>{error}</p>}

              <div className="flex gap-2 pt-1">
                <button type="button" onClick={onClose}
                  className="flex-1 rounded-lg px-3 py-2 text-sm transition-colors"
                  style={{ color: "rgba(196,181,253,.6)", background: "rgba(255,255,255,.03)", border: `1px solid ${border}` }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving || !label.trim()}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold"
                  style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", opacity: (saving || !label.trim()) ? .5 : 1 }}>
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Add node
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}