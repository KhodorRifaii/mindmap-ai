import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { z } from "zod";

const schema = z.object({
  mapId:      z.string().uuid(),
  label:      z.string().min(1).max(200),
  summary:    z.string().max(1000).optional(),
  positionX:  z.number().default(0),
  positionY:  z.number().default(0),
  positionZ:  z.number().default(0),
  aiGenerated: z.boolean().default(false),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body   = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const map = await prisma.map.findFirst({
      where: {
        id: parsed.data.mapId,
        OR: [
          { ownerId: user.id },
          { collaborators: { some: { userId: user.id, role: "EDITOR" } } },
        ],
      },
    });
    if (!map) return NextResponse.json({ error: "Map not found or access denied" }, { status: 403 });

    const node = await prisma.node.create({ data: parsed.data });
    return NextResponse.json({ node }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/nodes]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}