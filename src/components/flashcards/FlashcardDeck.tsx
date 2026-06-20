"use client";

import { useState, useRef, useLayoutEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, RotateCcw, CheckCircle, XCircle } from "lucide-react";
import type { Flashcard } from "@/types/map";

interface Props {
  flashcards: Flashcard[];
  onComplete: (results: { flashcardId: string; isCorrect: boolean }[]) => void;
}

const border   = "rgba(139,92,246,.18)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";

const faceBase: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  borderRadius: 18,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
  WebkitTransform: "translateZ(0)",
  overflow: "hidden",
};

const MIN_H = 220;

export default function FlashcardDeck({ flashcards, onComplete }: Props) {
  const [index,   setIndex]   = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<{ flashcardId: string; isCorrect: boolean }[]>([]);
  const [done,    setDone]    = useState(false);
  const [cardH,   setCardH]   = useState(MIN_H);

  const frontRef = useRef<HTMLDivElement>(null);
  const backRef  = useRef<HTMLDivElement>(null);

  const card    = flashcards[index];
  const total   = flashcards.length;
  const correct = results.filter((r) => r.isCorrect).length;

  // Measure both faces' natural content height and size the card to the visible one.
  useLayoutEffect(() => {
    const measure = (el: HTMLDivElement | null) => {
      if (!el) return MIN_H;
      const inner = el.firstElementChild as HTMLElement | null;
      return inner ? inner.scrollHeight + 48 : MIN_H; // 48 = vertical padding
    };
    const target = flipped ? measure(backRef.current) : measure(frontRef.current);
    setCardH(Math.max(MIN_H, target));
  }, [index, flipped, card]);

  const answer = (isCorrect: boolean) => {
    const next = [...results, { flashcardId: card.id, isCorrect }];
    setResults(next);
    setFlipped(false);
    if (index + 1 >= total) {
      setDone(true);
      onComplete(next);
    } else {
      setTimeout(() => setIndex((i) => i + 1), 250);
    }
  };

  if (done) {
    const pct = Math.round((correct / total) * 100);
    const tone = pct >= 80 ? "#4ade80" : pct >= 50 ? "#fbbf24" : "#f87171";
    const toneBg = pct >= 80 ? "rgba(74,222,128,.12)" : pct >= 50 ? "rgba(251,191,36,.12)" : "rgba(248,113,113,.12)";
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24, textAlign: "center", padding: "2rem 0" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.6rem", fontWeight: 800, color: tone, background: toneBg, border: `1px solid ${tone}33` }}>
          {pct}%
        </div>
        <div>
          <p style={{ fontSize: "1.1rem", fontWeight: 700, color: "#f0ebff" }}>Quiz complete</p>
          <p style={{ fontSize: ".85rem", color: "rgba(196,181,253,.5)", marginTop: 4 }}>{correct} of {total} correct</p>
        </div>
        <button
          onClick={() => { setIndex(0); setFlipped(false); setResults([]); setDone(false); }}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 10, padding: ".55rem 1rem", fontSize: ".85rem", fontWeight: 600, color: "#c4b5fd", background: "rgba(255,255,255,.03)", border: `1px solid ${border}`, cursor: "pointer" }}
        >
          <RotateCcw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  // inner wrapper holds the actual content; it's what we measure + scroll
  const innerStyle: React.CSSProperties = {
    width: "100%",
    maxHeight: "60vh",
    overflowY: "auto",
    padding: "1.5rem 2rem",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24, width: "100%", maxWidth: 560, margin: "0 auto" }}>
      {/* Progress */}
      <div style={{ width: "100%", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ flex: 1, background: "rgba(255,255,255,.08)", borderRadius: 99, height: 6 }}>
          <div style={{ background: gradient, height: 6, borderRadius: 99, transition: "width .3s", width: `${(index / total) * 100}%` }} />
        </div>
        <span style={{ fontSize: ".72rem", color: "rgba(196,181,253,.5)", flexShrink: 0 }}>{index + 1} / {total}</span>
      </div>

      {/* Card — height animates to fit the visible face */}
      <motion.div
        animate={{ height: cardH }}
        transition={{ duration: 0.35, ease: "easeInOut" }}
        style={{ width: "100%", minHeight: MIN_H, cursor: "pointer", perspective: 1200 }}
        onClick={() => setFlipped((f) => !f)}
      >
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
          style={{ transformStyle: "preserve-3d", position: "relative", width: "100%", height: "100%" }}
        >
          {/* Front */}
          <div ref={frontRef} style={{ ...faceBase, background: "rgba(255,255,255,.03)", border: `1px solid ${border}` }}>
            <div style={innerStyle}>
              <p style={{ fontSize: ".7rem", color: "rgba(167,139,250,.6)", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 12 }}>Question</p>
              <p style={{ fontSize: "1rem", fontWeight: 500, lineHeight: 1.6, color: "#f0ebff" }}>{card.question}</p>
              <p style={{ fontSize: ".7rem", color: "rgba(196,181,253,.4)", marginTop: 16 }}>Tap to reveal answer</p>
            </div>
          </div>

          {/* Back */}
          <div ref={backRef} style={{ ...faceBase, transform: "rotateY(180deg)", background: "rgba(139,92,246,.08)", border: "1px solid rgba(139,92,246,.3)" }}>
            <div style={innerStyle}>
              <p style={{ fontSize: ".7rem", color: "#a78bfa", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 12 }}>Answer</p>
              <p style={{ fontSize: "1rem", lineHeight: 1.6, color: "#f0ebff" }}>{card.answer}</p>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Answer buttons */}
      <AnimatePresence>
        {flipped && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            style={{ display: "flex", gap: 12, width: "100%" }}
          >
            <button
              onClick={() => answer(false)}
              style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 12, padding: ".75rem 1rem", fontSize: ".85rem", fontWeight: 600, color: "#f87171", background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.25)", cursor: "pointer", transition: "background .2s" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(248,113,113,.18)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(248,113,113,.1)")}
            >
              <XCircle className="w-4 h-4" /> Still learning
            </button>
            <button
              onClick={() => answer(true)}
              style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 12, padding: ".75rem 1rem", fontSize: ".85rem", fontWeight: 600, color: "#4ade80", background: "rgba(74,222,128,.1)", border: "1px solid rgba(74,222,128,.25)", cursor: "pointer", transition: "background .2s" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(74,222,128,.18)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(74,222,128,.1)")}
            >
              <CheckCircle className="w-4 h-4" /> Got it
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nav */}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          disabled={index === 0}
          onClick={() => { setIndex((i) => i - 1); setFlipped(false); }}
          style={{ padding: 8, borderRadius: 10, border: `1px solid ${border}`, background: "rgba(255,255,255,.03)", color: "rgba(196,181,253,.6)", cursor: index === 0 ? "default" : "pointer", opacity: index === 0 ? .3 : 1 }}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          disabled={index >= total - 1}
          onClick={() => { setIndex((i) => i + 1); setFlipped(false); }}
          style={{ padding: 8, borderRadius: 10, border: `1px solid ${border}`, background: "rgba(255,255,255,.03)", color: "rgba(196,181,253,.6)", cursor: index >= total - 1 ? "default" : "pointer", opacity: index >= total - 1 ? .3 : 1 }}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}