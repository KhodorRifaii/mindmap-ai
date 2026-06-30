"use client";

import { useState, useMemo } from "react";
import { Check, X, Loader2, RotateCcw, ArrowRight, Send } from "lucide-react";

interface Card {
  id: string;
  type?: "mcq" | "typed";
  question: string;
  answer: string;
  options?: string[];
  acceptable?: string[];
}

interface Props {
  flashcards: Card[];
  onComplete: (results: { flashcardId: string; isCorrect: boolean }[]) => void;
}

const border   = "rgba(139,92,246,.2)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";
const glass: React.CSSProperties = {
  background: "rgba(255,255,255,.05)",
  backdropFilter: "blur(16px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)",
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function QuizRunner({ flashcards, onComplete }: Props) {
  const [index,    setIndex]    = useState(0);
  const [typed,    setTyped]    = useState("");
  const [picked,   setPicked]   = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [verdict,  setVerdict]  = useState<null | { correct: boolean }>(null);
  const [results,  setResults]  = useState<{ flashcardId: string; isCorrect: boolean }[]>([]);
  const [done,     setDone]     = useState(false);

  const card  = flashcards[index];
  const total = flashcards.length;
  const isMcq = (card?.type ?? (card?.options?.length ? "mcq" : "typed")) === "mcq";

  const options = useMemo(
    () => (card?.options ? shuffle(card.options) : []),
    [card?.id]
  );

  const submit = async () => {
    if (verdict) return;
    let correct = false;

    if (isMcq) {
      if (!picked) return;
      correct = picked.trim().toLowerCase() === card.answer.trim().toLowerCase();
      setVerdict({ correct });
    } else {
      if (!typed.trim()) return;
      setChecking(true);
      try {
        const res = await fetch("/api/ai/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: card.question,
            userAnswer: typed,
            correctAnswer: card.answer,
            acceptable: card.acceptable ?? [],
          }),
        });
        const data = res.ok ? await res.json() : { correct: false };
        correct = !!data.correct;
      } catch {
        correct = false;
      }
      setChecking(false);
      setVerdict({ correct });
    }
  };

  const next = () => {
    const res = [...results, { flashcardId: card.id, isCorrect: verdict!.correct }];
    setResults(res);
    setVerdict(null);
    setTyped("");
    setPicked(null);
    if (index + 1 >= total) { setDone(true); onComplete(res); }
    else setIndex((i) => i + 1);
  };

  if (done) {
    const correct = results.filter((r) => r.isCorrect).length;
    const pct = Math.round((correct / total) * 100);
    const tone = pct >= 80 ? "#4ade80" : pct >= 50 ? "#fbbf24" : "#f87171";
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, padding: "2rem 0", textAlign: "center" }}>
        <div style={{ width: 84, height: 84, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.6rem", fontWeight: 800, color: tone, background: `${tone}1f`, border: `1px solid ${tone}55` }}>
          {pct}%
        </div>
        <div>
          <p style={{ fontSize: "1.1rem", fontWeight: 700, color: "#f0ebff" }}>Quiz complete</p>
          <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.5)", marginTop: 4 }}>{correct} of {total} correct</p>
        </div>
        <button onClick={() => { setIndex(0); setResults([]); setDone(false); }}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 10, padding: ".55rem 1rem", fontSize: ".85rem", fontWeight: 600, color: "#c4b5fd", ...glass, border: `1px solid ${border}`, cursor: "pointer" }}>
          <RotateCcw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, width: "100%", maxWidth: 560, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ flex: 1, background: "rgba(255,255,255,.08)", borderRadius: 99, height: 6 }}>
          <div style={{ background: gradient, height: 6, borderRadius: 99, transition: "width .3s", width: `${(index / total) * 100}%` }} />
        </div>
        <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.5)" }}>{index + 1} / {total}</span>
      </div>

      <div style={{ borderRadius: 18, padding: "1.75rem", ...glass, border: `1px solid ${border}` }}>
        <p style={{ fontSize: ".68rem", color: "rgba(167,139,250,.6)", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 10 }}>
          {isMcq ? "Choose the answer" : "Type your answer"}
        </p>
        <p style={{ fontSize: "1.05rem", fontWeight: 500, lineHeight: 1.55, color: "#f0ebff" }}>{card.question}</p>

        {isMcq ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 18 }}>
            {options.map((opt) => {
              const isPicked = picked === opt;
              const isAnswer = opt.trim().toLowerCase() === card.answer.trim().toLowerCase();
              let bg = "rgba(255,255,255,.04)", bd = border, col = "#f0ebff";
              if (verdict) {
                if (isAnswer) { bg = "rgba(74,222,128,.12)"; bd = "rgba(74,222,128,.5)"; col = "#4ade80"; }
                else if (isPicked) { bg = "rgba(248,113,113,.12)"; bd = "rgba(248,113,113,.5)"; col = "#f87171"; }
              } else if (isPicked) { bg = "rgba(139,92,246,.14)"; bd = "rgba(139,92,246,.5)"; }
              return (
                <button key={opt} disabled={!!verdict} onClick={() => setPicked(opt)}
                  style={{ textAlign: "left", padding: ".75rem 1rem", borderRadius: 12, background: bg, border: `1px solid ${bd}`, color: col, fontSize: ".9rem", cursor: verdict ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  {opt}
                  {verdict && isAnswer && <Check className="w-4 h-4" style={{ color: "#4ade80" }} />}
                  {verdict && isPicked && !isAnswer && <X className="w-4 h-4" style={{ color: "#f87171" }} />}
                </button>
              );
            })}
          </div>
        ) : (
          <div style={{ marginTop: 18 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <textarea
                rows={2}
                value={typed}
                disabled={!!verdict}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
                placeholder="Type your answer…"
                style={{ flex: 1, resize: "none", borderRadius: 12, border: `1px solid ${border}`, background: "rgba(255,255,255,.04)", padding: ".7rem .9rem", fontSize: ".9rem", color: "#f0ebff", outline: "none" }}
              />
            </div>
            {verdict && (
              <div style={{ marginTop: 12, padding: ".75rem 1rem", borderRadius: 12, background: verdict.correct ? "rgba(74,222,128,.1)" : "rgba(248,113,113,.1)", border: `1px solid ${verdict.correct ? "rgba(74,222,128,.3)" : "rgba(248,113,113,.3)"}` }}>
                <p style={{ fontSize: ".75rem", fontWeight: 600, color: verdict.correct ? "#4ade80" : "#f87171", marginBottom: 4 }}>
                  {verdict.correct ? "Correct!" : "Not quite"}
                </p>
                <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.7)" }}>
                  Expected: {card.answer}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        {!verdict ? (
          <button onClick={submit} disabled={checking || (isMcq ? !picked : !typed.trim())}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 12, padding: ".7rem 1.3rem", fontSize: ".85rem", fontWeight: 600, color: "#0a0118", background: gradient, border: "none", cursor: "pointer", opacity: (checking || (isMcq ? !picked : !typed.trim())) ? .5 : 1 }}>
            {checking ? <><Loader2 className="w-4 h-4 animate-spin" /> Checking…</> : <><Send className="w-4 h-4" /> Submit</>}
          </button>
        ) : (
          <button onClick={next}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 12, padding: ".7rem 1.3rem", fontSize: ".85rem", fontWeight: 600, color: "#0a0118", background: gradient, border: "none", cursor: "pointer" }}>
            {index + 1 >= total ? "Finish" : "Next"} <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}