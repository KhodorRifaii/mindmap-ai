import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { z } from "zod";

const schema = z.object({ value: z.number().int().min(1).max(5) });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body   = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid rating" }, { status: 400 });

    await prisma.$executeRaw`
      INSERT INTO map_ratings (id, map_id, user_id, value)
      VALUES (gen_random_uuid(), ${id}, ${user.id}, ${parsed.data.value})
      ON CONFLICT (map_id, user_id) DO UPDATE SET value = ${parsed.data.value}
    `;

    const result = await prisma.$queryRaw<[{ avg: number; count: number }]>`
      SELECT ROUND(AVG(value)::numeric, 1) as avg, COUNT(*) as count
      FROM map_ratings WHERE map_id = ${id}
    `;

    return NextResponse.json({ avg: result[0].avg, count: result[0].count });
  } catch (err) {
    console.error("[POST /api/maps/:id/rate]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}