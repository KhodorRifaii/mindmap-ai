"use client";

import { useState, useEffect, useCallback } from "react";
import type { KnowledgeMap } from "@/types/map";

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
        try {
          const data = await res.json();
          if (data?.error) message = typeof data.error === "string" ? data.error : message;
        } catch {}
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
    const res = await fetch("/api/maps", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(payload),
    });
    if (!res.ok) {
      let message = `Request failed (${res.status})`;
      try {
        const data = await res.json();
        if (data?.error) message = typeof data.error === "string" ? data.error : message;
      } catch {}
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