import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";
import { requireMapAccess } from "@/lib/mapAuth";

const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  avatarUrl: true,
} as const;

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const mapId  = searchParams.get("mapId");
    const nodeId = searchParams.get("nodeId");
    if (!mapId) return NextResponse.json({ error: "mapId required" }, { status: 400 });

    const access = await requireMapAccess(mapId, user.id, "read");
    if (!access.ok) return access.response;

    const comments = await prisma.comment.findMany({
      where: { mapId, ...(nodeId ? { nodeId } : {}) },
      include: { user: { select: PUBLIC_USER_SELECT } },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ comments });
  } catch (err) {
    console.error("[GET /api/comments]", err);
    return NextResponse.json({ error: "Failed to load comments" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { mapId, nodeId, parentId, body } = await request.json();
    if (typeof mapId !== "string" || !mapId.trim() || typeof body !== "string" || !body.trim()) {
      return NextResponse.json({ error: "mapId and body required" }, { status: 400 });
    }

    const access = await requireMapAccess(mapId, user.id, "read");
    if (!access.ok) return access.response;

    if (nodeId) {
      if (typeof nodeId !== "string") {
        return NextResponse.json({ error: "Invalid nodeId" }, { status: 400 });
      }
      const node = await prisma.node.findFirst({
        where: { id: nodeId, mapId },
        select: { id: true },
      });
      if (!node) {
        return NextResponse.json({ error: "Node not found" }, { status: 404 });
      }
    }

    if (parentId) {
      if (typeof parentId !== "string") {
        return NextResponse.json({ error: "Invalid parentId" }, { status: 400 });
      }
      const parent = await prisma.comment.findFirst({
        where: { id: parentId, mapId },
        select: { id: true },
      });
      if (!parent) {
        return NextResponse.json({ error: "Parent comment not found" }, { status: 404 });
      }
    }

    const avatarUrl = user.user_metadata?.avatar_url ?? user.user_metadata?.picture ?? undefined;
    const fullName  = user.user_metadata?.full_name ?? undefined;

    await prisma.user.upsert({
      where:  { id: user.id },
      update: {
        name:      fullName,
        avatarUrl: avatarUrl,
      },
      create: {
        id:        user.id,
        email:     user.email ?? "",
        name:      fullName ?? null,
        avatarUrl: avatarUrl ?? null,
      },
    });

    const comment = await prisma.comment.create({
      data: {
        mapId,
        nodeId:   nodeId ?? null,
        parentId: parentId ?? null,
        userId:   user.id,
        body:     body.trim().slice(0, 2000),
      },
      include: { user: { select: PUBLIC_USER_SELECT } },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/comments]", err);
    return NextResponse.json({ error: "Failed to post comment" }, { status: 500 });
  }
}