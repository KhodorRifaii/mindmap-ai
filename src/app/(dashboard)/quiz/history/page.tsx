"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, History, ArrowRight } from "lucide-react";
import { timeAgo } from "@/lib/utils";

interface SessionRow {
  id: string;
  mapId: string;
  mapTitle?: string;
  score: number;
  total: number;
  completedAt: string;
}

export default function QuizHistoryPage() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/sessions");
        const data = res.ok ? await res.json() : { sessions: [] };
        setSessions(data.sessions ?? []);
      } catch {/* ignore */}
      setLoading(false);
    })();
  }, []);

  return (
    <div style={{ minHeight: "100%", padding: "2rem 1.5rem", color: "#f0ebff" }}>
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <History className="w-5 h-5" style={{ color: "#a78bfa" }} />
          <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>Quiz History</h1>
        </div>
        <p style={{ fontSize: ".9rem", color: "rgba(196,181,253,.5)", marginBottom: 28 }}>Your past quiz sessions</p>

        {loading && (
          <div style={{ display: "flex", justifyContent: "center", padding: "3rem 0" }}>
            <Loader2 className="w-7 h-7 animate-spin" style={{ color: "#a78bfa" }} />
          </div>
        )}

        {!loading && sessions.length === 0 && (
          <div style={{ textAlign: "center", padding: "3rem 0" }}>
            <p style={{ color: "rgba(196,181,253,.5)", fontSize: ".9rem", marginBottom: 16 }}>No quiz sessions yet.</p>
            <Link href="/study" style={{ color: "#a78bfa", fontSize: ".85rem", fontWeight: 600 }}>Start studying →</Link>
          </div>
        )}

        {!loading && sessions.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {sessions.map((s) => {
              const pct = s.total ? Math.round((s.score / s.total) * 100) : 0;
              const tone = pct >= 80 ? "#4ade80" : pct >= 50 ? "#fbbf24" : "#f87171";
              return (
                <Link
                  key={s.id}
                  href={`/quiz/${s.mapId}`}
                  style={{ display: "flex", alignItems: "center", gap: 16, padding: "1rem 1.1rem", borderRadius: 14, background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.14)", textDecoration: "none" }}
                >
                  <div style={{ width: 46, height: 46, borderRadius: "50%", border: `2px solid ${tone}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <span style={{ fontSize: ".75rem", fontWeight: 700, color: tone }}>{pct}%</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: ".9rem", fontWeight: 600, color: "#f0ebff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {s.mapTitle ?? "Untitled map"}
                    </p>
                    <p style={{ fontSize: ".75rem", color: "rgba(196,181,253,.45)", marginTop: 2 }}>
                      {s.score}/{s.total} correct · {timeAgo(s.completedAt)}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4" style={{ color: "rgba(167,139,250,.4)", flexShrink: 0 }} />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}