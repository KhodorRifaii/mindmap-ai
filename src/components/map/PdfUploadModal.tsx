"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, FileText, Loader2, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { useMapStore } from "@/store/mapStore";
import type { MapNode, MapEdge } from "@/types/map";

interface Props {
  open:   boolean;
  mapId:  string;
  onClose: () => void;
}

type Step = "upload" | "processing" | "done" | "error";

const border   = "rgba(139,92,246,.18)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";

export default function PdfUploadModal({ open, mapId, onClose }: Props) {
  const [step,     setStep]     = useState<Step>("upload");
  const [file,     setFile]     = useState<File | null>(null);
  const [message,  setMessage]  = useState("");
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addNode, addEdge } = useMapStore();

  const accept = (f: File) => {
    const name = f.name.toLowerCase();
    const ok = f.type.includes("pdf") || f.type.includes("text") ||
      name.endsWith(".pdf") || name.endsWith(".txt") || name.endsWith(".md") || name.endsWith(".docx");
    if (!ok) { setMessage("Supported: PDF, Word (.docx), or text files."); return; }
    setFile(f);
    setMessage("");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) accept(f);
  };

  const handleGenerate = async () => {
    if (!file) return;
    setStep("processing");
    setProgress(10);
    try {
      const form = new FormData();
      form.append("file",  file);
      form.append("mapId", mapId);

      setMessage("Uploading file…");
      setProgress(25);
      const uploadRes  = await fetch("/api/upload", { method: "POST", body: form });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error ?? "Upload failed");

      setMessage("Extracting concepts with AI…");
      setProgress(55);
      const genRes  = await fetch("/api/ai/generate-map", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ mapId, text: uploadData.text }),
      });
      const genData = await genRes.json();
      if (!genRes.ok) throw new Error(genData.error ?? "Generation failed");

      setProgress(90);
      setMessage("Building your knowledge map…");
      (genData.nodes as MapNode[]).forEach((n) => addNode(n));
      (genData.edges as MapEdge[]).forEach((e) => addEdge(e));

      setProgress(100);
      setStep("done");
      setMessage(`Created ${genData.nodes.length} nodes and ${genData.edges.length} connections.`);
    } catch (err: any) {
      setStep("error");
      setMessage(err.message ?? "Something went wrong.");
    }
  };

  const reset = () => {
    setStep("upload"); setFile(null); setMessage(""); setProgress(0);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-50 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0"
            style={{ background: "rgba(5,4,16,.6)", backdropFilter: "blur(6px)" }}
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            className="relative rounded-2xl w-full max-w-md mx-4 p-6 z-50"
            style={{ background: "rgba(10,5,24,0.96)", border: `1px solid ${border}`, boxShadow: "0 30px 70px -20px rgba(124,58,237,.45)" }}
          >
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 120, pointerEvents: "none", background: "radial-gradient(120% 100% at 50% 0%, rgba(124,58,237,.14), transparent 70%)", borderRadius: "16px 16px 0 0" }} />

            <div className="flex items-center gap-2 mb-5" style={{ position: "relative" }}>
              <Sparkles className="w-4 h-4" style={{ color: "#a78bfa" }} />
              <h3 className="font-semibold text-sm flex-1" style={{ color: "#f0ebff" }}>Generate map from document</h3>
              <button onClick={onClose} className="p-1 rounded-md transition-colors" style={{ color: "rgba(196,181,253,.6)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.12)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {step === "upload" && (
              <div className="space-y-4" style={{ position: "relative" }}>
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl p-8 text-center cursor-pointer transition-all"
                  style={{
                    border: `1.5px dashed ${file ? "rgba(139,92,246,.6)" : dragOver ? "rgba(34,211,238,.6)" : border}`,
                    background: file ? "rgba(139,92,246,.06)" : dragOver ? "rgba(34,211,238,.05)" : "rgba(255,255,255,.02)",
                  }}
                >
                  <input ref={fileInputRef} type="file" accept=".pdf,.txt,.md,.docx" className="hidden"
                    onChange={(e) => e.target.files?.[0] && accept(e.target.files[0])} />
                  {file ? (
                    <div className="flex flex-col items-center gap-2">
                      <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(139,92,246,.14)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <FileText className="w-5 h-5" style={{ color: "#a78bfa" }} />
                      </div>
                      <p className="text-sm font-medium" style={{ color: "#f0ebff" }}>{file.name}</p>
                      <p className="text-xs" style={{ color: "rgba(196,181,253,.45)" }}>{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(255,255,255,.04)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Upload className="w-5 h-5" style={{ color: "rgba(167,139,250,.6)" }} />
                      </div>
                      <p className="text-sm font-medium" style={{ color: "#f0ebff" }}>Drop your file here</p>
                      <p className="text-xs" style={{ color: "rgba(196,181,253,.4)" }}>or click to browse · PDF, Word, or TXT</p>
                    </div>
                  )}
                </div>

                {message && <p className="text-xs" style={{ color: "#f87171" }}>{message}</p>}

                <div className="flex gap-2">
                  <button onClick={onClose}
                    className="flex-1 rounded-lg px-3 py-2 text-sm transition-colors"
                    style={{ color: "rgba(196,181,253,.6)", background: "rgba(255,255,255,.03)", border: `1px solid ${border}` }}>
                    Cancel
                  </button>
                  <button onClick={handleGenerate} disabled={!file}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold"
                    style={{ background: gradient, color: "#0a0118", opacity: file ? 1 : .4, cursor: file ? "pointer" : "default" }}>
                    <Sparkles className="w-3.5 h-3.5" /> Generate map
                  </button>
                </div>
              </div>
            )}

            {step === "processing" && (
              <div className="space-y-5 py-4 text-center" style={{ position: "relative" }}>
                <div style={{ position: "relative", width: 56, height: 56, margin: "0 auto" }}>
                  <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(139,92,246,.15)" }} />
                  <Loader2 className="w-14 h-14 animate-spin" style={{ color: "rgba(167,139,250,.8)", position: "absolute", inset: 0, margin: "auto" }} />
                </div>
                <p className="text-sm font-medium" style={{ color: "#f0ebff" }}>{message}</p>
                <div style={{ width: "100%", background: "rgba(255,255,255,.08)", borderRadius: 99, height: 6, overflow: "hidden" }}>
                  <motion.div animate={{ width: `${progress}%` }} transition={{ duration: 0.5 }}
                    style={{ height: 6, borderRadius: 99, background: gradient }} />
                </div>
                <p className="text-xs" style={{ color: "rgba(196,181,253,.4)" }}>This takes about 15–30 seconds</p>
              </div>
            )}

            {step === "done" && (
              <div className="space-y-4 py-4 text-center" style={{ position: "relative" }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(74,222,128,.12)", border: "1px solid rgba(74,222,128,.3)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
                  <CheckCircle2 className="w-7 h-7" style={{ color: "#4ade80" }} />
                </div>
                <p className="text-sm font-semibold" style={{ color: "#f0ebff" }}>Map generated!</p>
                <p className="text-xs" style={{ color: "rgba(196,181,253,.5)" }}>{message}</p>
                <button onClick={() => { reset(); onClose(); }}
                  className="w-full rounded-lg px-3 py-2 text-sm font-semibold"
                  style={{ background: gradient, color: "#0a0118" }}>
                  View map
                </button>
              </div>
            )}

            {step === "error" && (
              <div className="space-y-4 py-4 text-center" style={{ position: "relative" }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(248,113,113,.12)", border: "1px solid rgba(248,113,113,.3)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
                  <AlertCircle className="w-7 h-7" style={{ color: "#f87171" }} />
                </div>
                <p className="text-sm font-semibold" style={{ color: "#f0ebff" }}>Generation failed</p>
                <p className="text-xs" style={{ color: "rgba(196,181,253,.55)", lineHeight: 1.6, maxWidth: 320, margin: "0 auto" }}>{message}</p>
                <button onClick={reset}
                  className="w-full rounded-lg px-3 py-2 text-sm font-semibold transition-colors"
                  style={{ color: "#c4b5fd", background: "rgba(255,255,255,.03)", border: `1px solid ${border}` }}>
                  Try again
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}