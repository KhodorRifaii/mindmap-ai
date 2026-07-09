import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { z } from "zod";

const schema = z.object({
  mapId:       z.string().uuid(),
  label:       z.string().min(1).max(200),
  summary:     z.string().max(1000).optional(),
  color:       z.string().max(32).optional(),
  positionX:   z.number().default(0),
  positionY:   z.number().default(0),
  positionZ:   z.number().default(0),
  aiGenerated: z.boolean().default(false),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "You need to be signed in." }, { status: 401 });
    }

    const body   = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message ?? "Invalid input.";
      return NextResponse.json({ error: first }, { status: 400 });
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
    if (!map) {
      return NextResponse.json(
        { error: "You don't have edit access to this map." },
        { status: 403 },
      );
    }

    const node = await prisma.node.create({ data: parsed.data });
    return NextResponse.json({ node }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/nodes]", err);
    return NextResponse.json({ error: "Something went wrong on our end." }, { status: 500 });
  }
}