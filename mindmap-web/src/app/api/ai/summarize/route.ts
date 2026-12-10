import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";
import { requireMapAccess } from "@/lib/mapAuth";
import { anthropic, MODEL } from "@/lib/ai/client";
import { PROMPTS } from "@/lib/ai/prompts";

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { nodeId } = await request.json();
    if (typeof nodeId !== "string" || !nodeId.trim()) {
      return NextResponse.json({ error: "nodeId required" }, { status: 400 });
    }

    const node = await prisma.node.findUnique({
      where:  { id: nodeId },
      select: { id: true, mapId: true, label: true },
    });
    if (!node) return NextResponse.json({ error: "Node not found" }, { status: 404 });

    const access = await requireMapAccess(node.mapId, user.id, "write");
    if (!access.ok) return access.response;

    const siblingNodes = await prisma.node.findMany({
      where:  { mapId: node.mapId },
      select: { label: true },
    });

    const context = siblingNodes.map((n) => n.label).filter((l) => l !== node.label);

    const response = await anthropic.messages.create({
      model:      MODEL,
      max_tokens: 300,
      messages:   [{ role: "user", content: PROMPTS.SUMMARIZE_NODE(node.label, context) }],
    });

    const summary = response.content[0].type === "text" ? response.content[0].text : "";

    await prisma.node.update({ where: { id: node.id }, data: { summary } });

    return NextResponse.json({ summary });
  } catch (err) {
    console.error("[POST /api/ai/summarize]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}