import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";
import { z } from "zod";

const schema = z.object({ value: z.number().int().min(1).max(5) });

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const user = await getUserFromRequest(request);

    const summary = await prisma.$queryRaw<[{ average: number | null; count: number }]>`
      SELECT ROUND(AVG(value)::numeric, 1)::float8 as average, COUNT(*)::int as count
      FROM map_ratings WHERE map_id = ${id}
    `;

    let mine: number | null = null;
    if (user) {
      const own = await prisma.$queryRaw<{ value: number }[]>`
        SELECT value FROM map_ratings WHERE map_id = ${id} AND user_id = ${user.id} LIMIT 1
      `;
      mine = own[0]?.value ?? null;
    }

    return NextResponse.json({
      average: summary[0].average ?? 0,
      count: summary[0].count,
      mine,
    });
  } catch (err) {
    console.error("[GET /api/maps/:id/rate]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body   = await request.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid rating" }, { status: 400 });

    await prisma.user.upsert({
      where: { id: user.id },
      update: {},
      create: {
        id: user.id,
        email: user.email ?? "",
        name: user.user_metadata?.full_name ?? null,
        avatarUrl: user.user_metadata?.avatar_url ?? null,
      },
    });

    const map = await prisma.map.findFirst({
      where: { id, isPublic: true },
      select: { id: true, ownerId: true },
    });
    if (!map) return NextResponse.json({ error: "Map not found or not public" }, { status: 404 });
    if (map.ownerId === user.id) return NextResponse.json({ error: "Cannot rate your own map" }, { status: 400 });

    await prisma.$executeRaw`
      INSERT INTO map_ratings (id, map_id, user_id, value, created_at)
      VALUES (gen_random_uuid(), ${id}, ${user.id}, ${parsed.data.value}, now())
      ON CONFLICT (map_id, user_id) DO UPDATE SET value = ${parsed.data.value}
    `;

    const result = await prisma.$queryRaw<[{ average: number | null; count: number }]>`
      SELECT ROUND(AVG(value)::numeric, 1)::float8 as average, COUNT(*)::int as count
      FROM map_ratings WHERE map_id = ${id}
    `;

    return NextResponse.json({
      average: result[0].average ?? parsed.data.value,
      count: result[0].count,
      mine: parsed.data.value,
    });
  } catch (err) {
    console.error("[POST /api/maps/:id/rate]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}