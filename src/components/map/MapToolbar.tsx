"use client";

import { motion } from "framer-motion";
import { Plus, Sparkles, Users, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { useMapStore } from "@/store/mapStore";

interface Props {
  mapId:        string;
  onAddNode:    () => void;
  onGenerateAI: () => void;
  onInvite:     () => void;
}

export default function MapToolbar({ onAddNode, onGenerateAI, onInvite }: Props) {
  // camera controls registered by MapCanvas into the store
  const zoomIn   = useMapStore((s) => s.zoomIn);
  const zoomOut  = useMapStore((s) => s.zoomOut);
  const resetView = useMapStore((s) => s.resetView);

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.4 }}
      className="absolute top-4 left-4 flex items-center gap-2 z-20"
    >
      <div className="flex items-center gap-1 rounded-xl p-1"
        style={{ background: "rgba(5,4,16,0.7)", border: "1px solid rgba(139,92,246,0.18)", backdropFilter: "blur(12px)", boxShadow: "0 8px 24px -8px rgba(0,0,0,.5)" }}>
        <ToolBtn icon={Plus}     label="Add node"    onClick={onAddNode} />
        <ToolBtn icon={Sparkles} label="AI generate" onClick={onGenerateAI} primary />
        <ToolBtn icon={Users}    label="Invite"      onClick={onInvite} />
      </div>
      <div className="flex items-center gap-1 rounded-xl p-1"
        style={{ background: "rgba(5,4,16,0.7)", border: "1px solid rgba(139,92,246,0.18)", backdropFilter: "blur(12px)", boxShadow: "0 8px 24px -8px rgba(0,0,0,.5)" }}>
        <ToolBtn icon={ZoomIn}    label="Zoom in"    onClick={() => zoomIn?.()} />
        <ToolBtn icon={ZoomOut}   label="Zoom out"   onClick={() => zoomOut?.()} />
        <ToolBtn icon={RotateCcw} label="Reset view" onClick={() => resetView?.()} />
      </div>
    </motion.div>
  );
}

function ToolBtn({ icon: Icon, label, onClick, primary = false }: {
  icon: React.ElementType; label: string; onClick: () => void; primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className="w-8 h-8 flex items-center justify-center rounded-lg transition-all"
      style={primary
        ? { background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118" }
        : { color: "rgba(196,181,253,.6)", background: "transparent" }}
      onMouseEnter={(e) => { if (!primary) { e.currentTarget.style.background = "rgba(139,92,246,.12)"; e.currentTarget.style.color = "#f0ebff"; } }}
      onMouseLeave={(e) => { if (!primary) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.6)"; } }}
    >
      <Icon className="w-4 h-4" />
    </button>
  );
}