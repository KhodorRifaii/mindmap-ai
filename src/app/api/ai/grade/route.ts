import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { anthropic, MODEL } from "@/lib/ai/client";

function normalize(s: string): string {
  return s.toLowerCase().trim()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()'"]/g, "")
    .replace(/\s+/g, " ");
}

function fuzzyMatch(userAns: string, correct: string, acceptable: string[]): boolean | null {
  const u = normalize(userAns);
  if (!u) return false;
  const targets = [correct, ...acceptable].map(normalize).filter(Boolean);

  for (const t of targets) {
    if (u === t) return true;
    if (t.length > 6 && (u.includes(t) || t.includes(u))) return true;
  }

  for (const t of targets) {
    const tWords = new Set(t.split(" ").filter((w) => w.length > 2));
    if (tWords.size === 0) continue;
    const uWords = u.split(" ");
    const hits = uWords.filter((w) => tWords.has(w)).length;
    const ratio = hits / tWords.size;
    if (ratio >= 0.8) return true;
    if (ratio <= 0.2) return false;
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { question, userAnswer, correctAnswer, acceptable = [] } = await request.json();
    if (!userAnswer || !correctAnswer) {
      return NextResponse.json({ error: "userAnswer and correctAnswer required" }, { status: 400 });
    }

    const quick = fuzzyMatch(userAnswer, correctAnswer, acceptable);
    if (quick !== null) {
      return NextResponse.json({ correct: quick, method: "fuzzy" });
    }

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 16,
      system: "You grade quiz answers. Reply with ONLY the word CORRECT or INCORRECT. Accept answers that capture the same meaning even if worded differently. Be reasonably lenient on phrasing but strict on factual accuracy.",
      messages: [{
        role: "user",
        content: `Question: ${question}\nExpected answer: ${correctAnswer}\nStudent answer: ${userAnswer}\n\nIs the student's answer correct?`,
      }],
    });

    const verdict = response.content[0]?.type === "text" ? response.content[0].text : "";
    const correct = /correct/i.test(verdict) && !/incorrect/i.test(verdict);
    return NextResponse.json({ correct, method: "ai" });
  } catch (err) {
    console.error("[POST /api/ai/grade]", err);
    return NextResponse.json({ error: "Grading failed" }, { status: 500 });
  }
}