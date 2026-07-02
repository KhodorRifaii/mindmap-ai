"use client";

import Link from "next/link";
import { gsap } from "gsap";
import { GitFork, Globe, Users, Circle } from "lucide-react";

const border = "rgba(139,92,246,.16)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";

export default function ExploreCard({
  map, onFork,
}: {
  map: any;
  onFork: (id: string) => void;
}) {
  const ownerName = map.owner?.name ?? "Anonymous";
  const initials = ownerName.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();
  const nodeCount = map._count?.nodes ?? map.nodes?.length ?? 0;
  const collabCount = map._count?.collaborators ?? map.collaborators ?? 0;

  return (
    <div
      className="group"
      style={{ position: "relative", overflow: "hidden", borderRadius: 18, border: `1px solid ${border}`, background: "rgba(255,255,255,.05)", backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)", padding: "1.35rem", display: "flex", flexDirection: "column", height: "100%", transition: "border-color .2s, transform .2s, box-shadow .2s" }}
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
      <div className="mm-accent" style={{ position: "absolute", left: 0, top: 0, height: 2, width: "100%", background: gradient, transform: "scaleX(0)", transformOrigin: "left", boxShadow: "0 0 12px rgba(139,92,246,.6)" }} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(135deg,rgba(139,92,246,.06),rgba(34,211,238,.02))" }} />

      <Link href={`/explore/${map.id}`} style={{ position: "relative", textDecoration: "none", flex: 1 }}>
        <h3 style={{ fontSize: ".95rem", fontWeight: 700, color: "#f0ebff", letterSpacing: "-.01em", lineHeight: 1.3 }}>{map.title}</h3>
        <p style={{ fontSize: ".75rem", color: "rgba(196,181,253,.45)", marginTop: ".4rem", lineHeight: 1.55, minHeight: "2.3rem", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {map.description || "No description provided."}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: ".9rem", flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 99, padding: "2px 9px", fontSize: ".68rem", fontWeight: 500, background: "rgba(139,92,246,.12)", color: "rgba(196,181,253,.72)", border: "1px solid rgba(139,92,246,.16)" }}>
            <Circle className="w-2 h-2" style={{ fill: "#a78bfa", color: "#a78bfa" }} /> {nodeCount} nodes
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 99, padding: "2px 9px", fontSize: ".68rem", fontWeight: 500, background: "rgba(34,211,238,.1)", color: "rgba(103,232,249,.78)", border: "1px solid rgba(34,211,238,.16)" }}>
            <Users className="w-2.5 h-2.5" /> {collabCount}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 99, padding: "2px 9px", fontSize: ".68rem", fontWeight: 500, background: "rgba(255,255,255,.04)", color: "rgba(196,181,253,.5)", border: `1px solid ${border}` }}>
            <Globe className="w-2.5 h-2.5" /> Public
          </span>
        </div>
      </Link>

      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "1rem", paddingTop: "1rem", borderTop: `1px solid ${border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          {map.owner?.avatarUrl ? (
            <img src={map.owner.avatarUrl} alt="" style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover", border: "1px solid rgba(139,92,246,.3)" }} />
          ) : (
            <div style={{ width: 26, height: 26, borderRadius: "50%", background: gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".62rem", fontWeight: 700, color: "#0a0118" }}>
              {initials}
            </div>
          )}
          <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.55)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ownerName}</span>
        </div>
        <button
          onClick={() => onFork(map.id)}
          className="mm-fork"
          style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 10, padding: ".4rem .8rem", fontSize: ".72rem", fontWeight: 700, color: "#0a0118", background: gradient, border: "none", cursor: "pointer", flexShrink: 0, boxShadow: "0 0 20px -8px rgba(167,139,250,.7)", transition: "filter .2s" }}
          onMouseEnter={(e) => (e.currentTarget.style.filter = "brightness(1.1)")}
          onMouseLeave={(e) => (e.currentTarget.style.filter = "brightness(1)")}
        >
          <GitFork className="w-3 h-3" /> Fork
        </button>
      </div>
    </div>
  );
}