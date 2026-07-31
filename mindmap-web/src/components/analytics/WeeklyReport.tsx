"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { Map, Brain, BookOpen, Target } from "lucide-react";

interface Overview {
  totalMaps: number;
  totalNodes: number;
  totalCards: number;
  totalSessions: number;
  weekAvg: number;
  weekSessions: number;
}

function WeekRing({ value }: { value: number }) {
  const ringRef = useRef<SVGCircleElement>(null);
  const r = 34;
  const circ = 2 * Math.PI * r;

  useEffect(() => {
    if (!ringRef.current) return;
    const obj = { v: 0 };
    gsap.to(obj, {
      v: (value / 100) * circ,
      duration: 1.4,
      ease: "power3.out",
      delay: 0.3,
      onUpdate: () => {
        if (ringRef.current) {
          ringRef.current.style.strokeDasharray = `${obj.v} ${circ}`;
        }
      },
    });
  }, [value, circ]);

  const tone = value >= 80 ? "#4ade80" : value >= 50 ? "#fbbf24" : "#f87171";

  return (
    <div style={{ position: "relative", width: 84, height: 84, flexShrink: 0 }}>
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke="rgba(139,92,246,.15)"
          strokeWidth="7"
        />
        <circle
          ref={ringRef}
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth="7"
          strokeDasharray={`0 ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 42 42)"
          style={{ filter: `drop-shadow(0 0 6px ${tone}66)` }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.05rem",
          fontWeight: 800,
          color: tone,
        }}
      >
        {value}
      </div>
    </div>
  );
}

export default function WeeklyReport({ overview }: { overview: Overview }) {
  const stats = [
    { label: "Total maps",   value: overview.totalMaps ?? 0,     icon: Map,      color: "#38bdf8" },
    { label: "Total nodes",  value: overview.totalNodes ?? 0,    icon: Brain,    color: "#a78bfa" },
    { label: "Flashcards",   value: overview.totalCards ?? 0,    icon: BookOpen, color: "#fbbf24" },
    { label: "Quizzes taken",value: overview.totalSessions ?? 0, icon: Target,   color: "#4ade80" },
  ];

  const weekAvg = overview.weekAvg ?? 0;
  const weekSessions = overview.weekSessions ?? 0;

  const weekColor = weekAvg >= 80 ? "#4ade80" : weekAvg >= 50 ? "#fbbf24" : "#f87171";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          borderRadius: 16,
          border: "1px solid rgba(139,92,246,.18)",
          background: `linear-gradient(120deg, ${weekColor}14, transparent)`,
          padding: "1.1rem 1.25rem",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: ".68rem",
              fontWeight: 700,
              letterSpacing: ".12em",
              textTransform: "uppercase",
              color: "rgba(167,139,250,.6)",
              marginBottom: ".5rem",
            }}
          >
            This week
          </div>

          <div style={{ display: "flex", alignItems: "baseline", gap: ".5rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: "-.04em", lineHeight: 1 }}>
              <span style={{ color: weekColor }}>{weekAvg}%</span>
            </span>
            <span style={{ fontSize: ".82rem", color: "rgba(196,181,253,.5)", whiteSpace: "nowrap" }}>
              average score
            </span>
          </div>

          <p style={{ fontSize: ".75rem", color: "rgba(196,181,253,.42)", marginTop: ".4rem" }}>
            {weekSessions} quiz session{weekSessions !== 1 ? "s" : ""} completed
          </p>
        </div>

        <WeekRing value={weekAvg} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: ".65rem" }}>
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: ".75rem",
              borderRadius: 14,
              border: "1px solid rgba(139,92,246,.14)",
              background: "rgba(255,255,255,.03)",
              padding: ".85rem .9rem",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 34,
                height: 34,
                borderRadius: 11,
                flexShrink: 0,
                background: `${color}1a`,
                border: `1px solid ${color}33`,
              }}
            >
              <Icon className="w-4 h-4" style={{ color }} />
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "1.05rem", fontWeight: 800, letterSpacing: "-.03em", color: "#f0ebff" }}>
                {value}
              </div>
              <div style={{ fontSize: ".68rem", color: "rgba(196,181,253,.45)", marginTop: 1 }}>
                {label}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}