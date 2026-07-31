import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { subDays, startOfDay, format } from "date-fns";

function computeStreak(dates: Date[], now: Date): number {
  if (dates.length === 0) return 0;
  const daySet = new Set(dates.map((d) => format(startOfDay(d), "yyyy-MM-dd")));
  let streak = 0;
  let cursor = startOfDay(now);
  if (!daySet.has(format(cursor, "yyyy-MM-dd"))) cursor = subDays(cursor, 1);
  while (daySet.has(format(cursor, "yyyy-MM-dd"))) {
    streak++;
    cursor = subDays(cursor, 1);
  }
  return streak;
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();

  const [mapCount, quizCount, recentMaps, streakSessions] = await Promise.all([
    prisma.map.count({ where: { ownerId: user.id } }),
    prisma.quizSession.count({ where: { userId: user.id } }),
    prisma.map.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 4,
      include: { _count: { select: { nodes: true } } },
    }),
    prisma.quizSession.findMany({
      where: { userId: user.id, completedAt: { gte: subDays(now, 400) } },
      select: { completedAt: true },
    }),
  ]);

  const studyDates = streakSessions.map((s) => new Date(s.completedAt));
  const streak = computeStreak(studyDates, now);

  // Which of the last 7 calendar days (oldest -> today) had activity
  const studyDaySet = new Set(
    studyDates.map((d) => format(startOfDay(d), "yyyy-MM-dd"))
  );
  const weekDays = [];
  for (let i = 6; i >= 0; i--) {
    const d = subDays(startOfDay(now), i);
    weekDays.push({
      label: format(d, "EEEEE"), // single-letter weekday
      studied: studyDaySet.has(format(d, "yyyy-MM-dd")),
    });
  }

  return NextResponse.json({
    name: user.user_metadata?.full_name?.split(" ")[0] ?? "there",
    mapCount,
    quizCount,
    streak,
    weekDays,
    maps: recentMaps.map((m) => ({
      id: m.id,
      title: m.title,
      nodeCount: m._count.nodes,
      updatedAt: m.updatedAt.toISOString(),
    })),
  });
}