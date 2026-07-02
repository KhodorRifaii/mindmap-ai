"use client";

import { motion } from "framer-motion";
import { gsap } from "gsap";
import { Plus, Sparkles, Users, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { useMapStore } from "@/store/mapStore";

interface Props {
  mapId:        string;
  onAddNode:    () => void;
  onGenerateAI: () => void;
  onInvite:     () => void;
}

const clusterStyle: React.CSSProperties = {
  background: "rgba(4,3,8,0.82)",
  border: "1px solid rgba(139,92,246,0.2)",
  backdropFilter: "blur(16px)",
  boxShadow: "0 12px 32px -10px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.05)",
};

export default function MapToolbar({ onAddNode, onGenerateAI, onInvite }: Props) {
  const zoomIn    = useMapStore((s) => s.zoomIn);
  const zoomOut   = useMapStore((s) => s.zoomOut);
  const resetView = useMapStore((s) => s.resetView);

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.4 }}
      className="absolute top-4 left-4 flex items-center gap-2 z-20"
    >
      <div className="flex items-center gap-1 rounded-2xl p-1.5" style={clusterStyle}>
        <ToolBtn icon={Plus}     label="Add node"    onClick={onAddNode} />
        <ToolBtn icon={Sparkles} label="AI generate" onClick={onGenerateAI} primary />
        <ToolBtn icon={Users}    label="Invite"      onClick={onInvite} />
      </div>
      <div className="flex items-center gap-1 rounded-2xl p-1.5" style={clusterStyle}>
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
  const press = (e: React.MouseEvent<HTMLButtonElement>) =>
    gsap.to(e.currentTarget, { scale: 0.86, duration: 0.1, yoyo: true, repeat: 1, ease: "power2.out" });

  return (
    <button
      onClick={(e) => { press(e); onClick(); }}
      title={label}
      aria-label={label}
      className="group relative flex h-9 w-9 items-center justify-center rounded-xl transition-all"
      style={primary
        ? { background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", boxShadow: "0 0 22px -6px rgba(167,139,250,.7)" }
        : { color: "rgba(196,181,253,.6)", background: "transparent" }}
      onMouseEnter={(e) => {
        if (primary) { e.currentTarget.style.filter = "brightness(1.1)"; }
        else { e.currentTarget.style.background = "rgba(139,92,246,.14)"; e.currentTarget.style.color = "#f0ebff"; }
      }}
      onMouseLeave={(e) => {
        if (primary) { e.currentTarget.style.filter = "brightness(1)"; }
        else { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.6)"; }
      }}
    >
      <Icon className={`w-4 h-4 ${primary ? "transition-transform group-hover:rotate-12" : ""}`} />
      <span
        className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-[10px] font-medium opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        style={{ background: "rgba(4,3,8,.95)", color: "rgba(224,214,255,.85)", border: "1px solid rgba(139,92,246,.2)", boxShadow: "0 6px 16px -6px rgba(0,0,0,.6)" }}
      >
        {label}
      </span>
    </button>
  );
}