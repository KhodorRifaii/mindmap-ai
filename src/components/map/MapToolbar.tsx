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
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.4 }}
      className="absolute top-4 left-4 flex items-center gap-2 z-20"
    >
      <div className="flex items-center gap-1 bg-background/90 backdrop-blur-md border border-border rounded-lg p-1 shadow-lg">
        <ToolBtn icon={Plus}      label="Add node"    onClick={onAddNode} />
        <ToolBtn icon={Sparkles}  label="AI generate" onClick={onGenerateAI} primary />
        <ToolBtn icon={Users}     label="Invite"      onClick={onInvite} />
      </div>
      <div className="flex items-center gap-1 bg-background/90 backdrop-blur-md border border-border rounded-lg p-1 shadow-lg">
        <ToolBtn icon={ZoomIn}    label="Zoom in"    onClick={() => {}} />
        <ToolBtn icon={ZoomOut}   label="Zoom out"   onClick={() => {}} />
        <ToolBtn icon={RotateCcw} label="Reset view" onClick={() => {}} />
      </div>
    </motion.div>
  );
}

function ToolBtn({ icon: Icon, label, onClick, primary = false }: {
  icon: React.ElementType; label: string; onClick: () => void; primary?: boolean;
}) {
  return (
    <button onClick={onClick} title={label}
      className={`w-8 h-8 flex items-center justify-center rounded-md text-xs transition-colors
        ${primary
          ? "bg-primary text-primary-foreground hover:bg-primary/90"
          : "text-muted-foreground hover:text-foreground hover:bg-accent"}`}>
      <Icon className="w-4 h-4" />
    </button>
  );
}