"use client";

import { Loader2 } from "lucide-react";
import { useAnalytics } from "@/hooks/useAnalytics";
import WeeklyReport  from "@/components/analytics/WeeklyReport";
import ActivityChart from "@/components/analytics/ActivityChart";
import MasteryHeatmap from "@/components/analytics/MasteryHeatmap";
import ScoreHistory   from "@/components/analytics/ScoreHistory";

export default function AnalyticsPage() {
  const { data, isLoading, error } = useAnalytics();

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
    </div>
  );

  if (error) return (
    <div className="flex items-center justify-center h-64 text-destructive text-sm">{error}</div>
  );

  if (!data) return null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Your study progress and performance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <ActivityChart data={data.dailyActivity} />
          <MasteryHeatmap maps={data.mapMastery} />
        </div>

        <div className="space-y-6">
          <WeeklyReport overview={data.overview} />
          <ScoreHistory sessions={data.recentSessions} />
        </div>
      </div>
    </div>
  );
}