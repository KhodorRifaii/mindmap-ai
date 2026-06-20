"use client";

import Link from "next/link";
import { gsap } from "gsap";
import { Trash2, Globe, Lock, ArrowRight } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { KnowledgeMap } from "@/types/map";

interface Props {
  map: KnowledgeMap & { _count?: { nodes: number } };
  onDelete: (id: string) => void;
}

const border = "rgba(139,92,246,0.14)";

export default function MapCard({ map, onDelete }: Props) {
  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    if (confirm("Delete this map? This cannot be undone.")) onDelete(map.id);
  };

  return (
    <div
      className="group relative rounded-xl transition-all"
      style={{ background: "rgba(255,255,255,.03)", border: `1px solid ${border}`, backdropFilter: "blur(8px)" }}
      onMouseEnter={(e) => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.32)", duration: .25 })}
      onMouseLeave={(e) => gsap.to(e.currentTarget, { y: 0, borderColor: border, duration: .3 })}
    >
      <Link href={`/maps/${map.id}`} className="block p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm leading-snug line-clamp-2 flex-1" style={{ color: "#f0ebff" }}>{map.title}</h3>
          <ArrowRight className="w-4 h-4 shrink-0 mt-0.5 transition-colors" style={{ color: "rgba(167,139,250,.4)" }} />
        </div>
        {map.description && (
          <p className="text-xs mt-1.5 line-clamp-2" style={{ color: "rgba(196,181,253,.45)" }}>{map.description}</p>
        )}
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-1.5 text-xs" style={{ color: "rgba(196,181,253,.5)" }}>
            {map.isPublic ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {map.isPublic ? "Public" : "Private"}
          </div>
          <span className="text-xs" style={{ color: "rgba(196,181,253,.4)" }}>{formatDate(map.updatedAt)}</span>
        </div>
      </Link>

      <button
        onClick={handleDelete}
        className="absolute top-3 right-9 opacity-0 group-hover:opacity-100 p-1 rounded-md transition-all"
        style={{ color: "rgba(196,181,253,.5)" }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(248,113,113,.12)"; e.currentTarget.style.color = "#f87171"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.5)"; }}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}