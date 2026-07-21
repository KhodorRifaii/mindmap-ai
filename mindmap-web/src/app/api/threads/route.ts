import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";

export const dynamic = "force-dynamic";

const LIST_LIMIT = 100;

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const mapId = searchParams.get("mapId");

    const rows = await prisma.chatThread.findMany({
      where: { userId: user.id, ...(mapId ? { mapId } : {}) },
      orderBy: { updatedAt: "desc" },
      take: LIST_LIMIT,
      include: {
        map: { select: { id: true, title: true } },
        _count: { select: { messages: true } },
      },
    });

    const threads = rows.map((t) => ({
      id: t.id,
      title: t.title,
      mapId: t.mapId,
      mapTitle: t.map?.title ?? "Untitled map",
      messageCount: t._count.messages,
      updatedAt: t.updatedAt,
    }));

    return NextResponse.json({ threads });
  } catch (err) {
    console.error("[GET /api/threads]", err);
    return NextResponse.json({ error: "Failed to load conversations" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { mapId } = body ?? {};

    if (!mapId) {
      return NextResponse.json({ error: "mapId is required" }, { status: 400 });
    }

    const map = await prisma.map.findFirst({
      where: {
        id: mapId,
        OR: [
          { ownerId: user.id },
          { isPublic: true },
          { collaborators: { some: { userId: user.id } } },
        ],
      },
      select: { id: true },
    });
    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });

    const thread = await prisma.chatThread.create({
      data: { mapId, userId: user.id },
    });

    return NextResponse.json({ thread }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/threads]", err);
    return NextResponse.json({ error: "Failed to start a conversation" }, { status: 500 });
  }
}