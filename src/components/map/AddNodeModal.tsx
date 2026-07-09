"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Plus, Loader2, Circle } from "lucide-react";
import { useMapStore } from "@/store/mapStore";

interface Props {
  open: boolean;
  mapId: string;
  onClose: () => void;
}

const border = "rgba(139,92,246,0.2)";

const COLORS = [
  { hex: "#a78bfa", name: "Violet" },
  { hex: "#22d3ee", name: "Cyan" },
  { hex: "#34d399", name: "Emerald" },
  { hex: "#fbbf24", name: "Amber" },
  { hex: "#fb7185", name: "Rose" },
  { hex: "#38bdf8", name: "Sky" },
];

export default function AddNodeModal({ open, mapId, onClose }: Props) {
  const { addNode } = useMapStore();
  const [label, setLabel] = useState("");
  const [summary, setSummary] = useState("");
  const [color, setColor] = useState(COLORS[0].hex);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setLabel("");
      setSummary("");
      setColor(COLORS[0].hex);
      setError(null);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const submit = async () => {
    if (!label.trim()) { setError("Give the node a label."); inputRef.current?.focus(); return; }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/nodes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mapId,
          label: label.trim(),
          summary: summary.trim() || undefined,
          color,
          positionX: (Math.random() - 0.5) * 20,
          positionY: (Math.random() - 0.5) * 20,
          positionZ: (Math.random() - 0.5) * 20,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const msg =
          typeof data.error === "string"
            ? data.error
            : res.status === 403
            ? "You don't have edit access to this map."
            : "Couldn't add the node. Try again.";
        throw new Error(msg);
      }
      const data = await res.json();
      if (data.node) addNode(data.node);
      onClose();
    } catch (e: any) {
      setError(e?.message ?? "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStyle: React.CSSProperties = {
    width: "100%", borderRadius: 12, border: `1px solid ${border}`,
    background: "rgba(255,255,255,.04)", padding: ".7rem .9rem",
    fontSize: ".9rem", color: "#f0ebff", outline: "none", transition: "all .2s",
  };
  const focusProps = {
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      e.currentTarget.style.borderColor = "rgba(139,92,246,.5)";
      e.currentTarget.style.background = "rgba(139,92,246,.06)";
      e.currentTarget.style.boxShadow = "0 0 0 3px rgba(139,92,246,.12)";
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      e.currentTarget.style.borderColor = border;
      e.currentTarget.style.background = "rgba(255,255,255,.04)";
      e.currentTarget.style.boxShadow = "none";
    },
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(4,3,8,0.72)", backdropFilter: "blur(6px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-2xl"
            style={{
              background: "rgba(8,5,18,0.9)",
              border: `1px solid ${border}`,
              backdropFilter: "blur(24px)",
              boxShadow: "0 40px 100px -30px rgba(124,58,237,.6), inset 0 1px 0 rgba(255,255,255,.07)",
            }}
          >
            <div className="absolute left-0 top-0 h-[2px] w-full" style={{ background: `linear-gradient(90deg, ${color}, #22d3ee)`, boxShadow: `0 0 14px ${color}99`, transition: "background .3s" }} />
            <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(139,92,246,.1), transparent 70%)" }} />

            <div className="relative flex items-center justify-between px-6 pt-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: color, transition: "background .3s", boxShadow: `0 0 18px -4px ${color}` }}>
                  <Plus className="w-4 h-4" style={{ color: "#0a0118" }} />
                </span>
                <h2 className="text-base font-bold" style={{ color: "#f4f0ff" }}>Add a node</h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
                style={{ color: "rgba(196,181,253,.6)" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(139,92,246,.14)"; e.currentTarget.style.color = "#c4b5fd"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.6)"; }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative px-6 pb-6 pt-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[.78rem] font-medium" style={{ color: "rgba(196,181,253,.6)" }}>Label</label>
                <input
                  ref={inputRef}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
                  placeholder="e.g. Photosynthesis"
                  style={fieldStyle}
                  {...focusProps}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[.78rem] font-medium" style={{ color: "rgba(196,181,253,.6)" }}>
                  Summary <span style={{ color: "rgba(196,181,253,.3)" }}>(optional)</span>
                </label>
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="A short description of this concept…"
                  rows={3}
                  style={{ ...fieldStyle, resize: "none" }}
                  {...focusProps}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[.78rem] font-medium" style={{ color: "rgba(196,181,253,.6)" }}>Color</label>
                <div className="flex gap-2.5">
                  {COLORS.map((c) => {
                    const active = color === c.hex;
                    return (
                      <button
                        key={c.hex}
                        onClick={() => setColor(c.hex)}
                        title={c.name}
                        aria-label={c.name}
                        className="relative flex h-8 w-8 items-center justify-center rounded-full transition-transform"
                        style={{ background: c.hex, transform: active ? "scale(1.15)" : "scale(1)", boxShadow: active ? `0 0 14px -2px ${c.hex}` : "none" }}
                        onMouseEnter={(e) => { if (!active) e.currentTarget.style.transform = "scale(1.1)"; }}
                        onMouseLeave={(e) => { if (!active) e.currentTarget.style.transform = "scale(1)"; }}
                      >
                        {active && <Circle className="w-2.5 h-2.5" style={{ fill: "#0a0118", color: "#0a0118" }} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="rounded-xl px-3.5 py-2.5 text-[.8rem]" style={{ background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.22)", color: "#f87171" }}>
                  {error}
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={onClose}
                  className="flex-1 rounded-xl px-4 py-2.5 text-[.85rem] font-semibold transition-colors"
                  style={{ color: "rgba(196,181,253,.6)", background: "rgba(255,255,255,.04)", border: `1px solid ${border}` }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(139,92,246,.35)")}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = border)}
                >
                  Cancel
                </button>
                <button
                  onClick={submit}
                  disabled={submitting}
                  className="group flex flex-[1.4] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[.85rem] font-bold transition-[filter]"
                  style={{ color: "#0a0118", background: "linear-gradient(120deg,#a78bfa,#22d3ee)", boxShadow: "0 0 28px -6px rgba(167,139,250,.6)", opacity: submitting ? 0.6 : 1 }}
                  onMouseEnter={(e) => { if (!submitting) e.currentTarget.style.filter = "brightness(1.08)"; }}
                  onMouseLeave={(e) => (e.currentTarget.style.filter = "brightness(1)")}
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Add node</>}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}