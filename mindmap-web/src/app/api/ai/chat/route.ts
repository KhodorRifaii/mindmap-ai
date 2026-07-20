import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";

export const dynamic = "force-dynamic";

const MAX_CONTENT = 8000;
const HISTORY_LIMIT = 200;

async function canAccessMap(mapId: string, userId: string) {
  const map = await prisma.map.findFirst({
    where: {
      id: mapId,
      OR: [
        { ownerId: userId },
        { isPublic: true },
        { collaborators: { some: { userId } } },
      ],
    },
    select: { id: true },
  });
  return !!map;
}

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const mapId = searchParams.get("mapId");
    if (!mapId) {
      return NextResponse.json({ error: "mapId is required" }, { status: 400 });
    }

    if (!(await canAccessMap(mapId, user.id))) {
      return NextResponse.json({ error: "Map not found" }, { status: 404 });
    }

    const rows = await prisma.chatMessage.findMany({
      where: { mapId, userId: user.id },
      orderBy: { createdAt: "asc" },
      take: HISTORY_LIMIT,
    });

    const messages = rows.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: m.createdAt,
    }));

    return NextResponse.json({ messages });
  } catch (err) {
    console.error("[GET /api/chat]", err);
    return NextResponse.json({ error: "Failed to load chat history" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { mapId, role, content } = body ?? {};

    if (!mapId || (role !== "user" && role !== "assistant") || typeof content !== "string") {
      return NextResponse.json(
        { error: "mapId, role and content are required" },
        { status: 400 },
      );
    }

    const trimmed = content.trim();
    if (!trimmed) {
      return NextResponse.json({ error: "content cannot be empty" }, { status: 400 });
    }

    if (!(await canAccessMap(mapId, user.id))) {
      return NextResponse.json({ error: "Map not found" }, { status: 404 });
    }

    const message = await prisma.chatMessage.create({
      data: {
        mapId,
        userId: user.id,
        role,
        content: trimmed.slice(0, MAX_CONTENT),
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/chat]", err);
    return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const mapId = searchParams.get("mapId");
    if (!mapId) {
      return NextResponse.json({ error: "mapId is required" }, { status: 400 });
    }

    await prisma.chatMessage.deleteMany({
      where: { mapId, userId: user.id },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/chat]", err);
    return NextResponse.json({ error: "Failed to clear chat history" }, { status: 500 });
  }
}