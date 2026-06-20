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
    <svg width="64" height="64" viewBox="0 0 64 64">
      <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(139,92,246,.15)" strokeWidth="6" />
      <circle ref={ref} cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6"
        strokeDasharray={`0 ${circ}`} strokeLinecap="round" transform="rotate(-90 32 32)" />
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
  return <p ref={ref} className="text-lg font-semibold leading-none" style={{ color: "#f0ebff" }}>0</p>;
}

export default function WeeklyReport({ overview }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const stats = [
    { label: "Total maps",    value: overview.totalMaps,       icon: Map,      color: "#38bdf8" },
    { label: "Total nodes",   value: overview.totalNodes,      icon: Brain,    color: "#a78bfa" },
    { label: "Flashcards",    value: overview.totalFlashcards, icon: BookOpen, color: "#fbbf24" },
    { label: "Quizzes taken", value: overview.totalSessions,   icon: Target,   color: "#4ade80" },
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
        className="rounded-xl p-5 flex items-center gap-5"
        style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.14)", backdropFilter: "blur(8px)" }}
      >
        <div className="flex-1">
          <p className="text-xs uppercase tracking-wide font-medium" style={{ color: "rgba(167,139,250,.5)" }}>This week</p>
          <p className="text-2xl font-semibold mt-1">
            <span style={{ color: weekColor }}>{overview.weekAvg}%</span>
            <span className="text-sm font-normal ml-2" style={{ color: "rgba(196,181,253,.45)" }}>average score</span>
          </p>
          <p className="text-xs mt-1" style={{ color: "rgba(196,181,253,.4)" }}>
            {overview.weekSessions} quiz session{overview.weekSessions !== 1 ? "s" : ""} completed
          </p>
        </div>
        <WeekRing value={overview.weekAvg} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            data-stat-tile
            className="rounded-xl p-4 flex items-center gap-3"
            style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.14)", backdropFilter: "blur(8px)" }}
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${color}1a` }}>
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