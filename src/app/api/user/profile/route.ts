import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [dbUser, mapCount, quizCount] = await Promise.all([
      prisma.user.findUnique({ where: { id: user.id } }),
      prisma.map.count({ where: { ownerId: user.id } }),
      prisma.quizSession.count({ where: { userId: user.id } }),
    ]);

    return NextResponse.json({
      user:      dbUser,
      stats: {
        maps:         mapCount,
        quizSessions: quizCount,
      },
    });
  } catch (err) {
    console.error("[GET /api/user/profile]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { name, avatarUrl } = await request.json();

    const updated = await prisma.user.update({
      where: { id: user.id },
      data:  {
        ...(name      && { name }),
        ...(avatarUrl && { avatarUrl }),
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("[PATCH /api/user/profile]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}