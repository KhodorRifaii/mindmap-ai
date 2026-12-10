import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";
import { requireMapAccess } from "@/lib/mapAuth";
import { z } from "zod";

const schema = z.object({
  mapId: z.string().uuid(),
  score: z.number().int().min(0),
  total: z.number().int().min(1),
  answers: z.array(z.object({
    flashcardId: z.string().uuid(),
    isCorrect: z.boolean(),
  })),
});

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const { mapId, score, total, answers } = parsed.data;

    const access = await requireMapAccess(mapId, user.id, "read");
    if (!access.ok) return access.response;

    if (answers.length > 0) {
      const uniqueFlashcardIds = Array.from(new Set(answers.map((a) => a.flashcardId)));
      const matchingCount = await prisma.flashcard.count({
        where: { id: { in: uniqueFlashcardIds }, mapId },
      });
      if (matchingCount !== uniqueFlashcardIds.length) {
        return NextResponse.json(
          { error: "One or more flashcards do not belong to this map" },
          { status: 400 }
        );
      }
    }

    const session = await prisma.quizSession.create({
      data: {
        userId: user.id,
        mapId,
        score,
        total,
        answers: {
          create: answers.map((a) => ({
            flashcardId: a.flashcardId,
            isCorrect: a.isCorrect,
          })),
        },
      },
      include: { answers: true },
    });

    return NextResponse.json({ session }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/quiz-sessions]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}