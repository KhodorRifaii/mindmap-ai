import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { z } from "zod";

const schema = z.object({
  mapId: z.string().uuid(),
  email: z.string().email(),
  role:  z.enum(["VIEWER", "EDITOR"]).default("EDITOR"),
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

    const { mapId, email, role } = parsed.data;

    const map = await prisma.map.findFirst({ where: { id: mapId, ownerId: user.id } });
    if (!map) return NextResponse.json({ error: "Map not found or access denied" }, { status: 403 });

    const invitee = await prisma.user.findUnique({ where: { email } });
    if (!invitee) {
      return NextResponse.json({ error: "No account found with that email" }, { status: 404 });
    }

    const collaborator = await prisma.collaborator.upsert({
      where:  { mapId_userId: { mapId, userId: invitee.id } },
      update: { role },
      create: { mapId, userId: invitee.id, role },
    });

    return NextResponse.json({ collaborator }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/collaborators]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}