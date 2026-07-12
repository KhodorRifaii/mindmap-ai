"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import type { DailyActivity } from "@/types/analytics";

interface Props {
  data: DailyActivity[];
}

export default function ActivityChart({ data }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const maxSessions = Math.max(...data.map((d) => d.sessions), 1);
  const visible = data.slice(-14);

  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-bar]",
        { scaleY: 0 },
        { scaleY: 1, transformOrigin: "bottom", duration: 0.7, stagger: 0.04, ease: "back.out(1.4)", delay: 0.1 }
      );
    }, ref);
    return () => ctx.revert();
  }, [data]);

  return (
    <div ref={ref}>
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs" style={{ color: "rgba(196,181,253,.4)" }}>Sessions per day — last 14 days</p>
        <span className="flex items-center gap-1.5 text-xs" style={{ color: "rgba(196,181,253,.45)" }}>
          <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)" }} /> Sessions
        </span>
      </div>

      <div className="relative flex items-end gap-1.5 h-32">
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-px w-full" style={{ background: "rgba(139,92,246,.08)" }} />
          ))}
        </div>

        {visible.map((day) => {
          const height = day.sessions === 0 ? 2 : Math.max(8, (day.sessions / maxSessions) * 128);
          const empty = day.sessions === 0;
          const isPeak = day.sessions === maxSessions && day.sessions > 0;
          return (
            <div key={day.date} className="relative z-10 flex-1 flex flex-col items-center gap-1 group">
              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-20 pointer-events-none">
                <div
                  className="text-xs px-2.5 py-1.5 rounded-lg whitespace-nowrap"
                  style={{ background: "rgba(8,5,18,.96)", color: "#f0ebff", border: "1px solid rgba(139,92,246,.3)", boxShadow: "0 8px 20px -6px rgba(124,58,237,.5)", backdropFilter: "blur(8px)" }}
                >
                  <span className="font-semibold">{day.sessions} session{day.sessions !== 1 ? "s" : ""}</span>
                  {day.avgScore > 0 ? <span style={{ color: "rgba(196,181,253,.55)" }}> · {day.avgScore}% avg</span> : ""}
                </div>
              </div>
              <div
                data-bar
                className="w-full rounded-t-md transition-all duration-200"
                style={{
                  height,
                  background: empty
                    ? "rgba(255,255,255,.05)"
                    : "linear-gradient(180deg,#22d3ee 0%,#a78bfa 45%,#7c3aed 100%)",
                  boxShadow: empty ? "none" : `0 0 12px -2px rgba(124,58,237,${isPeak ? ".7" : ".4"})`,
                }}
                onMouseEnter={(e) => { if (!empty) e.currentTarget.style.filter = "brightness(1.15)"; }}
                onMouseLeave={(e) => { if (!empty) e.currentTarget.style.filter = "brightness(1)"; }}
              />
            </div>
          );
        })}
      </div>

      <div className="flex gap-1.5 mt-2">
        {visible.map((day, i) => (
          <div key={day.date} className="flex-1 text-center">
            {i % 2 === 0 && (
              <span className="text-[10px]" style={{ color: "rgba(196,181,253,.35)" }}>{day.date.split(" ")[1]}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}