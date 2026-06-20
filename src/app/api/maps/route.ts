import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { z } from "zod";

const createMapSchema = z.object({
  title:       z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  isPublic:    z.boolean().default(false),
});

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const maps = await prisma.map.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          { collaborators: { some: { userId: user.id } } },
        ],
      },
      include: {
        owner: { select: { id: true, name: true, avatarUrl: true } },
        _count: { select: { nodes: true, collaborators: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ maps });
  } catch (err) {
    console.error("[GET /api/maps]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body   = await request.json();
    const parsed = createMapSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    await prisma.user.upsert({
      where: { id: user.id },
      update: {},
      create: {
        id:        user.id,
        email:     user.email ?? `${user.id}@placeholder.local`,
        name:      user.user_metadata?.full_name ?? null,
        avatarUrl: user.user_metadata?.avatar_url ?? null,
      },
    });

    const map = await prisma.map.create({
      data: { ...parsed.data, ownerId: user.id },
    });

    return NextResponse.json({ map }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/maps]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}