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

    const source = await prisma.map.findFirst({
      where:   { id, isPublic: true },
      include: { nodes: true, edges: true },
    });
    if (!source) return NextResponse.json({ error: "Map not found or not public" }, { status: 404 });

    if (source.ownerId === user.id) {
      return NextResponse.json({ error: "Cannot fork your own map" }, { status: 400 });
    }

    const existing = await prisma.map.findFirst({
      where: { forkOf: id, ownerId: user.id },
    });
    if (existing) {
      return NextResponse.json({ map: existing, alreadyForked: true });
    }

    const forked = await prisma.map.create({
      data: {
        title:       `${source.title} (fork)`,
        description: source.description ?? undefined,
        isPublic:    false,
        forkOf:      source.id,
        ownerId:     user.id,
      },
    });

    const nodeIdMap = new Map<string, string>();
    await Promise.all(
      source.nodes.map(async (n) => {
        const newNode = await prisma.node.create({
          data: {
            mapId:       forked.id,
            label:       n.label,
            summary:     n.summary ?? undefined,
            positionX:   n.positionX,
            positionY:   n.positionY,
            positionZ:   n.positionZ,
            color:       n.color ?? undefined,
            aiGenerated: n.aiGenerated,
          },
        });
        nodeIdMap.set(n.id, newNode.id);
      })
    );

    await Promise.all(
      source.edges
        .map((e) => {
          const src = nodeIdMap.get(e.sourceNodeId);
          const tgt = nodeIdMap.get(e.targetNodeId);
          if (!src || !tgt) return null;
          return prisma.edge.create({
            data: {
              mapId:        forked.id,
              sourceNodeId: src,
              targetNodeId: tgt,
              label:        e.label ?? undefined,
              aiGenerated:  e.aiGenerated,
            },
          });
        })
        .filter(Boolean) as Promise<any>[]
    );

    return NextResponse.json({ map: forked }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/maps/:id/fork]", err);
    return NextResponse.json({ error: "Fork failed" }, { status: 500 });
  }
}