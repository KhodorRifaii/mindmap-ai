import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const map = await prisma.map.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
        nodes: { orderBy: { createdAt: "asc" } },
        edges: true,
        collaborators: {
          select: {
            role: true,
            userId: true,
            user: { select: { id: true, name: true, email: true, avatarUrl: true } },
          },
        },
      },
    });
    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });

    const isOwner = map.ownerId === user.id;
    const isCollaborator = map.collaborators.some((c) => c.userId === user.id);
    if (!map.isPublic && !isOwner && !isCollaborator) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ map: { ...map, isOwner } });
  } catch (err) {
    console.error("[GET /api/maps/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(request);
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