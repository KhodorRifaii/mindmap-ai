import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const map = await prisma.map.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, avatarUrl: true } },
        nodes: { orderBy: { createdAt: "asc" } },
        edges: true,
        collaborators: { select: { userId: true, role: true } },
      },
    });

    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });

    const isOwner = map.ownerId === user.id;
    const isCollaborator = map.collaborators.some((c) => c.userId === user.id);
    if (!map.isPublic && !isOwner && !isCollaborator) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ map });
  } catch (err) {
    console.error("[GET /api/maps/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const map = await prisma.map.findUnique({ where: { id }, select: { ownerId: true } });
    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });
    if (map.ownerId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.map.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/maps/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}