export interface DailyActivity {
  date:     string;
  sessions: number;
  avgScore: number;
}

export interface MapMastery {
  id:          string;
  title:       string;
  nodes:       number;
  flashcards:  number;
  sessions:    number;
  mastery:     number;
  trend:       number;
  lastStudied: string | null;
}

export interface RecentSession {
  id:          string;
  mapTitle:    string;
  score:       number;
  total:       number;
  pct:         number;
  completedAt: string;
}

export interface AnalyticsOverview {
  totalMaps:      number;
  totalNodes:     number;
  totalFlashcards:number;
  totalSessions:  number;
  weekAvg:        number;
  weekSessions:   number;
}

export interface AnalyticsData {
  overview:       AnalyticsOverview;
  dailyActivity:  DailyActivity[];
  mapMastery:     MapMastery[];
  recentSessions: RecentSession[];
}