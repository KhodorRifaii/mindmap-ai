"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { timeAgo } from "@/lib/utils";
import type { RecentSession } from "@/types/analytics";

interface Props {
  sessions: RecentSession[];
}

export default function ScoreHistory({ sessions }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-session-row]", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: "power3.out" });
      gsap.fromTo("[data-session-bar]", { width: 0 }, { width: (i, t) => (t as HTMLElement).dataset.pct + "%", duration: 0.85, stagger: 0.06, ease: "power2.out", delay: 0.15 });
      gsap.fromTo("[data-session-ring]", { strokeDashoffset: (i, t) => (t as SVGCircleElement).getTotalLength() }, {
        strokeDashoffset: (i, t) => {
          const el = t as SVGCircleElement;
          const len = el.getTotalLength();
          const pct = Number(el.dataset.pct) || 0;
          return len - (len * pct) / 100;
        },
        duration: 0.9, stagger: 0.06, ease: "power2.out", delay: 0.2,
      });
    }, ref);
    return () => ctx.revert();
  }, [sessions]);

  if (sessions.length === 0) {
    return <p className="text-xs" style={{ color: "rgba(196,181,253,.4)" }}>No quiz sessions yet.</p>;
  }

  return (
    <div ref={ref} className="space-y-0.5">
      {sessions.map((s) => {
        const color = s.pct >= 80 ? "#4ade80" : s.pct >= 50 ? "#fbbf24" : "#f87171";
        const r = 15;
        const circ = 2 * Math.PI * r;
        return (
          <div
            key={s.id}
            data-session-row
            className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors"
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.06)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <div className="relative w-10 h-10 shrink-0">
              <svg width="40" height="40" viewBox="0 0 40 40" className="-rotate-90">
                <circle cx="20" cy="20" r={r} fill="none" stroke="rgba(139,92,246,.15)" strokeWidth="3" />
                <circle
                  data-session-ring
                  data-pct={s.pct}
                  cx="20" cy="20" r={r} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={circ}
                  style={{ filter: `drop-shadow(0 0 4px ${color}88)` }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold" style={{ color }}>
                {s.pct}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: "#f0ebff" }}>{s.mapTitle}</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(139,92,246,.15)" }}>
                  <div
                    data-session-bar
                    data-pct={s.pct}
                    className="h-full rounded-full"
                    style={{ width: 0, background: `linear-gradient(90deg, ${color}99, ${color})`, boxShadow: `0 0 8px ${color}66` }}
                  />
                </div>
                <span className="text-xs shrink-0 font-medium" style={{ color: "rgba(196,181,253,.5)" }}>{s.score}/{s.total}</span>
              </div>
            </div>

            <span className="text-[11px] shrink-0" style={{ color: "rgba(196,181,253,.4)" }}>{timeAgo(s.completedAt)}</span>
          </div>
        );
      })}
    </div>
  );
}