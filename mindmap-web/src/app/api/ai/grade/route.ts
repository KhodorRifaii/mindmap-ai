import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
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
  }

  for (const t of targets) {
    const tWords = t.split(" ").filter((w) => w.length > 2);
    if (tWords.length === 0) continue;

    const uWordSet = new Set(u.split(" "));
    const hits = tWords.filter((w) => uWordSet.has(w)).length;
    const ratio = hits / tWords.length;

    if (ratio >= 0.9) return true;
    if (ratio === 0) return false;
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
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
      system:
        "You grade quiz answers. Reply with ONLY the word CORRECT or INCORRECT. " +
        "Accept answers that fully capture the same meaning even if worded differently, " +
        "and accept listed synonyms. " +
        "Mark INCORRECT if the student's answer is an abbreviation, acronym, or initialism " +
        "(e.g. \"LL\" or \"LLM\" for \"large language model\"), is incomplete, or omits the key term. " +
        "The student must provide the full answer, not just initials or a fragment.",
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