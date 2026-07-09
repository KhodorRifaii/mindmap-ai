import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { z } from "zod";

const schema = z.object({
  mapId: z.string().uuid("Invalid map reference."),
  email: z.string().email("Enter a valid email address."),
  role:  z.enum(["VIEWER", "EDITOR"]).default("EDITOR"),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "You need to be signed in to invite collaborators." }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Malformed request." }, { status: 400 });
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.message ?? "Invalid input.";
      return NextResponse.json({ error: first }, { status: 400 });
    }

    const { mapId, role } = parsed.data;
    const normalizedEmail = parsed.data.email.trim().toLowerCase();

    const map = await prisma.map.findFirst({ where: { id: mapId, ownerId: user.id } });
    if (!map) {
      return NextResponse.json({ error: "Only the map owner can invite collaborators." }, { status: 403 });
    }

    if (normalizedEmail === (user.email ?? "").toLowerCase()) {
      return NextResponse.json({ error: "You already own this map." }, { status: 409 });
    }

    const invitee = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!invitee) {
      return NextResponse.json(
        { error: "No account found with that email. They need to sign up first." },
        { status: 404 },
      );
    }

    const inviterName = user.user_metadata?.full_name ?? user.email ?? "Someone";
    const roleLabel = role === "EDITOR" ? "an editor" : "a viewer";

    const [collaborator] = await prisma.$transaction([
      prisma.collaborator.upsert({
        where:  { mapId_userId: { mapId, userId: invitee.id } },
        update: { role },
        create: { mapId, userId: invitee.id, role },
      }),
      prisma.notification.create({
        data: {
          userId:  invitee.id,
          type:    "MAP_INVITE",
          message: `${inviterName} invited you to "${map.title}" as ${roleLabel}.`,
          link:    `/maps/${mapId}`,
        },
      }),
    ]);

    return NextResponse.json({ collaborator }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/collaborators]", err);
    return NextResponse.json({ error: "Something went wrong on our end. Try again." }, { status: 500 });
  }
}