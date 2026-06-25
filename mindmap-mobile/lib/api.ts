import { supabase } from "./supabase";

const BASE = process.env.EXPO_PUBLIC_APP_URL!;

async function getHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  return {
    "Content-Type": "application/json",
    "Authorization": session ? `Bearer ${session.access_token}` : "",
  };
}

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = await getHeaders();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { ...headers, ...options?.headers },
  });

  const text = await res.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `Server didn't return JSON (status ${res.status}). Check that the API is reachable at ${BASE}.`
    );
  }

  if (!res.ok) throw new Error(data?.error ?? "Request failed");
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
  apiFetch("/api/quiz-sessions", { method: "POST", body: JSON.stringify(payload) });

export async function streamChat(payload: {
  messages: { role: string; content: string }[];
  mapTitle: string;
  nodeLabels: string[];
  onChunk: (text: string) => void;
}) {
  const headers = await getHeaders();
  const res = await fetch(`${BASE}/api/ai/chat`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: payload.messages,
      mapTitle: payload.mapTitle,
      nodeLabels: payload.nodeLabels,
    }),
  });
  const reader = res.body?.getReader();
  const decoder = new TextDecoder();
  if (!reader) return;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    payload.onChunk(decoder.decode(value, { stream: true }));
  }
}