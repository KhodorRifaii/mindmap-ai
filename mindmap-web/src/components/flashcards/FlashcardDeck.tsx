"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Loader2, RotateCcw, ArrowRight, Send } from "lucide-react";
import type { Flashcard } from "@/types/map";

interface Card extends Flashcard {
  type?: "mcq" | "typed";
  options?: string[];
  acceptable?: string[];
}

interface Props {
  flashcards: Card[];
  onComplete: (results: { flashcardId: string; isCorrect: boolean }[]) => void;
}

const border   = "rgba(139,92,246,.18)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function FlashcardDeck({ flashcards, onComplete }: Props) {
  const [index,    setIndex]    = useState(0);
  const [typed,    setTyped]    = useState("");
  const [picked,   setPicked]   = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [verdict,  setVerdict]  = useState<null | { correct: boolean }>(null);
  const [results,  setResults]  = useState<{ flashcardId: string; isCorrect: boolean }[]>([]);
  const [done,     setDone]     = useState(false);

  const card  = flashcards[index];
  const total = flashcards.length;
  const correct = results.filter((r) => r.isCorrect).length;
  const isMcq = (card?.type ?? (card?.options?.length ? "mcq" : "typed")) === "mcq";

  const options = useMemo(() => (card?.options ? shuffle(card.options) : []), [card?.id]);

  const submit = async () => {
    if (verdict) return;
    if (isMcq) {
      if (!picked) return;
      setVerdict({ correct: picked.trim().toLowerCase() === card.answer.trim().toLowerCase() });
      return;
    }
    if (!typed.trim()) return;
    setChecking(true);
    let ok = false;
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
      ok = !!data.correct;
    } catch {
      ok = false;
    }
    setChecking(false);
    setVerdict({ correct: ok });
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
    const pct = Math.round((correct / total) * 100);
    const tone = pct >= 80 ? "#4ade80" : pct >= 50 ? "#fbbf24" : "#f87171";
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24, textAlign: "center", padding: "2rem 0" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.6rem", fontWeight: 800, color: tone, background: `${tone}1f`, border: `1px solid ${tone}55` }}>
          {pct}%
        </div>
        <div>
          <p style={{ fontSize: "1.1rem", fontWeight: 700, color: "#f0ebff" }}>Quiz complete</p>
          <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.5)", marginTop: 4 }}>{correct} of {total} correct</p>
        </div>
        <button
          onClick={() => { setIndex(0); setResults([]); setDone(false); setTyped(""); setPicked(null); }}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 10, padding: ".55rem 1rem", fontSize: ".85rem", fontWeight: 600, color: "#c4b5fd", background: "rgba(255,255,255,.03)", border: `1px solid ${border}`, cursor: "pointer" }}
        >
          <RotateCcw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, width: "100%", maxWidth: 560, margin: "0 auto" }}>
      <div style={{ width: "100%", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ flex: 1, background: "rgba(255,255,255,.08)", borderRadius: 99, height: 6 }}>
          <div style={{ background: gradient, height: 6, borderRadius: 99, transition: "width .3s", width: `${(index / total) * 100}%` }} />
        </div>
        <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.5)", flexShrink: 0 }}>{index + 1} / {total}</span>
      </div>

      <motion.div
        key={card.id}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        style={{ borderRadius: 18, padding: "1.75rem", background: "rgba(255,255,255,.03)", border: `1px solid ${border}` }}
      >
        <p style={{ fontSize: ".68rem", color: "rgba(167,139,250,.6)", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 10 }}>
          {isMcq ? "Choose the answer" : "Type your answer"}
        </p>
        <p style={{ fontSize: "1.05rem", fontWeight: 500, lineHeight: 1.55, color: "#f0ebff" }}>{card.question}</p>

        {isMcq ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 18 }}>
            {options.map((opt) => {
              const isPicked = picked === opt;
              const isAnswer = opt.trim().toLowerCase() === card.answer.trim().toLowerCase();
              let bg = "rgba(255,255,255,.03)", bd = border, col = "#f0ebff";
              if (verdict) {
                if (isAnswer) { bg = "rgba(74,222,128,.12)"; bd = "rgba(74,222,128,.5)"; col = "#4ade80"; }
                else if (isPicked) { bg = "rgba(248,113,113,.12)"; bd = "rgba(248,113,113,.5)"; col = "#f87171"; }
              } else if (isPicked) { bg = "rgba(139,92,246,.14)"; bd = "rgba(139,92,246,.5)"; }
              return (
                <button key={opt} disabled={!!verdict} onClick={() => setPicked(opt)}
                  style={{ textAlign: "left", padding: ".75rem 1rem", borderRadius: 12, background: bg, border: `1px solid ${bd}`, color: col, fontSize: ".9rem", cursor: verdict ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, transition: "all .15s" }}>
                  <span>{opt}</span>
                  {verdict && isAnswer && <Check className="w-4 h-4" style={{ color: "#4ade80", flexShrink: 0 }} />}
                  {verdict && isPicked && !isAnswer && <X className="w-4 h-4" style={{ color: "#f87171", flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
        ) : (
          <div style={{ marginTop: 18 }}>
            <textarea
              rows={2}
              value={typed}
              disabled={!!verdict}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
              placeholder="Type your answer…"
              style={{ width: "100%", resize: "none", borderRadius: 12, border: `1px solid ${border}`, background: "rgba(255,255,255,.03)", padding: ".7rem .9rem", fontSize: ".9rem", color: "#f0ebff", outline: "none" }}
            />
            <AnimatePresence>
              {verdict && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  style={{ marginTop: 12, padding: ".75rem 1rem", borderRadius: 12, background: verdict.correct ? "rgba(74,222,128,.1)" : "rgba(248,113,113,.1)", border: `1px solid ${verdict.correct ? "rgba(74,222,128,.3)" : "rgba(248,113,113,.3)"}` }}
                >
                  <p style={{ fontSize: ".75rem", fontWeight: 600, color: verdict.correct ? "#4ade80" : "#f87171", marginBottom: 4 }}>
                    {verdict.correct ? "Correct!" : "Not quite"}
                  </p>
                  <p style={{ fontSize: ".8rem", color: "rgba(196,181,253,.7)" }}>Expected: {card.answer}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        {!verdict ? (
          <button
            onClick={submit}
            disabled={checking || (isMcq ? !picked : !typed.trim())}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 12, padding: ".7rem 1.3rem", fontSize: ".85rem", fontWeight: 600, color: "#0a0118", background: gradient, border: "none", cursor: "pointer", opacity: (checking || (isMcq ? !picked : !typed.trim())) ? .5 : 1 }}
          >
            {checking ? <><Loader2 className="w-4 h-4 animate-spin" /> Checking…</> : <><Send className="w-4 h-4" /> Submit</>}
          </button>
        ) : (
          <button
            onClick={next}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 12, padding: ".7rem 1.3rem", fontSize: ".85rem", fontWeight: 600, color: "#0a0118", background: gradient, border: "none", cursor: "pointer" }}
          >
            {index + 1 >= total ? "Finish" : "Next"} <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}