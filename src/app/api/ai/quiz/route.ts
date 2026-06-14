import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { anthropic, MODEL, MAX_TOKENS } from "@/lib/ai/client";
import { PROMPTS } from "@/lib/ai/prompts";
import { parseAiJson } from "@/lib/utils";

interface QuizResponse {
  flashcards: { question: string; answer: string }[];
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { mapId, count = 10 } = await request.json();

    const map = await prisma.map.findFirst({
      where: { id: mapId, ownerId: user.id },
      include: { nodes: true },
    });
    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });

    const nodeLabels = map.nodes.map((n) => n.label);
    if (nodeLabels.length < 2) {
      return NextResponse.json({ error: "Need at least 2 nodes to generate a quiz" }, { status: 400 });
    }

    const response = await anthropic.messages.create({
      model:      MODEL,
      max_tokens: MAX_TOKENS,
      messages:   [{ role: "user", content: PROMPTS.GENERATE_QUIZ(nodeLabels, count) }],
    });

    const raw    = response.content[0].type === "text" ? response.content[0].text : "";
    const parsed = parseAiJson<QuizResponse>(raw);
    if (!parsed) return NextResponse.json({ error: "AI parsing failed" }, { status: 500 });

    const flashcards = await prisma.$transaction(
      parsed.flashcards.map((fc) =>
        prisma.flashcard.create({
          data: { mapId, question: fc.question, answer: fc.answer, aiGenerated: true },
        })
      )
    );

    return NextResponse.json({ flashcards });
  } catch (err) {
    console.error("[POST /api/ai/quiz]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}