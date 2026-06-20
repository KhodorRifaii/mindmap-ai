"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { gsap } from "gsap";
import { RotateCcw, Home, Trophy } from "lucide-react";

export default function QuizResultsPage() {
  const { mapId } = useParams<{ mapId: string }>();
  const router = useRouter();
  const params = useSearchParams();
  const ringRef = useRef<SVGCircleElement>(null);
  const pctRef  = useRef<HTMLParagraphElement>(null);

  const score = Number(params.get("score") ?? 0);
  const total = Number(params.get("total") ?? 0);
  const pct   = Number(params.get("pct") ?? (total ? Math.round((score / total) * 100) : 0));

  const tone = pct >= 80 ? "#4ade80" : pct >= 50 ? "#fbbf24" : "#f87171";
  const msg  = pct >= 80 ? "Excellent work!" : pct >= 50 ? "Good effort — keep going." : "Keep practicing.";

  useEffect(() => {
    const r = 52;
    const circ = 2 * Math.PI * r;
    if (ringRef.current) {
      const obj = { v: 0 };
      gsap.to(obj, { v: (pct / 100) * circ, duration: 1.2, ease: "power2.out",
        onUpdate: () => { if (ringRef.current) ringRef.current.style.strokeDasharray = `${obj.v} ${circ}`; } });
    }
    if (pctRef.current) {
      const obj = { v: 0 };
      gsap.to(obj, { v: pct, duration: 1.2, ease: "power2.out",
        onUpdate: () => { if (pctRef.current) pctRef.current.textContent = `${Math.round(obj.v)}%`; } });
    }
  }, [pct]);

  const r = 52, circ = 2 * Math.PI * r;

  return (
    <div style={{ minHeight: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem", color: "#f0ebff" }}>
      <div style={{ textAlign: "center", maxWidth: 420 }}>
        <div style={{ display: "inline-flex", marginBottom: 8, color: tone }}><Trophy className="w-7 h-7" /></div>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 700, marginBottom: 4 }}>Quiz complete</h1>
        <p style={{ fontSize: ".9rem", color: "rgba(196,181,253,.5)", marginBottom: 28 }}>{msg}</p>

        <div style={{ position: "relative", width: 140, height: 140, margin: "0 auto 28px" }}>
          <svg width="140" height="140" viewBox="0 0 140 140">
            <circle cx="70" cy="70" r={r} fill="none" stroke="rgba(139,92,246,.15)" strokeWidth="10" />
            <circle ref={ringRef} cx="70" cy="70" r={r} fill="none" stroke={tone} strokeWidth="10"
              strokeDasharray={`0 ${circ}`} strokeLinecap="round" transform="rotate(-90 70 70)" />
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <p ref={pctRef} style={{ fontSize: "1.8rem", fontWeight: 800, color: tone }}>0%</p>
            <p style={{ fontSize: ".75rem", color: "rgba(196,181,253,.5)" }}>{score} / {total} correct</p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <button
            onClick={() => router.push(`/quiz/${mapId}`)}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 12, padding: ".7rem 1.2rem", fontSize: ".85rem", fontWeight: 600, color: "#0a0118", background: "linear-gradient(120deg,#a78bfa,#22d3ee)", border: "none", cursor: "pointer" }}
          >
            <RotateCcw className="w-4 h-4" /> Retry quiz
          </button>
          <button
            onClick={() => router.push("/study")}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 12, padding: ".7rem 1.2rem", fontSize: ".85rem", fontWeight: 600, color: "#c4b5fd", background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.18)", cursor: "pointer" }}
          >
            <Home className="w-4 h-4" /> Study home
          </button>
        </div>
      </div>
    </div>
  );
}