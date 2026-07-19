import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import { supabase } from "@/lib/supabase";
import { apiFetch } from "@/lib/api";

const BASE = process.env.EXPO_PUBLIC_APP_URL!;
const UPLOAD_TIMEOUT_MS = 60000;
const GENERATE_TIMEOUT_MS = 120000;

export type PickedFile = {
  uri: string;
  name: string;
  mimeType?: string | null;
  size?: number | null;
};

export type GenerationStage =
  | "creating"
  | "uploading"
  | "extracting"
  | "generating"
  | "done";

export const ACCEPTED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
];

export const MAX_FILE_BYTES = 8 * 1024 * 1024;

function extensionOf(name: string) {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i).toLowerCase();
}

export function validateFile(file: PickedFile): string | null {
  const ext = extensionOf(file.name);

  if (ext === ".doc") {
    return "Legacy .doc files aren't supported. Save it as .docx and try again.";
  }

  const allowed = [".pdf", ".docx", ".txt", ".md"];
  if (!allowed.includes(ext)) {
    return "Choose a PDF, Word (.docx), Markdown, or text file.";
  }

  if (typeof file.size === "number" && file.size > MAX_FILE_BYTES) {
    return "That file is larger than 8 MB. Try a smaller document.";
  }

  return null;
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  const headers: Record<string, string> = {};
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }
  return headers;
}

export async function createMap(title: string, description?: string) {
  return apiFetch<{ map: { id: string; title: string } }>("/api/maps", {
    method: "POST",
    body: JSON.stringify({
      title: title.trim().slice(0, 100),
      description: description?.trim().slice(0, 500) || undefined,
      isPublic: false,
    }),
  });
}

async function readWebBase64(uri: string): Promise<string> {
  const res = await fetch(uri);
  const blob = await res.blob();

  const dataUrl: string = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("FileReader failed"));
    reader.readAsDataURL(blob);
  });

  const comma = dataUrl.indexOf(",");
  return comma === -1 ? dataUrl : dataUrl.slice(comma + 1);
}

async function readNativeBase64(uri: string): Promise<string> {
  const candidates = [uri];

  try {
    const decoded = decodeURI(uri);
    if (decoded !== uri) candidates.push(decoded);
  } catch {
  }

  let lastError: unknown = null;

  for (const candidate of candidates) {
    try {
      return await FileSystem.readAsStringAsync(candidate, {
        encoding: FileSystem.EncodingType.Base64,
      });
    } catch (e) {
      lastError = e;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function readFileBase64(file: PickedFile): Promise<string> {
  try {
    return Platform.OS === "web"
      ? await readWebBase64(file.uri)
      : await readNativeBase64(file.uri);
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    throw new Error(
      "Couldn't read that file from your device. Try picking it again. (" + detail + ")",
    );
  }
}

export async function uploadDocument(mapId: string, file: PickedFile) {
  const headers = await authHeaders();
  const url = `${BASE}/api/upload`;

  const base64 = await readFileBase64(file);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        mapId,
        filename: file.name,
        mimeType: file.mimeType ?? "application/octet-stream",
        data: base64,
      }),
      signal: controller.signal,
    });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new Error("Upload timed out. Check your connection and try again.");
    }
    throw new Error("Couldn't reach the server. Is it running on the same network?");
  } finally {
    clearTimeout(timer);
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
        : `Upload failed (${res.status})`;
    throw new Error(msg);
  }

  return data as { documentId: string; text: string };
}

export async function generateFromText(mapId: string, text: string) {
  const headers = await authHeaders();
  const url = `${BASE}/api/ai/generate-map`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GENERATE_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ mapId, text }),
      signal: controller.signal,
    });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new Error("Generation timed out. The document may be too large.");
    }
    throw new Error("Couldn't reach the server while generating.");
  } finally {
    clearTimeout(timer);
  }

  const body = await res.text();
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(`Server didn't return JSON (status ${res.status}).`);
  }

  if (!res.ok) {
    const msg =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : `Generation failed (${res.status})`;
    throw new Error(msg);
  }

  return data as { nodes: unknown[]; edges: unknown[] };
}

export async function generateMapFromFile(
  file: PickedFile,
  title: string,
  onStage: (stage: GenerationStage) => void,
): Promise<{ mapId: string; nodeCount: number }> {
  const invalid = validateFile(file);
  if (invalid) throw new Error(invalid);

  onStage("creating");
  const { map } = await createMap(title || file.name.replace(/\.[^.]+$/, ""));

  onStage("uploading");
  const { text } = await uploadDocument(map.id, file);

  onStage("generating");
  const result = await generateFromText(map.id, text);

  onStage("done");
  return { mapId: map.id, nodeCount: result.nodes.length };
}

export async function inviteCollaborator(
  mapId: string,
  email: string,
  role: "VIEWER" | "EDITOR" = "EDITOR",
) {
  const clean = email.trim().toLowerCase();

  if (!clean) throw new Error("Enter an email address.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    throw new Error("That doesn't look like a valid email.");
  }

  return apiFetch<{ collaborator: { id: string; role: string } }>(
    "/api/collaborators",
    {
      method: "POST",
      body: JSON.stringify({ mapId, email: clean, role }),
    },
  );
}

const YOUTUBE_TIMEOUT_MS = 60000;

export function isYoutubeUrl(raw: string): boolean {
  const v = raw.trim();
  if (!v) return false;
  return /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)[\w-]{11}/.test(v)
    || /^[\w-]{11}$/.test(v);
}

export async function transcribeYoutube(mapId: string, url: string) {
  const headers = await authHeaders();
  const endpoint = `${BASE}/api/youtube`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), YOUTUBE_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ mapId, url: url.trim() }),
      signal: controller.signal,
    });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new Error("Fetching the transcript timed out. Try again.");
    }
    throw new Error("Couldn't reach the server. Is it running on the same network?");
  } finally {
    clearTimeout(timer);
  }

  const body = await res.text();
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(`Server didn't return JSON (status ${res.status}).`);
  }

  if (!res.ok) {
    const msg =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : `Couldn't process that video (${res.status})`;
    throw new Error(msg);
  }

  return data as { documentId: string; text: string };
}

export async function generateMapFromYoutube(
  url: string,
  title: string,
  onStage: (stage: GenerationStage) => void,
): Promise<{ mapId: string; nodeCount: number }> {
  if (!isYoutubeUrl(url)) {
    throw new Error("That doesn't look like a valid YouTube link.");
  }

  onStage("creating");
  const { map } = await createMap(title || "YouTube video");

  onStage("uploading");
  const { text } = await transcribeYoutube(map.id, url);

  onStage("generating");
  const result = await generateFromText(map.id, text);

  onStage("done");
  return { mapId: map.id, nodeCount: result.nodes.length };
}

export async function deleteMap(mapId: string) {
  return apiFetch<{ success: boolean }>(`/api/maps/${mapId}`, {
    method: "DELETE",
  });
}