import { supabase } from "./supabase";

const BASE = process.env.EXPO_PUBLIC_APP_URL!;
const DEFAULT_TIMEOUT_MS = 15000;
const AI_TIMEOUT_MS = 60000;

async function getHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  return headers;
}

function assertBase() {
  if (!BASE) {
    throw new Error(
      "EXPO_PUBLIC_APP_URL is not set. Add it to .env and restart with `npx expo start -c`.",
    );
  }
}

function networkError(url: string, e: unknown, timeoutMs: number): Error {
  if (e instanceof Error && e.name === "AbortError") {
    return new Error(`Request to ${url} timed out after ${timeoutMs / 1000}s.`);
  }
  return new Error(
    `Can't reach ${url}. Is the API running and on the same network?`,
  );
}

export const getRating = (mapId: string) =>
  apiFetch<RatingSummary>(`/api/maps/${mapId}/rate`);


export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  assertBase();

  const headers = await getHeaders();
  const url = `${BASE}${path}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;

  try {
    res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: { ...headers, ...(options?.headers as Record<string, string>) },
    });
  } catch (e) {
    throw networkError(url, e, timeoutMs);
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

// ── Quiz / flashcards ────────────────────────────────────────

export type QuizCard = {
  id: string;
  type: "mcq" | "true_false" | "typed";
  question: string;
  answer: string;
  options: string[];
  acceptable?: string[];
};

export const getFlashcards = (mapId: string) =>
  apiFetch<{ flashcards: QuizCard[] }>(`/api/flashcards?mapId=${mapId}`);

export const generateQuiz = (mapId: string, count = 10) =>
  apiFetch<{ flashcards: QuizCard[] }>(
    "/api/ai/quiz",
    {
      method: "POST",
      body: JSON.stringify({ mapId, count }),
    },
    AI_TIMEOUT_MS,
  );

export const gradeAnswer = (payload: {
  question: string;
  userAnswer: string;
  correctAnswer: string;
  acceptable?: string[];
}) =>
  apiFetch<{ correct: boolean; method: string }>(
    "/api/ai/grade",
    { method: "POST", body: JSON.stringify(payload) },
    AI_TIMEOUT_MS,
  );

export const saveSession = (payload: any) =>
  apiFetch("/api/sessions", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export type QuizHistoryRow = {
  id: string;
  mapId: string;
  mapTitle: string;
  score: number;
  total: number;
  completedAt: string;
};

export const getSessions = () =>
  apiFetch<{ sessions: QuizHistoryRow[] }>("/api/sessions");

// ── Notifications ────────────────────────────────────────────

export type AppNotification = {
  id: string;
  type: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export const getNotifications = () =>
  apiFetch<{ notifications: AppNotification[] }>("/api/notifications");

export const markNotificationRead = (id: string) =>
  apiFetch<{ success: boolean }>(`/api/notifications/${id}`, {
    method: "PATCH",
  });

export const markAllNotificationsRead = () =>
  apiFetch<{ success: boolean }>("/api/notifications", {
    method: "PATCH",
  });

// ── Explore ──────────────────────────────────────────────────

export type ExploreMap = {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  forkOf: string | null;
  ownerId: string;
  owner: { id: string; name: string | null; avatarUrl: string | null } | null;
  _count?: { nodes?: number; collaborators?: number };
  forks: number;
  isForkedByMe: boolean;
};

export type RatingSummary = {
  average: number;
  count: number;
  mine: number | null;
};

export type ExploreResponse = {
  maps: ExploreMap[];
  total: number;
  page: number;
  totalPages: number;
};

export type ExploreSort = "popular" | "recent" | "forks";

export const getExplore = (opts?: {
  q?: string;
  sort?: ExploreSort;
  page?: number;
}) => {
  const qs = new URLSearchParams();
  if (opts?.q) qs.set("q", opts.q);
  if (opts?.sort) qs.set("sort", opts.sort);
  if (opts?.page) qs.set("page", String(opts.page));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<ExploreResponse>(`/api/explore${suffix}`);
};

export const forkMap = (mapId: string) =>
  apiFetch<{ map: { id: string; title: string }; alreadyForked?: boolean }>(
    `/api/maps/${mapId}/fork`,
    { method: "POST" },
  );

export const rateMap = (mapId: string, value: number) =>
  apiFetch<RatingSummary>(`/api/maps/${mapId}/rate`, {
    method: "POST",
    body: JSON.stringify({ value }),
  });


// ── Analytics ────────────────────────────────────────────────

export type AnalyticsOverview = {
  totalCards: number;
  totalMaps: number;
  totalNodes: number;
  totalSessions: number;
  avgScore: number;
  streak: number;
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

// ── Threads / tutor chat ─────────────────────────────────────

export type ChatMessageRow = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type ChatThreadRow = {
  id: string;
  title: string;
  mapId: string;
  mapTitle: string;
  messageCount: number;
  updatedAt: string;
};

export const getThreads = (mapId?: string) =>
  apiFetch<{ threads: ChatThreadRow[] }>(
    mapId ? `/api/threads?mapId=${encodeURIComponent(mapId)}` : "/api/threads",
  );

export const createThread = (mapId: string) =>
  apiFetch<{ thread: { id: string; title: string } }>("/api/threads", {
    method: "POST",
    body: JSON.stringify({ mapId }),
  });

export const getThreadMessages = (threadId: string) =>
  apiFetch<{ messages: ChatMessageRow[] }>(`/api/threads/${threadId}`);

export const saveThreadMessage = (
  threadId: string,
  role: "user" | "assistant",
  content: string,
) =>
  apiFetch<{ message: ChatMessageRow }>(`/api/threads/${threadId}`, {
    method: "POST",
    body: JSON.stringify({ role, content }),
  });

export const deleteThread = (threadId: string) =>
  apiFetch<{ success: boolean }>(`/api/threads/${threadId}`, {
    method: "DELETE",
  });

// ── Node explanation ─────────────────────────────────────────

export type NodeExplanation = {
  overview: string;
  keyPoints: string[];
  examples: { title: string; detail: string }[];
  imageUrl: string | null;
};

const EXPLAIN_TIMEOUT_MS = 60000;

export async function explainNode(payload: {
  label: string;
  summary?: string | null;
  mapTitle?: string | null;
}): Promise<NodeExplanation> {
  assertBase();

  const headers = await getHeaders();
  const url = `${BASE}/api/ai/explain`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EXPLAIN_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        label: payload.label,
        summary: payload.summary ?? undefined,
        mapTitle: payload.mapTitle ?? undefined,
      }),
    });
  } catch (e) {
    throw networkError(url, e, EXPLAIN_TIMEOUT_MS);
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
    throw new Error(`Server didn't return JSON (status ${res.status}).`);
  }

  if (!res.ok) {
    const msg =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : `Couldn't explain that concept (${res.status})`;
    throw new Error(msg);
  }

  return data as NodeExplanation;
}

