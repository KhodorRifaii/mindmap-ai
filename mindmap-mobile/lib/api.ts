import { supabase } from "./supabase";

const BASE = process.env.EXPO_PUBLIC_APP_URL!;
const TIMEOUT_MS = 15000;

async function getHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  console.log(
    "[api] session?",
    !!session,
    "token:",
    session?.access_token?.slice(0, 20) ?? "none",
  );

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  return headers;
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  if (!BASE) {
    throw new Error(
      "EXPO_PUBLIC_APP_URL is not set. Add it to .env and restart with `npx expo start -c`.",
    );
  }

  const headers = await getHeaders();
  const url = `${BASE}${path}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;

  try {
    res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: { ...headers, ...(options?.headers as Record<string, string>) },
    });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new Error(`Request to ${url} timed out after ${TIMEOUT_MS / 1000}s.`);
    }
    throw new Error(
      `Can't reach ${url}. Is the API running and on the same network?`,
    );
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401) {
    throw new Error("Not authorized. Try signing out and back in.");
  }

  const text = await res.text();

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `Server didn't return JSON (status ${res.status}) from ${url}.`,
    );
  }

  if (!res.ok) {
    const msg =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }

  return data as T;
}

export const getMaps = () => apiFetch<{ maps: any[] }>("/api/maps");

export const getMap = (id: string) => apiFetch<{ map: any }>(`/api/maps/${id}`);

export const getFlashcards = (mapId: string) =>
  apiFetch<{ flashcards: any[] }>(`/api/flashcards?mapId=${mapId}`);

export const generateQuiz = (mapId: string, count = 10) =>
  apiFetch<{ flashcards: any[] }>("/api/ai/quiz", {
    method: "POST",
    body: JSON.stringify({ mapId, count }),
  });

export const saveSession = (payload: any) =>
  apiFetch("/api/quiz-sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export type AnalyticsOverview = {
  totalMaps: number;
  totalNodes: number;
  totalFlashcards: number;
  totalSessions: number;
  weekAvg: number;
  weekSessions: number;
};

export type DailyActivity = {
  date: string;
  sessions: number;
  avgScore: number;
};

export type MapMastery = {
  id: string;
  title: string;
  nodes: number;
  flashcards: number;
  sessions: number;
  mastery: number;
  trend: number;
  lastStudied: string | null;
};

export type RecentSession = {
  id: string;
  mapTitle: string;
  score: number;
  total: number;
  pct: number;
  completedAt: string;
};

export type AnalyticsResponse = {
  overview: AnalyticsOverview;
  dailyActivity: DailyActivity[];
  mapMastery: MapMastery[];
  recentSessions: RecentSession[];
};

export const getAnalytics = () => apiFetch<AnalyticsResponse>("/api/analytics");

export async function streamChat(payload: {
  messages: { role: string; content: string }[];
  mapTitle: string;
  nodeLabels: string[];
  onChunk: (text: string) => void;
}) {
  const headers = await getHeaders();

  const res = await fetch(`${BASE}/api/ai/chat`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      messages: payload.messages,
      mapTitle: payload.mapTitle,
      nodeLabels: payload.nodeLabels,
    }),
  });

  if (!res.ok) {
    throw new Error(`Chat failed (${res.status})`);
  }

  const reader = res.body?.getReader();

  if (!reader) {
    const full = await res.text();
    payload.onChunk(full);
    return;
  }

  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    payload.onChunk(decoder.decode(value, { stream: true }));
  }
}