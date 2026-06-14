"use client";

import { timeAgo } from "@/lib/utils";
import type { RecentSession } from "@/types/analytics";

interface Props {
  sessions: RecentSession[];
}

export default function ScoreHistory({ sessions }: Props) {
  if (sessions.length === 0) return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-sm font-semibold mb-1">Recent quizzes</p>
      <p className="text-xs text-muted-foreground">No quiz sessions yet.</p>
    </div>
  );

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-sm font-semibold mb-4">Recent quizzes</p>
      <div className="space-y-2">
        {sessions.map((s) => {
          const color = s.pct >= 80 ? "text-green-500" : s.pct >= 50 ? "text-yellow-500" : "text-red-500";
          const bg    = s.pct >= 80 ? "bg-green-500" : s.pct >= 50 ? "bg-yellow-500" : "bg-red-500";
          return (
            <div key={s.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
              <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center shrink-0 ${
                s.pct >= 80 ? "border-green-500" : s.pct >= 50 ? "border-yellow-500" : "border-red-500"
              }`}>
                <span className={`text-xs font-bold ${color}`}>{s.pct}%</span>
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{s.mapTitle}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="flex-1 h-1 bg-border rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${bg}`} style={{ width: `${s.pct}%` }} />
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {s.score}/{s.total}
                  </span>
                </div>
              </div>

              <span className="text-xs text-muted-foreground shrink-0">{timeAgo(s.completedAt)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}