"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Pencil, Globe, Lock, Loader2, Check } from "lucide-react";
import type { KnowledgeMap } from "@/types/map";

interface Props {
  open: boolean;
  map: KnowledgeMap | null;
  onClose: () => void;
  onSave: (id: string, data: { title: string; description: string; isPublic: boolean }) => Promise<void> | void;
}

const border = "rgba(139,92,246,0.2)";

export default function EditMapModal({ open, map, onClose, onSave }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && map) {
      setTitle(map.title ?? "");
      setDescription(map.description ?? "");
      setIsPublic(!!map.isPublic);
      setError(null);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, map]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const submit = async () => {
    if (!map) return;
    if (!title.trim()) { setError("Give your map a title."); inputRef.current?.focus(); return; }
    setSubmitting(true);
    setError(null);
    try {
      await onSave(map.id, { title: title.trim(), description: description.trim(), isPublic });
      onClose();
    } catch (e: any) {
      setError(e?.message ?? "Couldn't save changes. Try again.");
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
      {open && map && (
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
              background: "rgba(8,5,18,0.92)",
              border: `1px solid ${border}`,
              backdropFilter: "blur(24px)",
              boxShadow: "0 40px 100px -30px rgba(124,58,237,.6), inset 0 1px 0 rgba(255,255,255,.07)",
            }}
          >
            <div className="absolute left-0 top-0 h-[2px] w-full" style={{ background: "linear-gradient(90deg,#a78bfa,#22d3ee)", boxShadow: "0 0 14px rgba(139,92,246,.6)" }} />
            <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(139,92,246,.1), transparent 70%)" }} />

            <div className="relative flex items-center justify-between px-6 pt-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)" }}>
                  <Pencil className="w-4 h-4" style={{ color: "#0a0118" }} />
                </span>
                <h2 className="text-base font-bold" style={{ color: "#f4f0ff" }}>Edit map</h2>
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
                <label className="text-[.78rem] font-medium" style={{ color: "rgba(196,181,253,.6)" }}>Title</label>
                <input
                  ref={inputRef}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
                  placeholder="Map title"
                  style={fieldStyle}
                  {...focusProps}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[.78rem] font-medium" style={{ color: "rgba(196,181,253,.6)" }}>
                  Description <span style={{ color: "rgba(196,181,253,.3)" }}>(optional)</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What's this map about?"
                  rows={3}
                  maxLength={500}
                  style={{ ...fieldStyle, resize: "none" }}
                  {...focusProps}
                />
                <p className="text-right text-[.68rem]" style={{ color: "rgba(196,181,253,.35)" }}>{description.length}/500</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-[.78rem] font-medium" style={{ color: "rgba(196,181,253,.6)" }}>Visibility</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { pub: false, icon: Lock, label: "Private", desc: "Only you" },
                    { pub: true, icon: Globe, label: "Public", desc: "Anyone can fork" },
                  ].map(({ pub, icon: Icon, label, desc }) => {
                    const active = isPublic === pub;
                    return (
                      <button
                        key={label}
                        onClick={() => setIsPublic(pub)}
                        className="flex flex-col items-start gap-1 rounded-xl px-3 py-2.5 text-left transition-all"
                        style={active
                          ? { background: "rgba(139,92,246,.14)", border: "1px solid rgba(139,92,246,.5)" }
                          : { background: "rgba(255,255,255,.03)", border: `1px solid ${border}` }}
                      >
                        <span className="flex items-center gap-1.5 text-[.82rem] font-semibold" style={{ color: active ? "#c4b5fd" : "rgba(196,181,253,.65)" }}>
                          <Icon className="w-3.5 h-3.5" /> {label}
                        </span>
                        <span className="text-[.68rem]" style={{ color: "rgba(196,181,253,.4)" }}>{desc}</span>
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
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" /> Save changes</>}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}