import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { anthropic, MODEL, MAX_TOKENS } from "@/lib/ai/client";
import { PROMPTS } from "@/lib/ai/prompts";
import { parseAiJson } from "@/lib/utils";
import type { AiGeneratedMap } from "@/types/map";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { mapId, text } = await request.json();
    if (!mapId || !text) {
      return NextResponse.json({ error: "mapId and text are required" }, { status: 400 });
    }

    const map = await prisma.map.findFirst({
      where: { id: mapId, ownerId: user.id },
    });
    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });

    const response = await anthropic.messages.create({
      model:      MODEL,
      max_tokens: MAX_TOKENS,
      system:     PROMPTS.GENERATE_MAP,
      messages:   [{ role: "user", content: `Extract knowledge from this text:

${text.slice(0, 12000)}` }],
    });

    const raw     = response.content[0].type === "text" ? response.content[0].text : "";
    const parsed  = parseAiJson<AiGeneratedMap>(raw);
    if (!parsed) return NextResponse.json({ error: "AI parsing failed" }, { status: 500 });

    const labelToId = new Map<string, string>();

    const total = parsed.nodes.length;

    const createdNodes = await Promise.all(
      parsed.nodes.map(async (n, i) => {
        const phi   = Math.acos(-1 + (2 * i) / total);
        const theta = Math.sqrt(total * Math.PI) * phi;
        const r     = 12;

        const node = await prisma.node.create({
          data: {
            mapId,
            label:       n.label,
            summary:     n.summary,
            positionX:   r * Math.sin(phi) * Math.cos(theta),
            positionY:   r * Math.sin(phi) * Math.sin(theta),
            positionZ:   r * Math.cos(phi),
            aiGenerated: true,
          },
        });
        labelToId.set(n.label.toLowerCase(), node.id);
        return node;
      })
    );

    const createdEdges = await Promise.all(
      parsed.edges
        .map((e) => {
          const sourceId = labelToId.get(e.source.toLowerCase());
          const targetId = labelToId.get(e.target.toLowerCase());
          if (!sourceId || !targetId) return null;
          return prisma.edge.create({
            data: { mapId, sourceNodeId: sourceId, targetNodeId: targetId, label: e.label, aiGenerated: true },
          });
        })
        .filter(Boolean) as Promise<any>[]
    );

    return NextResponse.json({ nodes: createdNodes, edges: createdEdges }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/ai/generate-map]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}