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
      gsap.fromTo("[data-session-bar]", { width: 0 }, { width: (i, t) => (t as HTMLElement).dataset.pct + "%", duration: 0.8, stagger: 0.06, ease: "power2.out", delay: 0.15 });
    }, ref);
    return () => ctx.revert();
  }, [sessions]);

  if (sessions.length === 0) {
    return <p className="text-xs" style={{ color: "rgba(196,181,253,.4)" }}>No quiz sessions yet.</p>;
  }

  return (
    <div ref={ref} className="space-y-1">
      {sessions.map((s) => {
        const color = s.pct >= 80 ? "#4ade80" : s.pct >= 50 ? "#fbbf24" : "#f87171";
        return (
          <div
            key={s.id}
            data-session-row
            className="flex items-center gap-3 py-2"
            style={{ borderBottom: "1px solid rgba(139,92,246,.1)" }}
          >
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              style={{ border: `2px solid ${color}` }}
            >
              <span className="text-xs font-bold" style={{ color }}>{s.pct}%</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: "#f0ebff" }}>{s.mapTitle}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: "rgba(139,92,246,.15)" }}>
                  <div data-session-bar data-pct={s.pct} className="h-full rounded-full" style={{ width: 0, background: color }} />
                </div>
                <span className="text-xs shrink-0" style={{ color: "rgba(196,181,253,.4)" }}>{s.score}/{s.total}</span>
              </div>
            </div>
            <span className="text-xs shrink-0" style={{ color: "rgba(196,181,253,.4)" }}>{timeAgo(s.completedAt)}</span>
          </div>
        );
      })}
    </div>
  );
}