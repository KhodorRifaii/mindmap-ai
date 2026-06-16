import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { mapId } = await req.json();
  if (!mapId) return NextResponse.json({ error: "mapId is required" }, { status: 400 });

  const source = await prisma.map.findUnique({
    where: { id: mapId },
    include: { nodes: true, edges: true },
  });

  if (!source || !source.isPublic) {
    return NextResponse.json({ error: "Map not found or not public" }, { status: 404 });
  }

  const newMap = await prisma.$transaction(async (tx) => {
    const created = await tx.map.create({
      data: {
        title:       `${source.title} (fork)`,
        description: source.description,
        isPublic:    false,
        forkOf:      source.id,
        ownerId:     user.id,
      },
    });

    const idMap = new Map<string, string>();
    for (const n of source.nodes) {
      const newNode = await tx.node.create({
        data: {
          mapId:       created.id,
          label:       n.label,
          summary:     n.summary,
          positionX:   n.positionX,
          positionY:   n.positionY,
          positionZ:   n.positionZ,
          color:       n.color,
          aiGenerated: n.aiGenerated,
        },
      });
      idMap.set(n.id, newNode.id);
    }

    if (source.edges.length) {
      await tx.edge.createMany({
        data: source.edges
          .filter((e) => idMap.has(e.sourceNodeId) && idMap.has(e.targetNodeId))
          .map((e) => ({
            mapId:        created.id,
            sourceNodeId: idMap.get(e.sourceNodeId)!,
            targetNodeId: idMap.get(e.targetNodeId)!,
            label:        e.label,
            aiGenerated:  e.aiGenerated,
          })),
      });
    }

    return created;
  });

  return NextResponse.json({ mapId: newMap.id });
}