import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rows = await prisma.quizSession.findMany({
      where: { userId: user.id },
      orderBy: { completedAt: "desc" },
      take: 50,
      include: { map: { select: { title: true } } },
    });

    const sessions = rows.map((r) => ({
      id: r.id,
      mapId: r.mapId,
      mapTitle: r.map?.title ?? "Untitled map",
      score: r.score,
      total: r.total,
      completedAt: r.completedAt,
    }));

    return NextResponse.json({ sessions });
  } catch (err) {
    console.error("[GET /api/sessions]", err);
    return NextResponse.json({ error: "Failed to load sessions" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { mapId, score, total, answers } = await request.json();
    if (!mapId || typeof score !== "number" || typeof total !== "number") {
      return NextResponse.json({ error: "mapId, score, total required" }, { status: 400 });
    }

    const map = await prisma.map.findFirst({
      where: { id: mapId, OR: [{ ownerId: user.id }, { isPublic: true }] },
      select: { id: true },
    });
    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });

    const cleanAnswers = Array.isArray(answers)
      ? answers
          .filter((a: any) => a && typeof a.flashcardId === "string" && typeof a.isCorrect === "boolean")
          .map((a: any) => ({ flashcardId: a.flashcardId, isCorrect: a.isCorrect }))
      : [];

    const session = await prisma.quizSession.create({
      data: {
        mapId,
        userId: user.id,
        score,
        total,
        answers: cleanAnswers.length ? { create: cleanAnswers } : undefined,
      },
      include: { answers: true },
    });

    return NextResponse.json({ session }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/sessions]", err);
    return NextResponse.json({ error: "Failed to save session" }, { status: 500 });
  }
}