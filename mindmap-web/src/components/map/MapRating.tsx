"use client";

import { useEffect, useState } from "react";
import { Star, Loader2 } from "lucide-react";

type RatingData = {
  average: number;
  count: number;
  mine: number | null;
};

export default function MapRating({ mapId }: { mapId: string }) {
  const [data, setData] = useState<RatingData | null>(null);
  const [hover, setHover] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/maps/${mapId}/rate`)
      .then((r) => r.json())
      .then((d) => { if (alive) setData({ average: d.average ?? 0, count: d.count ?? 0, mine: d.mine ?? null }); })
      .catch(() => { if (alive) setData({ average: 0, count: 0, mine: null }); });
    return () => { alive = false; };
  }, [mapId]);

  const submit = async (value: number) => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    const prev = data;
    setData((d) => (d ? { ...d, mine: value } : d));
    try {
      const res = await fetch(`/api/maps/${mapId}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });
      if (!res.ok) {
        let msg = "Couldn't save your rating.";
        if (res.status === 401) msg = "Sign in to rate this map";
        else if (res.status === 400) msg = "You can't rate your own map";
        try { const b = await res.json(); if (b?.error) msg = b.error; } catch {}
        setData(prev);
        setError(msg);
        return;
      }
      const d = await res.json();
      setData({ average: d.average ?? value, count: d.count ?? 1, mine: d.mine ?? value });
    } catch {
      setData(prev);
      setError("Couldn't save your rating.");
    } finally {
      setSubmitting(false);
    }
  };

  const active = hover || data?.mine || 0;
  const avg = data?.average ?? 0;
  const count = data?.count ?? 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div
          style={{ display: "inline-flex", alignItems: "center", gap: 2 }}
          onMouseLeave={() => setHover(0)}
        >
          {[1, 2, 3, 4, 5].map((n) => {
            const filled = n <= active;
            return (
              <button
                key={n}
                disabled={submitting}
                onMouseEnter={() => setHover(n)}
                onClick={() => submit(n)}
                aria-label={`Rate ${n} star${n > 1 ? "s" : ""}`}
                style={{
                  background: "none", border: "none", padding: 2, cursor: submitting ? "default" : "pointer",
                  lineHeight: 0, transition: "transform .15s",
                  transform: filled && hover === n ? "scale(1.18)" : "scale(1)",
                }}
              >
                <Star
                  className="w-5 h-5"
                  style={{
                    fill: filled ? "url(#pmStarGrad)" : "transparent",
                    color: filled ? "#a78bfa" : "rgba(196,181,253,.3)",
                    filter: filled ? "drop-shadow(0 0 6px rgba(167,139,250,.5))" : "none",
                    transition: "color .2s, fill .2s, filter .2s",
                  }}
                />
              </button>
            );
          })}
          <svg width="0" height="0" style={{ position: "absolute" }}>
            <defs>
              <linearGradient id="pmStarGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: "rgba(167,139,250,.7)" }} />}

        {data && (
          <span style={{ fontSize: ".74rem", color: "rgba(196,181,253,.5)" }}>
            {count > 0 ? (
              <>
                <span style={{ color: "#f0ebff", fontWeight: 700 }}>{avg.toFixed(1)}</span>
                {" "}· {count} rating{count === 1 ? "" : "s"}
              </>
            ) : (
              "Be the first to rate"
            )}
          </span>
        )}
      </div>

      {error && (
        <span style={{ fontSize: ".72rem", color: "rgba(248,113,113,.8)" }}>{error}</span>
      )}
    </div>
  );
}