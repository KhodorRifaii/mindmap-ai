import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const { searchParams } = new URL(request.url);
    const q      = searchParams.get("q")      ?? "";
    const sort   = searchParams.get("sort")   ?? "popular";
    const page   = parseInt(searchParams.get("page") ?? "1");
    const limit  = 12;
    const skip   = (page - 1) * limit;

    const where = {
      isPublic: true,
      ...(q && {
        OR: [
          { title:       { contains: q, mode: "insensitive" as const } },
          { description: { contains: q, mode: "insensitive" as const } },
        ],
      }),
    };

    const orderBy =
      sort === "recent" ? { createdAt: "desc" as const } :
      sort === "nodes"  ? { nodes: { _count: "desc" as const } } :
      sort === "forks"  ? { createdAt: "desc" as const } :
                          { createdAt: "desc" as const };

    const [maps, total] = await Promise.all([
      prisma.map.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          owner:  { select: { id: true, name: true, avatarUrl: true } },
          _count: { select: { nodes: true, collaborators: true } },
        },
      }),
      prisma.map.count({ where }),
    ]);

    const mapIds   = maps.map((m) => m.id);
    const forkCounts = await prisma.map.groupBy({
      by:    ["forkOf"],
      where: { forkOf: { in: mapIds } },
      _count: { id: true },
    });
    const forkMap = new Map(forkCounts.map((f) => [f.forkOf, f._count.id]));

    const enriched = maps.map((m) => ({
      ...m,
      forks: forkMap.get(m.id) ?? 0,
      isForkedByMe: false,
    }));

    return NextResponse.json({
      maps:       enriched,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("[GET /api/explore]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}