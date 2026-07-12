"use client";

import Link from "next/link";
import { gsap } from "gsap";
import { Trash2, Globe, Lock, ArrowRight, Circle } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { KnowledgeMap } from "@/types/map";

interface Props {
  map: KnowledgeMap & { _count?: { nodes: number } };
  onDelete: (id: string) => void;
}

const border = "rgba(139,92,246,0.16)";

export default function MapCard({ map, onDelete }: Props) {
  const nodeCount = map._count?.nodes ?? 0;

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm("Delete this map? This cannot be undone.")) onDelete(map.id);
  };

  return (
    <div
      className="group relative overflow-hidden rounded-2xl transition-all"
      style={{
        background: "rgba(255,255,255,.05)",
        border: `1px solid ${border}`,
        backdropFilter: "blur(16px)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)",
      }}
      onMouseEnter={(e) => {
        gsap.to(e.currentTarget, { y: -4, borderColor: "rgba(139,92,246,.4)", boxShadow: "0 18px 50px -20px rgba(124,58,237,.5), inset 0 1px 0 rgba(255,255,255,.08)", duration: .28, ease: "power2.out" });
        const bar = e.currentTarget.querySelector(".mm-accent") as HTMLElement;
        if (bar) gsap.to(bar, { scaleX: 1, duration: .35, ease: "power2.out" });
      }}
      onMouseLeave={(e) => {
        gsap.to(e.currentTarget, { y: 0, borderColor: border, boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)", duration: .32, ease: "power2.out" });
        const bar = e.currentTarget.querySelector(".mm-accent") as HTMLElement;
        if (bar) gsap.to(bar, { scaleX: 0, duration: .3, ease: "power2.in" });
      }}
    >
      <div
        className="mm-accent absolute left-0 top-0 h-[2px] w-full"
        style={{ background: "linear-gradient(90deg,#a78bfa,#22d3ee)", transform: "scaleX(0)", transformOrigin: "left", boxShadow: "0 0 12px rgba(139,92,246,.6)" }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(135deg,rgba(139,92,246,.06),rgba(34,211,238,.02))" }}
      />

      <Link href={`/maps/${map.id}`} className="relative block p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-sm leading-snug line-clamp-2 flex-1 pr-8" style={{ color: "#f0ebff" }}>
            {map.title}
          </h3>
        </div>

        {map.description && (
          <p className="text-xs mt-1.5 line-clamp-2 leading-relaxed pr-2" style={{ color: "rgba(196,181,253,.45)" }}>
            {map.description}
          </p>
        )}

        <div className="mt-4 flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium"
            style={{ background: "rgba(139,92,246,.12)", color: "rgba(196,181,253,.7)", border: "1px solid rgba(139,92,246,.16)" }}
          >
            <Circle className="w-2 h-2" style={{ fill: "#a78bfa", color: "#a78bfa" }} />
            {nodeCount} {nodeCount === 1 ? "node" : "nodes"}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
            style={
              map.isPublic
                ? { background: "rgba(34,211,238,.1)", color: "rgba(103,232,249,.8)", border: "1px solid rgba(34,211,238,.18)" }
                : { background: "rgba(255,255,255,.04)", color: "rgba(196,181,253,.5)", border: "1px solid rgba(139,92,246,.14)" }
            }
          >
            {map.isPublic ? <Globe className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
            {map.isPublic ? "Public" : "Private"}
          </span>
          <span className="ml-auto flex items-center gap-2 text-[10px]" style={{ color: "rgba(196,181,253,.4)" }}>
            {formatDate(map.updatedAt)}
            <ArrowRight
              className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              style={{ color: "rgba(167,139,250,.5)" }}
            />
          </span>
        </div>
      </Link>

      <button
        onClick={handleDelete}
        aria-label="Delete map"
        className="absolute top-3 right-3 z-20 flex h-7 w-7 items-center justify-center rounded-lg opacity-0 transition-all duration-200 group-hover:opacity-100"
        style={{ color: "rgba(196,181,253,.5)", background: "rgba(4,3,8,.55)", backdropFilter: "blur(4px)", border: "1px solid rgba(139,92,246,.14)" }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(248,113,113,.16)"; e.currentTarget.style.color = "#f87171"; e.currentTarget.style.borderColor = "rgba(248,113,113,.3)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(4,3,8,.55)"; e.currentTarget.style.color = "rgba(196,181,253,.5)"; e.currentTarget.style.borderColor = "rgba(139,92,246,.14)"; }}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}