import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [maps, sessions] = await Promise.all([
      prisma.map.findMany({
        where:   { ownerId: user.id },
        include: { nodes: true, edges: true, flashcards: true },
      }),
      prisma.quizSession.findMany({
        where:   { userId: user.id },
        include: { answers: true },
        orderBy: { completedAt: "desc" },
        take:    100,
      }),
    ]);

    const exportData = {
      exportedAt:   new Date().toISOString(),
      user: { id: user.id, email: user.email },
      maps,
      quizSessions: sessions,
    };

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      headers: {
        "Content-Type":        "application/json",
        "Content-Disposition": `attachment; filename="mindmap-ai-export-${Date.now()}.json"`,
      },
    });
  } catch (err) {
    console.error("[GET /api/user/export]", err);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}