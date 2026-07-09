"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Youtube, Loader2, Sparkles, Link2 } from "lucide-react";
import { useMapStore } from "@/store/mapStore";

interface Props {
  open: boolean;
  mapId: string;
  onClose: () => void;
}

const GRAD = "linear-gradient(120deg,#7c9cff,#5ce1e6)";
const border = "rgba(124,156,255,0.16)";
const surface = "rgba(255,255,255,.03)";

export default function YoutubeImportModal({ open, mapId, onClose }: Props) {
  const { setNodes, setEdges } = useMapStore();
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<"idle" | "fetching" | "generating">("idle");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setUrl("");
      setStatus("idle");
      setError(null);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && status === "idle") onClose(); };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, status]);

  const submit = async () => {
    if (!url.trim()) { setError("Paste a YouTube link."); inputRef.current?.focus(); return; }
    setError(null);
    setStatus("fetching");
    try {
      const res = await fetch("/api/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), mapId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "Couldn't process this video.");

      setStatus("generating");
      const gen = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mapId, text: data.text }),
      });
      const genData = await gen.json().catch(() => ({}));
      if (!gen.ok) throw new Error(genData?.error ?? "Couldn't generate the map from this video.");

      if (genData.nodes) setNodes(genData.nodes);
      if (genData.edges) setEdges(genData.edges);
      onClose();
    } catch (e: any) {
      setError(e?.message ?? "Something went wrong.");
      setStatus("idle");
    }
  };

  const busy = status !== "idle";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(3,3,8,0.74)", backdropFilter: "blur(6px)" }}
          onClick={() => { if (!busy) onClose(); }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-2xl"
            style={{
              background: "linear-gradient(180deg, rgba(18,22,38,.94), rgba(8,10,20,.94))",
              border: `1px solid ${border}`,
              backdropFilter: "blur(24px)",
              boxShadow: "0 40px 100px -30px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.06)",
            }}
          >
            <div className="absolute left-0 top-0 h-[2px] w-full" style={{ background: `linear-gradient(90deg,#7c9cff,#5ce1e6)`, boxShadow: "0 0 14px rgba(124,156,255,.6)" }} />
            <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(124,156,255,.1), transparent 70%)" }} />

            <div className="relative flex items-center justify-between px-6 pt-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: GRAD, boxShadow: "0 0 18px -4px rgba(124,156,255,.7)" }}>
                  <Youtube className="w-4 h-4" style={{ color: "#0a0c16" }} />
                </span>
                <h2 className="text-base font-bold tracking-tight" style={{ color: "#f2f4ff" }}>Import from YouTube</h2>
              </div>
              <button
                onClick={onClose}
                disabled={busy}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
                style={{ color: "rgba(180,190,240,.6)", opacity: busy ? 0.4 : 1 }}
                onMouseEnter={(e) => { if (!busy) { e.currentTarget.style.background = "rgba(124,156,255,.12)"; e.currentTarget.style.color = "#c7d0f5"; } }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(180,190,240,.6)"; }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative px-6 pb-6 pt-5 space-y-4">
              {!busy ? (
                <>
                  <p className="text-xs leading-relaxed" style={{ color: "rgba(180,190,240,.65)" }}>
                    Paste a link to a lecture or explainer. We'll pull its transcript and turn it into a knowledge map.
                  </p>
                  <div className="relative">
                    <Link2 className="w-4 h-4" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "rgba(124,156,255,.55)", pointerEvents: "none" }} />
                    <input
                      ref={inputRef}
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
                      placeholder="https://youtube.com/watch?v=…"
                      className="w-full rounded-xl py-2.5 pl-9 pr-3.5 text-sm outline-none transition-all"
                      style={{ background: surface, border: `1px solid ${border}`, color: "#f2f4ff" }}
                      onFocus={(e) => { e.currentTarget.style.borderColor = "rgba(124,156,255,.5)"; e.currentTarget.style.background = "rgba(124,156,255,.06)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(124,156,255,.12)"; }}
                      onBlur={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.background = surface; e.currentTarget.style.boxShadow = "none"; }}
                    />
                  </div>

                  {error && (
                    <div className="rounded-xl px-3.5 py-2.5 text-[.8rem]" style={{ background: "rgba(251,113,133,.1)", border: "1px solid rgba(251,113,133,.22)", color: "#fb7185" }}>
                      {error}
                    </div>
                  )}

                  <button
                    onClick={submit}
                    className="group w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-[filter]"
                    style={{ color: "#0a0c16", background: GRAD, boxShadow: "0 0 28px -6px rgba(124,156,255,.6)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.filter = "brightness(1.08)")}
                    onMouseLeave={(e) => (e.currentTarget.style.filter = "brightness(1)")}
                  >
                    <Sparkles className="w-4 h-4 transition-transform group-hover:rotate-12" /> Generate map
                  </button>
                </>
              ) : (
                <div className="flex flex-col items-center gap-4 py-8">
                  {status === "fetching" ? <Loader2 className="w-8 h-8 animate-spin" style={{ color: "#7c9cff" }} /> : <Sparkles className="w-8 h-8" style={{ color: "#7c9cff" }} />}
                  <p className="text-sm" style={{ color: "rgba(180,190,240,.7)" }}>
                    {status === "fetching" ? "Fetching transcript…" : "Building your map with AI…"}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}