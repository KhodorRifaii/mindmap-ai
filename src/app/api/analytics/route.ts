import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { subDays, startOfDay, format } from "date-fns";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const now    = new Date();
    const day30  = subDays(now, 30);
    const day7   = subDays(now, 7);

    const [
      totalMaps,
      totalNodes,
      totalFlashcards,
      totalSessions,
      sessions30d,
      sessions7d,
      mapBreakdown,
      recentSessions,
    ] = await Promise.all([
      prisma.map.count({ where: { ownerId: user.id } }),
      prisma.node.count({ where: { map: { ownerId: user.id } } }),
      prisma.flashcard.count({ where: { map: { ownerId: user.id } } }),
      prisma.quizSession.count({ where: { userId: user.id } }),

      prisma.quizSession.findMany({
        where:   { userId: user.id, completedAt: { gte: day30 } },
        orderBy: { completedAt: "asc" },
        select:  { score: true, total: true, completedAt: true, mapId: true },
      }),

      prisma.quizSession.findMany({
        where:   { userId: user.id, completedAt: { gte: day7 } },
        select:  { score: true, total: true },
      }),

      prisma.map.findMany({
        where:   { ownerId: user.id },
        include: {
          _count:      { select: { nodes: true, flashcards: true } },
          quizSessions: {
            where:   { userId: user.id },
            select:  { score: true, total: true, completedAt: true },
            orderBy: { completedAt: "desc" },
            take:    10,
          },
        },
        orderBy: { updatedAt: "desc" },
        take:    10,
      }),

      prisma.quizSession.findMany({
        where:   { userId: user.id },
        include: { map: { select: { title: true } } },
        orderBy: { completedAt: "desc" },
        take:    8,
      }),
    ]);

    const dailyMap = new Map<string, { sessions: number; avgScore: number; scores: number[] }>();
    for (let i = 29; i >= 0; i--) {
      const key = format(subDays(now, i), "MMM dd");
      dailyMap.set(key, { sessions: 0, avgScore: 0, scores: [] });
    }
    sessions30d.forEach((s) => {
      const key = format(new Date(s.completedAt), "MMM dd");
      const pct = s.total > 0 ? Math.round((s.score / s.total) * 100) : 0;
      const day = dailyMap.get(key);
      if (day) { day.sessions++; day.scores.push(pct); }
    });
    const dailyActivity = Array.from(dailyMap.entries()).map(([date, d]) => ({
      date,
      sessions: d.sessions,
      avgScore: d.scores.length ? Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length) : 0,
    }));

    const weekCorrect = sessions7d.reduce((a, s) => a + s.score, 0);
    const weekTotal   = sessions7d.reduce((a, s) => a + s.total, 0);
    const weekAvg     = weekTotal > 0 ? Math.round((weekCorrect / weekTotal) * 100) : 0;

    const mapMastery = mapBreakdown.map((m) => {
      const allScores = m.quizSessions.map((s) =>
        s.total > 0 ? Math.round((s.score / s.total) * 100) : 0
      );
      const mastery = allScores.length
        ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
        : 0;
      const trend = allScores.length >= 2
        ? allScores[0] - allScores[allScores.length - 1]
        : 0;
      return {
        id:         m.id,
        title:      m.title,
        nodes:      m._count.nodes,
        flashcards: m._count.flashcards,
        sessions:   m.quizSessions.length,
        mastery,
        trend,
        lastStudied: m.quizSessions[0]?.completedAt ?? null,
      };
    });

    return NextResponse.json({
      overview: { totalMaps, totalNodes, totalFlashcards, totalSessions, weekAvg, weekSessions: sessions7d.length },
      dailyActivity,
      mapMastery,
      recentSessions: recentSessions.map((s) => ({
        id:          s.id,
        mapTitle:    s.map.title,
        score:       s.score,
        total:       s.total,
        pct:         s.total > 0 ? Math.round((s.score / s.total) * 100) : 0,
        completedAt: s.completedAt,
      })),
    });
  } catch (err) {
    console.error("[GET /api/analytics]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}