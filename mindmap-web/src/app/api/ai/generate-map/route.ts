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

    const input = String(text).slice(0, 24000);

    let parsed: AiGeneratedMap | null = null;
    for (let attempt = 0; attempt < 2 && !parsed; attempt++) {
      const response = await anthropic.messages.create({
        model:      MODEL,
        max_tokens: MAX_TOKENS,
        system:     PROMPTS.GENERATE_MAP,
        messages: [{
          role: "user",
          content: attempt === 0
            ? `Extract knowledge from this text:\n${input}`
            : `Return ONLY valid JSON in the required format — no prose, no markdown fences. Extract knowledge from this text:\n${input}`,
        }],
      });
      const raw = response.content[0]?.type === "text" ? response.content[0].text : "";
      parsed = parseAiJson<AiGeneratedMap>(raw);
    }

    if (!parsed || !Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
      return NextResponse.json(
        { error: "Couldn't extract concepts from this document. Try a more text-rich file." },
        { status: 422 }
      );
    }

    const validNodes = parsed.nodes.filter((n) => n?.label?.trim());
    const edges = Array.isArray(parsed.edges) ? parsed.edges : [];

    const labelToId = new Map<string, string>();
    const total = validNodes.length;
    const createdNodes = await Promise.all(
      validNodes.map(async (n, i) => {
        const phi   = Math.acos(-1 + (2 * i) / total);
        const theta = Math.sqrt(total * Math.PI) * phi;
        const r     = 12;
        const node = await prisma.node.create({
          data: {
            mapId,
            label:       n.label.trim(),
            summary:     n.summary ?? null,
            positionX:   r * Math.sin(phi) * Math.cos(theta),
            positionY:   r * Math.sin(phi) * Math.sin(theta),
            positionZ:   r * Math.cos(phi),
            aiGenerated: true,
          },
        });
        labelToId.set(n.label.trim().toLowerCase(), node.id);
        return node;
      })
    );

    const createdEdges = await Promise.all(
      edges
        .map((e) => {
          const sourceId = labelToId.get(String(e.source ?? "").toLowerCase());
          const targetId = labelToId.get(String(e.target ?? "").toLowerCase());
          if (!sourceId || !targetId || sourceId === targetId) return null;
          return prisma.edge.create({
            data: { mapId, sourceNodeId: sourceId, targetNodeId: targetId, label: e.label ?? null, aiGenerated: true },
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