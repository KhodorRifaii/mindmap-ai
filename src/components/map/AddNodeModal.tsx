"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2 } from "lucide-react";
import { useMapStore } from "@/store/mapStore";
import { v4 as uuidv4 } from "uuid";
import type { MapNode } from "@/types/map";

interface Props {
  open:   boolean;
  mapId:  string;
  onClose: () => void;
}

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
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative bg-background border border-border rounded-xl shadow-2xl w-full max-w-sm mx-4 p-5 z-50"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-sm">Add node</h3>
              <button onClick={onClose} className="p-1 rounded hover:bg-accent transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Concept label
                </label>
                <input
                  autoFocus
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. T-Cells"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Summary <span className="normal-case">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Brief description of this concept..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              {error && <p className="text-xs text-destructive">{error}</p>}

              <div className="flex gap-2 pt-1">
                <button type="button" onClick={onClose}
                  className="flex-1 rounded-md border border-input px-3 py-2 text-sm hover:bg-accent transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={saving || !label.trim()}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-md bg-primary text-primary-foreground px-3 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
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