"use client";

import { useState, useEffect, useCallback } from "react";
import type { KnowledgeMap } from "@/types/map";

function extractError(data: any, status: number): string {
  if (!data?.error) return `Request failed (${status})`;
  if (typeof data.error === "string") return data.error;
  const fe = data.error.fieldErrors;
  if (fe && typeof fe === "object") {
    const first = Object.entries(fe).find(([, msgs]) => Array.isArray(msgs) && msgs.length);
    if (first) return `${first[0]}: ${(first[1] as string[])[0]}`;
  }
  if (Array.isArray(data.error.formErrors) && data.error.formErrors.length) {
    return data.error.formErrors[0];
  }
  return `Request failed (${status})`;
}

export function useMaps() {
  const [maps, setMaps]         = useState<KnowledgeMap[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError]       = useState<string | null>(null);

  const fetchMaps = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/maps");
      if (!res.ok) {
        let message = `Request failed (${res.status})`;
        try { message = extractError(await res.json(), res.status); } catch {}
        throw new Error(message);
      }
      const data = await res.json();
      setMaps(data.maps ?? []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMaps(); }, [fetchMaps]);

  const createMap = async (payload: {
    title: string;
    description?: string;
    isPublic?: boolean;
  }) => {
    const body = {
      title: payload.title,
      ...(payload.description ? { description: payload.description } : {}),
      isPublic: !!payload.isPublic,
    };

    const res = await fetch("/api/maps", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(body),
    });

    if (!res.ok) {
      let message = `Request failed (${res.status})`;
      try { message = extractError(await res.json(), res.status); } catch {}
      throw new Error(message);
    }

    const data = await res.json();
    setMaps((prev) => [data.map, ...prev]);
    return data.map as KnowledgeMap;
  };

  const deleteMap = async (id: string) => {
    await fetch(`/api/maps/${id}`, { method: "DELETE" });
    setMaps((prev) => prev.filter((m) => m.id !== id));
  };

  return { maps, isLoading, error, createMap, deleteMap, refetch: fetchMaps };
}