import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const map = await prisma.map.findFirst({
      where: {
        id,
        OR: [
          { ownerId: user.id },
          { isPublic: true },
          { collaborators: { some: { userId: user.id } } },
        ],
      },
      include: {
        nodes: true,
        edges: true,
        owner: { select: { id: true, name: true, avatarUrl: true } },
        collaborators: {
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        },
      },
    });

    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });

    return NextResponse.json({ map });
  } catch (err) {
    console.error("[GET /api/maps/:id]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();

    const map = await prisma.map.updateMany({
      where: { id, ownerId: user.id },
      data:  body,
    });

    return NextResponse.json({ map });
  } catch (err) {
    console.error("[PATCH /api/maps/:id]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await prisma.map.deleteMany({ where: { id, ownerId: user.id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/maps/:id]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}