import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const mapId  = searchParams.get("mapId");
    const nodeId = searchParams.get("nodeId");
    if (!mapId) return NextResponse.json({ error: "mapId required" }, { status: 400 });

    const comments = await prisma.comment.findMany({
      where: { mapId, ...(nodeId ? { nodeId } : {}) },
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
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
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { mapId, nodeId, parentId, body } = await request.json();
    if (!mapId || !body?.trim()) {
      return NextResponse.json({ error: "mapId and body required" }, { status: 400 });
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
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/comments]", err);
    return NextResponse.json({ error: "Failed to post comment" }, { status: 500 });
  }
}