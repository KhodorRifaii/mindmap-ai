"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { TrendingUp, TrendingDown, Minus, BookOpen } from "lucide-react";
import { timeAgo } from "@/lib/utils";
import type { MapMastery } from "@/types/analytics";

interface Props {
  maps: MapMastery[];
}

function MasteryRing({ value }: { value: number }) {
  const ref = useRef<SVGCircleElement>(null);
  const r = 18;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const color = pct >= 80 ? "#4ade80" : pct >= 50 ? "#fbbf24" : "#f87171";

  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    const obj = { off: circ };
    const tween = gsap.to(obj, {
      off: circ - (pct / 100) * circ,
      duration: 1, ease: "power2.out", delay: 0.2,
      onUpdate: () => { el.style.strokeDashoffset = String(obj.off); },
    });
    return () => { tween.kill(); };
  }, [pct, circ]);

  return (
    <svg width="48" height="48" viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
      <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(139,92,246,.15)" strokeWidth="4" />
      <circle
        ref={ref}
        cx="24" cy="24" r={r} fill="none"
        stroke={color} strokeWidth="4"
        strokeDasharray={circ} strokeDashoffset={circ} strokeLinecap="round"
        transform="rotate(-90 24 24)"
        style={{ filter: `drop-shadow(0 0 5px ${color}aa)` }}
      />
      <text x="24" y="28" textAnchor="middle" fontSize="11" fontWeight="700" fill={color}>{pct}%</text>
    </svg>
  );
}

export default function MasteryHeatmap({ maps }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-mastery-row]", { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.07, ease: "power3.out" });
    }, ref);
    return () => ctx.revert();
  }, [maps]);

  if (maps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-2">
        <BookOpen className="w-8 h-8" style={{ color: "rgba(167,139,250,.3)" }} />
        <p className="text-xs" style={{ color: "rgba(196,181,253,.4)" }}>No quiz data yet</p>
      </div>
    );
  }

  return (
    <div ref={ref} className="space-y-2">
      {maps.map((m) => (
        <Link
          key={m.id}
          href={`/maps/${m.id}`}
          data-mastery-row
          className="flex items-center gap-4 p-3 rounded-xl transition-colors"
          style={{ border: "1px solid transparent" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(139,92,246,.06)"; e.currentTarget.style.borderColor = "rgba(139,92,246,.2)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "transparent"; }}
        >
          <MasteryRing value={m.mastery} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: "#f0ebff" }}>{m.title}</p>
            <p className="text-xs mt-0.5" style={{ color: "rgba(196,181,253,.4)" }}>
              {m.nodes} nodes · {m.sessions} quiz{m.sessions !== 1 ? "zes" : ""}
              {m.lastStudied && ` · ${timeAgo(m.lastStudied)}`}
            </p>
          </div>
          {m.trend > 5 ? (
            <span className="flex items-center gap-1 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: "rgba(74,222,128,.12)", color: "#4ade80", border: "1px solid rgba(74,222,128,.2)" }}>
              <TrendingUp className="w-3 h-3" /> {m.trend}%
            </span>
          ) : m.trend < -5 ? (
            <span className="flex items-center gap-1 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: "rgba(248,113,113,.1)", color: "#f87171", border: "1px solid rgba(248,113,113,.18)" }}>
              <TrendingDown className="w-3 h-3" /> {Math.abs(m.trend)}%
            </span>
          ) : (
            <Minus className="w-4 h-4 shrink-0" style={{ color: "rgba(196,181,253,.4)" }} />
          )}
        </Link>
      ))}
    </div>
  );
}