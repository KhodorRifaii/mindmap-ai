import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";
import { anthropic, MODEL, MAX_TOKENS } from "@/lib/ai/client";
import { PROMPTS } from "@/lib/ai/prompts";
import { parseAiJson } from "@/lib/utils";

interface QuizItem {
  type?: "mcq" | "true_false" | "typed";
  question: string;
  answer: string;
  options?: string[];
  acceptable?: string[];
}

interface QuizResponse {
  flashcards: QuizItem[];
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { mapId, count = 10 } = await request.json();

    const map = await prisma.map.findFirst({
      where: { id: mapId, ownerId: user.id },
      include: { nodes: true },
    });
    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });

    const nodeLabels = map.nodes.map((n: { label: string }) => n.label);
    if (nodeLabels.length < 2) {
      return NextResponse.json({ error: "Need at least 2 nodes to generate a quiz" }, { status: 400 });
    }

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      messages: [{ role: "user", content: PROMPTS.GENERATE_QUIZ(nodeLabels, count) }],
    });

    const raw = response.content[0].type === "text" ? response.content[0].text : "";
    const parsed = parseAiJson<QuizResponse>(raw);
    if (!parsed) return NextResponse.json({ error: "AI parsing failed" }, { status: 500 });

    const flashcards = await prisma.$transaction(
      parsed.flashcards.map((fc) => {
        const type =
          fc.type === "mcq" || fc.type === "true_false" ? fc.type : "typed";

        const options =
          type === "mcq"
            ? fc.options ?? []
            : type === "true_false"
              ? ["True", "False"]
              : [];

        return prisma.flashcard.create({
          data: {
            mapId,
            type,
            question: fc.question,
            answer: fc.answer,
            options,
            acceptable: type === "typed" ? fc.acceptable ?? [] : [],
            aiGenerated: true,
          },
        });
      }),
    );

    return NextResponse.json({ flashcards });
  } catch (err) {
    console.error("[POST /api/ai/quiz]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
