"use client";

import type { DailyActivity } from "@/types/analytics";

interface Props {
  data: DailyActivity[];
}

export default function ActivityChart({ data }: Props) {
  const maxSessions = Math.max(...data.map((d) => d.sessions), 1);
  const visible = data.slice(-14);

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-sm font-semibold">Study activity</p>
          <p className="text-xs text-muted-foreground mt-0.5">Sessions per day — last 14 days</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary/80 inline-block" /> Sessions
          </span>
        </div>
      </div>

      <div className="flex items-end gap-1.5 h-32">
        {visible.map((day) => {
          const height = day.sessions === 0 ? 2 : Math.max(8, (day.sessions / maxSessions) * 128);
          return (
            <div key={day.date} className="flex-1 flex flex-col items-center gap-1 group relative">
              <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-10 pointer-events-none">
                <div className="bg-foreground text-background text-xs px-2 py-1 rounded whitespace-nowrap">
                  {day.sessions} session{day.sessions !== 1 ? "s" : ""}
                  {day.avgScore > 0 ? ` · ${day.avgScore}% avg` : ""}
                </div>
              </div>
              <div
                className={`w-full rounded-t-sm transition-all ${
                  day.sessions === 0 ? "bg-border" : "bg-primary/80 hover:bg-primary"
                }`}
                style={{ height }}
              />
            </div>
          );
        })}
      </div>

      <div className="flex gap-1.5 mt-2">
        {visible.map((day, i) => (
          <div key={day.date} className="flex-1 text-center">
            {i % 2 === 0 && (
              <span className="text-[10px] text-muted-foreground">{day.date.split(" ")[1]}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}