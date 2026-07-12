// src/app/api/dashboard/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [mapCount, quizCount, recentMaps] = await Promise.all([
    prisma.map.count({ where: { ownerId: user.id } }),
    prisma.quizSession.count({ where: { userId: user.id } }),
    prisma.map.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 4,
      include: { _count: { select: { nodes: true } } },
    }),
  ]);

  return NextResponse.json({
    name: user.user_metadata?.full_name?.split(" ")[0] ?? "there",
    mapCount,
    quizCount,
    maps: recentMaps.map((m) => ({
      id: m.id,
      title: m.title,
      nodeCount: m._count.nodes,
      updatedAt: m.updatedAt.toISOString(),
    })),
  });
}