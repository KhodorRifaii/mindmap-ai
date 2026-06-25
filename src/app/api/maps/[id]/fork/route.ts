import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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

    const source = await prisma.map.findFirst({
      where: { id, isPublic: true },
      include: { nodes: true, edges: true },
    });
    if (!source) {
      return NextResponse.json({ error: "Map not found or not public" }, { status: 404 });
    }

    if (source.ownerId === user.id) {
      return NextResponse.json({ error: "Cannot fork your own map" }, { status: 400 });
    }

    const existing = await prisma.map.findFirst({
      where: { forkOf: id, ownerId: user.id },
    });
    if (existing) {
      return NextResponse.json({ map: existing, alreadyForked: true });
    }

    const forked = await prisma.$transaction(
      async (tx) => {
        const map = await tx.map.create({
          data: {
            title: `${source.title} (fork)`,
            description: source.description ?? undefined,
            isPublic: false,
            forkOf: source.id,
            ownerId: user.id,
          },
        });

        const nodeIdMap = new Map<string, string>();
        const newNodes = source.nodes.map((n) => {
          const newId = crypto.randomUUID();
          nodeIdMap.set(n.id, newId);
          return {
            id: newId,
            mapId: map.id,
            label: n.label,
            summary: n.summary ?? undefined,
            positionX: n.positionX,
            positionY: n.positionY,
            positionZ: n.positionZ,
            color: n.color ?? undefined,
            aiGenerated: n.aiGenerated,
          };
        });

        if (newNodes.length) {
          await tx.node.createMany({ data: newNodes });
        }

        const newEdges = source.edges
          .map((e) => {
            const src = nodeIdMap.get(e.sourceNodeId);
            const tgt = nodeIdMap.get(e.targetNodeId);
            if (!src || !tgt) return null;
            return {
              mapId: map.id,
              sourceNodeId: src,
              targetNodeId: tgt,
              label: e.label ?? undefined,
              aiGenerated: e.aiGenerated,
            };
          })
          .filter(Boolean) as any[];

        if (newEdges.length) {
          await tx.edge.createMany({ data: newEdges });
        }

        return map;
      },
      { timeout: 15000 }
    );

    return NextResponse.json({ map: forked }, { status: 201 });
  } catch (err: any) {
    console.error("[POST /api/maps/:id/fork]", err);
    return NextResponse.json({ error: err?.message ?? "Fork failed" }, { status: 500 });
  }
}