// ── Streaming tutor chat ─────────────────────────────────────

const STREAM_CONNECT_TIMEOUT_MS = 30000;
const STREAM_TOTAL_TIMEOUT_MS = 180000;

export async function streamChat(payload: {
  messages: { role: string; content: string }[];
  mapTitle: string;
  nodeLabels: string[];
  onChunk: (text: string) => void;
  signal?: AbortSignal;
}) {
  assertBase();

  const headers = await getHeaders();
  const url = `${BASE}/api/ai/chat`;

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  payload.signal?.addEventListener("abort", onAbort);

  let connectTimer: ReturnType<typeof setTimeout> | null = setTimeout(
    () => controller.abort(),
    STREAM_CONNECT_TIMEOUT_MS,
  );

  const totalTimer = setTimeout(
    () => controller.abort(),
    STREAM_TOTAL_TIMEOUT_MS,
  );

  const cleanup = () => {
    if (connectTimer) {
      clearTimeout(connectTimer);
      connectTimer = null;
    }
    clearTimeout(totalTimer);
    payload.signal?.removeEventListener("abort", onAbort);
  };

  let res: Response;

  try {
    res = await fetch(url, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        messages: payload.messages,
        mapTitle: payload.mapTitle,
        nodeLabels: payload.nodeLabels,
      }),
    });
  } catch (e) {
    cleanup();
    throw networkError(url, e, STREAM_CONNECT_TIMEOUT_MS);
  }

  if (connectTimer) {
    clearTimeout(connectTimer);
    connectTimer = null;
  }

  if (res.status === 401) {
    cleanup();
    throw new Error("Not authorized. Try signing out and back in.");
  }

  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.text();
      const parsed = JSON.parse(body);
      if (parsed?.error) detail = `: ${parsed.error}`;
    } catch {
    }
    cleanup();
    throw new Error(`The tutor couldn't respond (${res.status})${detail}`);
  }

  const reader = res.body?.getReader?.();

  if (!reader) {
    try {
      const full = await res.text();
      if (full) payload.onChunk(full);
      return;
    } catch (e) {
      throw networkError(url, e, STREAM_TOTAL_TIMEOUT_MS);
    } finally {
      cleanup();
    }
  }

  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      payload.onChunk(decoder.decode(value, { stream: true }));
    }
  } catch (e) {
    throw networkError(url, e, STREAM_TOTAL_TIMEOUT_MS);
  } finally {
    cleanup();
    reader.releaseLock();
  }
}