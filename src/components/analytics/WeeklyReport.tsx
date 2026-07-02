"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { Brain, Map, BookOpen, Target } from "lucide-react";
import type { AnalyticsOverview } from "@/types/analytics";

interface Props {
  overview: AnalyticsOverview;
}

function WeekRing({ value }: { value: number }) {
  const ref = useRef<SVGCircleElement>(null);
  const r = 26;
  const circ = 2 * Math.PI * r;
  const color = value >= 80 ? "#4ade80" : value >= 50 ? "#fbbf24" : "#f87171";

  useEffect(() => {
    if (!ref.current) return;
    const obj = { v: 0 };
    const tween = gsap.to(obj, {
      v: (value / 100) * circ,
      duration: 1.1, ease: "power2.out", delay: 0.2,
      onUpdate: () => { if (ref.current) ref.current.style.strokeDasharray = `${obj.v} ${circ}`; },
    });
    return () => { tween.kill(); };
  }, [value, circ]);

  return (
    <svg width="72" height="72" viewBox="0 0 64 64" style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id="week-ring-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color} />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(139,92,246,.15)" strokeWidth="6" />
      <circle
        ref={ref}
        cx="32" cy="32" r={r} fill="none"
        stroke="url(#week-ring-grad)" strokeWidth="6"
        strokeDasharray={`0 ${circ}`} strokeLinecap="round"
        transform="rotate(-90 32 32)"
        style={{ filter: `drop-shadow(0 0 5px ${color}88)` }}
      />
      <text x="32" y="37" textAnchor="middle" fontSize="14" fontWeight="700" fill={color}>{value}</text>
    </svg>
  );
}

function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const obj = { v: 0 };
    const tween = gsap.to(obj, {
      v: value, duration: 1, ease: "power2.out", delay: 0.2,
      onUpdate: () => { if (ref.current) ref.current.textContent = String(Math.round(obj.v)); },
    });
    return () => { tween.kill(); };
  }, [value]);
  return <p ref={ref} className="text-lg font-bold leading-none" style={{ color: "#f0ebff" }}>0</p>;
}

export default function WeeklyReport({ overview }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const stats = [
    { label: "Total maps",   value: overview.totalMaps,       icon: Map,      color: "#38bdf8" },
    { label: "Total nodes",  value: overview.totalNodes,      icon: Brain,    color: "#a78bfa" },
    { label: "Flashcards",   value: overview.totalFlashcards, icon: BookOpen, color: "#fbbf24" },
    { label: "Quizzes taken",value: overview.totalSessions,   icon: Target,   color: "#4ade80" },
  ];

  const weekColor = overview.weekAvg >= 80 ? "#4ade80" : overview.weekAvg >= 50 ? "#fbbf24" : "#f87171";

  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-stat-tile]", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.07, ease: "power3.out", delay: 0.15 });
    }, ref);
    return () => ctx.revert();
  }, [overview]);

  return (
    <div ref={ref} className="space-y-4">
      <div
        className="relative overflow-hidden rounded-2xl p-5 flex items-center gap-5"
        style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(139,92,246,.16)", backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)" }}
      >
        <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse 60% 80% at 100% 50%, ${weekColor}14, transparent 70%)` }} />
        <div className="relative flex-1">
          <p className="text-xs uppercase tracking-wide font-semibold" style={{ color: "rgba(167,139,250,.6)" }}>This week</p>
          <p className="text-2xl font-bold mt-1">
            <span style={{ color: weekColor }}>{overview.weekAvg}%</span>
            <span className="text-sm font-normal ml-2" style={{ color: "rgba(196,181,253,.45)" }}>average score</span>
          </p>
          <p className="text-xs mt-1.5" style={{ color: "rgba(196,181,253,.4)" }}>
            {overview.weekSessions} quiz session{overview.weekSessions !== 1 ? "s" : ""} completed
          </p>
        </div>
        <div className="relative">
          <WeekRing value={overview.weekAvg} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            data-stat-tile
            className="group rounded-2xl p-4 flex items-center gap-3 transition-all"
            style={{ background: "rgba(255,255,255,.05)", border: "1px solid rgba(139,92,246,.16)", backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)" }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.36)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.16)"; e.currentTarget.style.transform = "translateY(0)"; }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
              style={{ background: `${color}1a`, border: `1px solid ${color}33` }}
            >
              <Icon className="w-4 h-4" style={{ color }} />
            </div>
            <div>
              <CountUp value={value} />
              <p className="text-xs mt-1" style={{ color: "rgba(196,181,253,.4)" }}>{label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}