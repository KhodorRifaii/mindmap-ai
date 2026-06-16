"use client";

import Link from "next/link";
import { gsap } from "gsap";
import { GitFork, Globe, Users } from "lucide-react";

const border = "rgba(139,92,246,.14)";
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
      style={{ borderRadius: 16, border: `1px solid ${border}`, background: "rgba(255,255,255,.03)", backdropFilter: "blur(8px)", padding: "1.25rem", display: "flex", flexDirection: "column", height: "100%", transition: "border-color .2s, transform .2s" }}
      onMouseEnter={(e) => gsap.to(e.currentTarget, { y: -3, borderColor: "rgba(139,92,246,.32)", duration: .25 })}
      onMouseLeave={(e) => gsap.to(e.currentTarget, { y: 0, borderColor: border, duration: .3 })}
    >
      <Link href={`/explore/${map.id}`} style={{ textDecoration: "none", flex: 1 }}>
        <h3 style={{ fontSize: ".95rem", fontWeight: 700, color: "#f0ebff", letterSpacing: "-.01em" }}>{map.title}</h3>
        <p style={{ fontSize: ".75rem", color: "rgba(196,181,253,.45)", marginTop: ".35rem", lineHeight: 1.5, minHeight: "2.25rem", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {map.description || "No description provided."}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: ".85rem", fontSize: ".7rem", color: "rgba(196,181,253,.4)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Globe className="w-3 h-3" /> {nodeCount} nodes</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Users className="w-3 h-3" /> {collabCount}</span>
        </div>
      </Link>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "1rem", paddingTop: "1rem", borderTop: `1px solid ${border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {map.owner?.avatarUrl ? (
            <img src={map.owner.avatarUrl} alt="" style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }} />
          ) : (
            <div style={{ width: 24, height: 24, borderRadius: "50%", background: gradient, display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".6rem", fontWeight: 700, color: "#0a0118" }}>
              {initials}
            </div>
          )}
          <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.5)" }}>{ownerName}</span>
        </div>

        <button
          onClick={() => onFork(map.id)}
          style={{ display: "inline-flex", alignItems: "center", gap: 5, borderRadius: 8, padding: ".35rem .7rem", fontSize: ".72rem", fontWeight: 600, color: "#a78bfa", background: "rgba(139,92,246,.1)", border: `1px solid ${border}`, cursor: "pointer", transition: "background .2s" }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.2)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.1)")}
        >
          <GitFork className="w-3 h-3" /> Fork
        </button>
      </div>
    </div>
  );
}