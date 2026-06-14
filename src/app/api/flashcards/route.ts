import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const mapId = searchParams.get("mapId");
    if (!mapId) return NextResponse.json({ error: "mapId required" }, { status: 400 });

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