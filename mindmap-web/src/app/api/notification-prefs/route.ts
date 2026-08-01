import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";

export const dynamic = "force-dynamic";

const DEFAULTS: Record<string, boolean> = {
  collab_invite: true,
  map_forked: true,
  study_reminder: true,
  quiz_result: false,
  ai_complete: true,
  weekly_report: false,
};

const KEYS = Object.keys(DEFAULTS);

export async function GET(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const record = await prisma.user.findUnique({
      where: { id: user.id },
      select: { notificationPrefs: true },
    });

    const stored = (record?.notificationPrefs ?? {}) as Record<string, boolean>;
    const prefs = { ...DEFAULTS, ...stored };

    return NextResponse.json({ prefs });
  } catch (err) {
    console.error("[GET /api/notification-prefs]", err);
    return NextResponse.json({ error: "Failed to load preferences" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const incoming = (body as { prefs?: Record<string, unknown> })?.prefs ?? {};

    const clean: Record<string, boolean> = {};
    for (const key of KEYS) {
      clean[key] = incoming[key] === undefined ? DEFAULTS[key] : Boolean(incoming[key]);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { notificationPrefs: clean },
    });

    return NextResponse.json({ prefs: clean });
  } catch (err) {
    console.error("[PUT /api/notification-prefs]", err);
    return NextResponse.json({ error: "Failed to save preferences" }, { status: 500 });
  }
}