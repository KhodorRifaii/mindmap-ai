"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, FileText, Loader2, Sparkles } from "lucide-react";
import { useMapStore } from "@/store/mapStore";
import type { MapNode, MapEdge } from "@/types/map";

interface Props {
  open:   boolean;
  mapId:  string;
  onClose: () => void;
}

type Step = "upload" | "processing" | "done" | "error";

export default function PdfUploadModal({ open, mapId, onClose }: Props) {
  const [step,     setStep]     = useState<Step>("upload");
  const [file,     setFile]     = useState<File | null>(null);
  const [message,  setMessage]  = useState("");
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addNode, addEdge } = useMapStore();

  const handleFile = (f: File) => {
    if (!f.type.includes("pdf") && !f.type.includes("text")) {
      setMessage("Only PDF or .txt files supported.");
      return;
    }
    setFile(f);
    setMessage("");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleGenerate = async () => {
    if (!file) return;
    setStep("processing");
    setProgress(10);

    try {
      const form = new FormData();
      form.append("file",  file);
      form.append("mapId", mapId);

      setMessage("Uploading file...");
      setProgress(25);

      const uploadRes  = await fetch("/api/upload", { method: "POST", body: form });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error);

      setMessage("Extracting concepts with AI...");
      setProgress(55);

      const genRes  = await fetch("/api/ai/generate-map", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ mapId, text: uploadData.text }),
      });
      const genData = await genRes.json();
      if (!genRes.ok) throw new Error(genData.error);

      setProgress(90);
      setMessage("Building your knowledge map...");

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
    setStep("upload");
    setFile(null);
    setMessage("");
    setProgress(0);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-50 flex items-center justify-center">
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
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            className="relative bg-background border border-border rounded-xl shadow-2xl w-full max-w-md mx-4 p-6 z-50"
          >
            {/* Header */}
            <div className="flex items-center gap-2 mb-5">
              <Sparkles className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-sm flex-1">Generate map from PDF</h3>
              <button onClick={onClose} className="p-1 rounded hover:bg-accent transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Upload step */}
            {step === "upload" && (
              <div className="space-y-4">
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                  onClick={() => fileInputRef.current?.click()}
                  className={`
                    border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
                    ${file ? "border-primary/60 bg-primary/5" : "border-border hover:border-primary/40 hover:bg-accent/30"}
                  `}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                  />
                  {file ? (
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="w-8 h-8 text-primary" />
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="w-8 h-8 text-muted-foreground" />
                      <p className="text-sm font-medium">Drop your PDF here</p>
                      <p className="text-xs text-muted-foreground">or click to browse · PDF or TXT</p>
                    </div>
                  )}
                </div>

                {message && <p className="text-xs text-destructive">{message}</p>}

                <div className="flex gap-2">
                  <button onClick={onClose}
                    className="flex-1 rounded-md border border-input px-3 py-2 text-sm hover:bg-accent transition-colors">
                    Cancel
                  </button>
                  <button
                    onClick={handleGenerate}
                    disabled={!file}
                    className="flex-1 flex items-center justify-center gap-2 rounded-md bg-primary text-primary-foreground px-3 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-40 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate map
                  </button>
                </div>
              </div>
            )}

            {/* Processing step */}
            {step === "processing" && (
              <div className="space-y-5 py-4 text-center">
                <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto" />
                <p className="text-sm font-medium">{message}</p>
                <div className="w-full bg-muted rounded-full h-1.5">
                  <motion.div
                    className="bg-primary h-1.5 rounded-full"
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">This takes about 15–30 seconds</p>
              </div>
            )}

            {/* Done step */}
            {step === "done" && (
              <div className="space-y-4 py-4 text-center">
                <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6 text-green-500" />
                </div>
                <p className="text-sm font-medium">Map generated!</p>
                <p className="text-xs text-muted-foreground">{message}</p>
                <button
                  onClick={() => { reset(); onClose(); }}
                  className="w-full rounded-md bg-primary text-primary-foreground px-3 py-2 text-sm font-medium hover:bg-primary/90 transition-colors"
                >
                  View map
                </button>
              </div>
            )}

            {/* Error step */}
            {step === "error" && (
              <div className="space-y-4 py-4 text-center">
                <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
                  <X className="w-6 h-6 text-destructive" />
                </div>
                <p className="text-sm font-medium">Generation failed</p>
                <p className="text-xs text-muted-foreground">{message}</p>
                <button onClick={reset}
                  className="w-full rounded-md border border-input px-3 py-2 text-sm hover:bg-accent transition-colors">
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