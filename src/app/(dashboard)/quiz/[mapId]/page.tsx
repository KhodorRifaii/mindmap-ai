"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, Sparkles, ArrowLeft } from "lucide-react";
import FlashcardDeck from "@/components/flashcards/FlashcardDeck";
import type { Flashcard } from "@/types/map";

export default function QuizSessionPage() {
  const { mapId } = useParams<{ mapId: string }>();
  const router = useRouter();

  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [mapTitle,   setMapTitle]   = useState("");
  const [status,     setStatus]     = useState<"loading" | "generating" | "ready" | "error">("loading");
  const [message,    setMessage]    = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        try {
          const mapRes = await fetch(`/api/maps/${mapId}`);
          if (mapRes.ok) {
            const m = await mapRes.json();
            if (!cancelled) setMapTitle(m.map?.title ?? m.title ?? "");
          }
        } catch {}

        const res = await fetch(`/api/flashcards?mapId=${mapId}`);
        const data = res.ok ? await res.json() : { flashcards: [] };
        let cards: Flashcard[] = data.flashcards ?? [];

        if (cards.length === 0) {
          if (!cancelled) setStatus("generating");
          const gen = await fetch("/api/ai/generate-quiz", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mapId }),
          });
          const genData = await gen.json();
          if (!gen.ok) throw new Error(genData.error ?? "Failed to generate quiz");
          cards = genData.flashcards ?? [];
        }

        if (cards.length === 0) throw new Error("No flashcards available for this map.");
        if (!cancelled) { setFlashcards(cards); setStatus("ready"); }
      } catch (err: any) {
        if (!cancelled) { setMessage(err.message ?? "Something went wrong."); setStatus("error"); }
      }
    })();
    return () => { cancelled = true; };
  }, [mapId]);

  const handleComplete = async (results: { flashcardId: string; isCorrect: boolean }[]) => {
    const score = results.filter((r) => r.isCorrect).length;
    const total = results.length;
    try {
      await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mapId, score, total, answers: results }),
      });
    } catch {}
    const pct = Math.round((score / total) * 100);
    router.push(`/quiz/${mapId}/results?score=${score}&total=${total}&pct=${pct}`);
  };

  return (
    <div style={{ minHeight: "100%", padding: "2rem 1.5rem", color: "#f0ebff" }}>
      <div style={{ maxWidth: 640, margin: "0 auto" }}>
        <button
          onClick={() => router.push("/study")}
          style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".8rem", color: "rgba(196,181,253,.6)", background: "transparent", border: "none", cursor: "pointer", marginBottom: 24 }}
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Study
        </button>

        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>Quiz Session</h1>
          {mapTitle && <p style={{ fontSize: ".9rem", color: "rgba(196,181,253,.5)", marginTop: 4 }}>{mapTitle}</p>}
        </div>

        {(status === "loading" || status === "generating") && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "4rem 0" }}>
            {status === "generating"
              ? <Sparkles className="w-8 h-8" style={{ color: "#a78bfa" }} />
              : <Loader2 className="w-8 h-8 animate-spin" style={{ color: "#a78bfa" }} />}
            <p style={{ fontSize: ".9rem", color: "rgba(196,181,253,.6)" }}>
              {status === "generating" ? "Generating quiz with AI…" : "Loading your quiz…"}
            </p>
          </div>
        )}

        {status === "error" && (
          <div style={{ padding: "3rem 0", textAlign: "center" }}>
            <p style={{ color: "#f87171", fontSize: ".9rem", marginBottom: 16 }}>{message}</p>
            <button
              onClick={() => router.push("/study")}
              style={{ borderRadius: 10, padding: ".55rem 1.1rem", fontSize: ".85rem", fontWeight: 600, color: "#c4b5fd", background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.18)", cursor: "pointer" }}
            >
              Back to Study
            </button>
          </div>
        )}

        {status === "ready" && (
          <FlashcardDeck flashcards={flashcards} onComplete={handleComplete} />
        )}
      </div>
    </div>
  );
}