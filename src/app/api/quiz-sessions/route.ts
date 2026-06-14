import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { z } from "zod";

const schema = z.object({
  mapId:   z.string().uuid(),
  score:   z.number().int().min(0),
  total:   z.number().int().min(1),
  answers: z.array(z.object({
    flashcardId: z.string().uuid(),
    isCorrect:   z.boolean(),
  })),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body   = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

    const { mapId, score, total, answers } = parsed.data;

    const session = await prisma.quizSession.create({
      data: {
        userId: user.id,
        mapId,
        score,
        total,
        answers: {
          create: answers.map((a) => ({
            flashcardId: a.flashcardId,
            isCorrect:   a.isCorrect,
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