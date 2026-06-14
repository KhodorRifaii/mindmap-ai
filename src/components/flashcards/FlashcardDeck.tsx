"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, RotateCcw, CheckCircle, XCircle } from "lucide-react";
import type { Flashcard } from "@/types/map";

interface Props {
  flashcards: Flashcard[];
  onComplete: (results: { flashcardId: string; isCorrect: boolean }[]) => void;
}

export default function FlashcardDeck({ flashcards, onComplete }: Props) {
  const [index,   setIndex]   = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<{ flashcardId: string; isCorrect: boolean }[]>([]);
  const [done,    setDone]    = useState(false);

  const card    = flashcards[index];
  const total   = flashcards.length;
  const correct = results.filter((r) => r.isCorrect).length;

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
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold
          ${pct >= 80 ? "bg-green-500/10 text-green-500" : pct >= 50 ? "bg-yellow-500/10 text-yellow-500" : "bg-red-500/10 text-red-500"}`}>
          {pct}%
        </div>
        <div>
          <p className="text-lg font-semibold">Quiz complete</p>
          <p className="text-sm text-muted-foreground mt-1">{correct} of {total} correct</p>
        </div>
        <button
          onClick={() => { setIndex(0); setFlipped(false); setResults([]); setDone(false); }}
          className="flex items-center gap-2 rounded-md border border-input px-4 py-2 text-sm hover:bg-accent transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-lg mx-auto">
      {/* Progress */}
      <div className="w-full flex items-center gap-3">
        <div className="flex-1 bg-muted rounded-full h-1.5">
          <div
            className="bg-primary h-1.5 rounded-full transition-all"
            style={{ width: `${((index) / total) * 100}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground shrink-0">{index + 1} / {total}</span>
      </div>

      {/* Card */}
      <div
        className="w-full cursor-pointer"
        style={{ perspective: 1200 }}
        onClick={() => setFlipped((f) => !f)}
      >
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
          style={{ transformStyle: "preserve-3d", position: "relative" }}
          className="w-full"
        >
          {/* Front */}
          <div
            className="w-full min-h-44 rounded-2xl border border-border bg-card p-8 flex flex-col items-center justify-center text-center"
            style={{ backfaceVisibility: "hidden" }}
          >
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-3">Question</p>
            <p className="text-base font-medium leading-relaxed">{card.question}</p>
            <p className="text-xs text-muted-foreground mt-4">Tap to reveal answer</p>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 w-full min-h-44 rounded-2xl border border-primary/30 bg-primary/5 p-8 flex flex-col items-center justify-center text-center"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <p className="text-xs text-primary uppercase tracking-wide mb-3">Answer</p>
            <p className="text-base leading-relaxed">{card.answer}</p>
          </div>
        </motion.div>
      </div>

      {/* Answer buttons — only show when flipped */}
      <AnimatePresence>
        {flipped && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="flex gap-3 w-full"
          >
            <button
              onClick={() => answer(false)}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-red-600 px-4 py-3 text-sm font-medium hover:bg-red-100 transition-colors dark:bg-red-950/20 dark:border-red-900"
            >
              <XCircle className="w-4 h-4" /> Still learning
            </button>
            <button
              onClick={() => answer(true)}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-green-200 bg-green-50 text-green-600 px-4 py-3 text-sm font-medium hover:bg-green-100 transition-colors dark:bg-green-950/20 dark:border-green-900"
            >
              <CheckCircle className="w-4 h-4" /> Got it
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nav */}
      <div className="flex gap-2">
        <button disabled={index === 0} onClick={() => { setIndex((i) => i - 1); setFlipped(false); }}
          className="p-2 rounded-md border border-input hover:bg-accent disabled:opacity-30 transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button disabled={index >= total - 1} onClick={() => { setIndex((i) => i + 1); setFlipped(false); }}
          className="p-2 rounded-md border border-input hover:bg-accent disabled:opacity-30 transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}