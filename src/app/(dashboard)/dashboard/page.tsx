import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { Map, BookOpen, Brain, ArrowRight } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [mapCount, quizCount, recentMaps] = await Promise.all([
    prisma.map.count({ where: { ownerId: user!.id } }),
    prisma.quizSession.count({ where: { userId: user!.id } }),
    prisma.map.findMany({
      where: { ownerId: user!.id },
      orderBy: { updatedAt: "desc" },
      take: 4,
      include: { _count: { select: { nodes: true } } },
    }),
  ]);

  const name = user?.user_metadata?.full_name?.split(" ")[0] ?? "there";

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-semibold">Good to see you, {name} 👋</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Here&apos;s a summary of your study activity.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Knowledge Maps", value: mapCount,  icon: Map      },
          { label: "Quizzes Taken",  value: quizCount, icon: Brain    },
          { label: "Study Streak",   value: "3 days",  icon: BookOpen },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Icon className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent maps */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">Recent maps</h2>
          <Link href="/maps" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentMaps.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center">
            <p className="text-muted-foreground text-sm">No maps yet.</p>
            <Link href="/maps" className="mt-2 inline-block text-sm font-medium hover:underline">
              Create your first map →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recentMaps.map((map) => (
              <Link key={map.id} href={`/maps/${map.id}`}
                className="group rounded-xl border border-border bg-card p-4 hover:border-primary/50 hover:shadow-sm transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{map.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {map._count.nodes} nodes · Updated {formatDate(map.updatedAt)}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground shrink-0 ml-2 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}