import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";
import { requireMapAccess } from "@/lib/mapAuth";

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const mapId = searchParams.get("mapId");
    if (!mapId) return NextResponse.json({ error: "mapId required" }, { status: 400 });

    const access = await requireMapAccess(mapId, user.id, "read");
    if (!access.ok) return access.response;

    const flashcards = await prisma.flashcard.findMany({
      where: { mapId },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ flashcards });
  } catch (err) {
    console.error("[GET /api/flashcards]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}