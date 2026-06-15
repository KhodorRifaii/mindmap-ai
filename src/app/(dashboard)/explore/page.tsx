"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, Compass } from "lucide-react";
import ExploreCard    from "@/components/explore/ExploreCard";
import ExploreFilters from "@/components/explore/ExploreFilters";
import Pagination     from "@/components/explore/Pagination";
import { useRouter }  from "next/navigation";

export default function ExplorePage() {
  const router = useRouter();
  const [maps,       setMaps]       = useState<any[]>([]);
  const [total,      setTotal]      = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page,       setPage]       = useState(1);
  const [query,      setQuery]      = useState("");
  const [sort,       setSort]       = useState("popular");
  const [loading,    setLoading]    = useState(true);

  const fetchMaps = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q:    query,
        sort,
        page: String(page),
      });
      const res  = await fetch(`/api/explore?${params}`);
      const data = await res.json();
      setMaps(data.maps ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch {}
    setLoading(false);
  }, [query, sort, page]);

  useEffect(() => { fetchMaps(); }, [fetchMaps]);

  useEffect(() => {
    setPage(1);
  }, [query, sort]);

  const handleFork = async (id: string) => {
    const res  = await fetch(`/api/maps/${id}/fork`, { method: "POST" });
    const data = await res.json();
    if (data.map && !data.alreadyForked) {
      router.push(`/maps/${data.map.id}`);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Compass className="w-6 h-6 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold">Explore</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Discover and fork knowledge maps from the community
            {total > 0 && ` · ${total} maps`}
          </p>
        </div>
      </div>

      <ExploreFilters
        query={query} sort={sort}
        onQuery={setQuery} onSort={setSort}
      />

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : maps.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Compass className="w-10 h-10 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">
            {query ? `No maps found for "${query}"` : "No public maps yet. Be the first to publish one!"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {maps.map((map) => (
            <ExploreCard key={map.id} map={map} onFork={handleFork} />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPage={setPage} />
    </div>
  );
}