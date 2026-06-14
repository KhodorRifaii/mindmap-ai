"use client";

import { useState, useEffect } from "react";
import type { AnalyticsData } from "@/types/analytics";

export function useAnalytics() {
  const [data,      setData]    = useState<AnalyticsData | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [error,     setError]   = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, isLoading, error };
}