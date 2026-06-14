"use client";

import { useEffect, useState } from "react";
import { Loader2, Sparkles, BookOpen } from "lucide-react";
import FlashcardDeck from "@/components/flashcards/FlashcardDeck";
import type { Flashcard, KnowledgeMap } from "@/types/map";

export default function StudyPage() {
  const [maps,       setMaps]       = useState<KnowledgeMap[]>([]);
  const [selectedMap, setSelectedMap] = useState<string | null>(null);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [loading,    setLoading]    = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetch("/api/maps").then((r) => r.json()).then((d) => setMaps(d.maps ?? []));
  }, []);

  const loadFlashcards = async (mapId: string) => {
    setSelectedMap(mapId);
    setLoading(true);
    const res  = await fetch(`/api/flashcards?mapId=${mapId}`);
    const data = await res.json();
    setFlashcards(data.flashcards ?? []);
    setLoading(false);
  };

  const generateQuiz = async () => {
    if (!selectedMap) return;
    setGenerating(true);
    const res  = await fetch("/api/ai/quiz", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ mapId: selectedMap, count: 10 }),
    });
    const data = await res.json();
    setFlashcards(data.flashcards ?? []);
    setGenerating(false);
  };

  const saveSession = async (results: { flashcardId: string; isCorrect: boolean }[]) => {
    if (!selectedMap) return;
    const correct = results.filter((r) => r.isCorrect).length;
    await fetch("/api/quiz-sessions", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({
        mapId:   selectedMap,
        score:   correct,
        total:   results.length,
        answers: results,
      }),
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Study</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Review flashcards and test your knowledge</p>
      </div>

      {/* Map selector */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Choose a map</label>
        <select
          value={selectedMap ?? ""}
          onChange={(e) => loadFlashcards(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="" disabled>Select a map to study...</option>
          {maps.map((m) => (
            <option key={m.id} value={m.id}>{m.title}</option>
          ))}
        </select>
      </div>

      {selectedMap && (
        <div className="flex gap-2">
          <button
            onClick={generateQuiz}
            disabled={generating}
            className="flex items-center gap-2 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate new quiz
          </button>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : flashcards.length > 0 ? (
        <FlashcardDeck flashcards={flashcards} onComplete={saveSession} />
      ) : selectedMap ? (
        <div className="text-center py-16 space-y-3">
          <BookOpen className="w-10 h-10 text-muted-foreground/40 mx-auto" />
          <p className="text-sm text-muted-foreground">No flashcards yet for this map.</p>
          <button onClick={generateQuiz} disabled={generating}
            className="text-sm font-medium hover:underline flex items-center gap-1 mx-auto">
            <Sparkles className="w-3.5 h-3.5" /> Generate with AI
          </button>
        </div>
      ) : null}
    </div>
  );
}