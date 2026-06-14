import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { anthropic, MODEL, MAX_TOKENS } from "@/lib/ai/client";
import { PROMPTS } from "@/lib/ai/prompts";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { nodeId } = await request.json();

    const node = await prisma.node.findUnique({
      where:   { id: nodeId },
      include: { map: { include: { nodes: { select: { label: true } } } } },
    });
    if (!node) return NextResponse.json({ error: "Node not found" }, { status: 404 });

    const context = node.map.nodes.map((n) => n.label).filter((l) => l !== node.label);

    const response = await anthropic.messages.create({
      model:      MODEL,
      max_tokens: 300,
      messages:   [{ role: "user", content: PROMPTS.SUMMARIZE_NODE(node.label, context) }],
    });

    const summary = response.content[0].type === "text" ? response.content[0].text : "";

    await prisma.node.update({ where: { id: nodeId }, data: { summary } });

    return NextResponse.json({ summary });
  } catch (err) {
    console.error("[POST /api/ai/summarize]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}