"use client";

import Link from "next/link";
import { TrendingUp, TrendingDown, Minus, BookOpen } from "lucide-react";
import { timeAgo } from "@/lib/utils";
import type { MapMastery } from "@/types/analytics";

interface Props {
  maps: MapMastery[];
}

function MasteryRing({ value }: { value: number }) {
  const r          = 18;
  const circ       = 2 * Math.PI * r;
  const strokeDash = (value / 100) * circ;
  const color      = value >= 80 ? "#22c55e" : value >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <svg width="48" height="48" viewBox="0 0 48 48">
      <circle cx="24" cy="24" r={r} fill="none" stroke="currentColor"
        strokeWidth="4" className="text-border" />
      <circle cx="24" cy="24" r={r} fill="none" stroke={color}
        strokeWidth="4" strokeDasharray={`${strokeDash} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 24 24)" />
      <text x="24" y="28" textAnchor="middle"
        fontSize="11" fontWeight="600" fill={color}>
        {value}%
      </text>
    </svg>
  );
}

export default function MasteryHeatmap({ maps }: Props) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4">
        <p className="text-sm font-semibold">Map mastery</p>
        <p className="text-xs text-muted-foreground mt-0.5">Average quiz score per map</p>
      </div>

      {maps.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 gap-2">
          <BookOpen className="w-8 h-8 text-muted-foreground/40" />
          <p className="text-xs text-muted-foreground">No quiz data yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {maps.map((m) => (
            <Link key={m.id} href={`/maps/${m.id}`}
              className="flex items-center gap-4 p-3 rounded-lg hover:bg-accent/50 transition-colors group">
              <MasteryRing value={m.mastery} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{m.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {m.nodes} nodes · {m.sessions} quiz{m.sessions !== 1 ? "zes" : ""}
                  {m.lastStudied && ` · ${timeAgo(m.lastStudied)}`}
                </p>
              </div>
              {m.trend > 5 ? (
                <TrendingUp className="w-4 h-4 text-green-500 shrink-0" />
              ) : m.trend < -5 ? (
                <TrendingDown className="w-4 h-4 text-red-500 shrink-0" />
              ) : (
                <Minus className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}