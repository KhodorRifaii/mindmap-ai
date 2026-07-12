import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { searchParams } = new URL(req.url);
  const q    = searchParams.get("q")?.trim() ?? "";
  const sort = searchParams.get("sort") ?? "recent";

  const maps = await prisma.map.findMany({
    where: {
      isPublic: true,
      ...(user ? { ownerId: { not: user.id } } : {}),
      ...(q
        ? {
            OR: [
              { title:       { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy:
      sort === "popular"
        ? { collaborators: { _count: "desc" } }
        : { updatedAt: "desc" },
    take: 48,
    include: {
      owner:  { select: { name: true, avatarUrl: true } },
      _count: { select: { nodes: true, collaborators: true } },
    },
  });

  return NextResponse.json({
    maps: maps.map((m) => ({
      id:          m.id,
      title:       m.title,
      description: m.description,
      nodeCount:   m._count.nodes,
      collaborators: m._count.collaborators,
      ownerName:   m.owner.name ?? "Anonymous",
      ownerAvatar: m.owner.avatarUrl,
      updatedAt:   m.updatedAt.toISOString(),
    })),
  });
}