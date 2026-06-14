"use client";

import { Brain, Map, BookOpen, Target } from "lucide-react";
import type { AnalyticsOverview } from "@/types/analytics";

interface Props {
  overview: AnalyticsOverview;
}

export default function WeeklyReport({ overview }: Props) {
  const stats = [
    {
      label:  "Total maps",
      value:  overview.totalMaps,
      icon:   Map,
      color:  "text-blue-500",
      bg:     "bg-blue-500/10",
    },
    {
      label:  "Total nodes",
      value:  overview.totalNodes,
      icon:   Brain,
      color:  "text-purple-500",
      bg:     "bg-purple-500/10",
    },
    {
      label:  "Flashcards",
      value:  overview.totalFlashcards,
      icon:   BookOpen,
      color:  "text-amber-500",
      bg:     "bg-amber-500/10",
    },
    {
      label:  "Quizzes taken",
      value:  overview.totalSessions,
      icon:   Target,
      color:  "text-green-500",
      bg:     "bg-green-500/10",
    },
  ];

  const weekColor = overview.weekAvg >= 80
    ? "text-green-500" : overview.weekAvg >= 50
    ? "text-yellow-500" : "text-red-500";

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-5 flex items-center gap-5">
        <div className="flex-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">This week</p>
          <p className="text-2xl font-semibold mt-1">
            <span className={weekColor}>{overview.weekAvg}%</span>
            <span className="text-sm text-muted-foreground font-normal ml-2">average score</span>
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {overview.weekSessions} quiz session{overview.weekSessions !== 1 ? "s" : ""} completed
          </p>
        </div>

        <svg width="64" height="64" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="26" fill="none" stroke="currentColor"
            strokeWidth="6" className="text-border" />
          <circle cx="32" cy="32" r="26" fill="none"
            stroke={overview.weekAvg >= 80 ? "#22c55e" : overview.weekAvg >= 50 ? "#f59e0b" : "#ef4444"}
            strokeWidth="6"
            strokeDasharray={`${(overview.weekAvg / 100) * 2 * Math.PI * 26} ${2 * Math.PI * 26}`}
            strokeLinecap="round"
            transform="rotate(-90 32 32)" />
          <text x="32" y="37" textAnchor="middle" fontSize="14" fontWeight="700"
            fill={overview.weekAvg >= 80 ? "#22c55e" : overview.weekAvg >= 50 ? "#f59e0b" : "#ef4444"}>
            {overview.weekAvg}
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div>
              <p className="text-lg font-semibold leading-none">{value}</p>
              <p className="text-xs text-muted-foreground mt-1">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}