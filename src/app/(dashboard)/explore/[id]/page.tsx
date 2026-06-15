"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, GitFork, ArrowLeft, Globe, User } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function PublicMapPage() {
  const { id }  = useParams<{ id: string }>();
  const router  = useRouter();
  const [map,     setMap]     = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [forking, setForking] = useState(false);
  const [forked,  setForked]  = useState(false);

  useEffect(() => {
    fetch(`/api/maps/${id}`)
      .then((r) => r.json())
      .then((d) => setMap(d.map))
      .finally(() => setLoading(false));
  }, [id]);

  const handleFork = async () => {
    setForking(true);
    const res  = await fetch(`/api/maps/${id}/fork`, { method: "POST" });
    const data = await res.json();
    setForking(false);
    if (data.map) {
      setForked(true);
      setTimeout(() => router.push(`/maps/${data.map.id}`), 800);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
    </div>
  );

  if (!map) return (
    <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
      Map not found.
    </div>
  );

  const initials = (map.owner?.name ?? "?")
    .split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button onClick={() => router.back()}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to explore
      </button>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
              <span className="text-xs text-muted-foreground">Public map</span>
            </div>
            <h1 className="text-xl font-semibold">{map.title}</h1>
            {map.description && (
              <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{map.description}</p>
            )}
          </div>

          <button
            onClick={handleFork}
            disabled={forking || forked}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors shrink-0 ${
              forked
                ? "bg-green-500/10 text-green-600 border border-green-500/20"
                : "bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            }`}
          >
            {forking
              ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
              : <GitFork className="w-3.5 h-3.5" />}
            {forked ? "Forked! Redirecting..." : "Fork this map"}
          </button>
        </div>

        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            {map.owner?.avatarUrl ? (
              <img src={map.owner.avatarUrl} className="w-6 h-6 rounded-full object-cover" alt="" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-[10px] font-semibold">
                {initials}
              </div>
            )}
            <span className="text-sm text-muted-foreground">{map.owner?.name ?? "Anonymous"}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {map.nodes?.length ?? 0} nodes
          </span>
          <span className="text-xs text-muted-foreground">
            {map.edges?.length ?? 0} connections
          </span>
          <span className="text-xs text-muted-foreground ml-auto">
            Published {formatDate(map.createdAt)}
          </span>
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold mb-3">Concepts in this map</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(map.nodes ?? []).map((node: any) => (
            <div key={node.id}
              className="rounded-lg border border-border bg-card p-3 flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium">{node.label}</p>
                {node.summary && (
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed line-clamp-2">
                    {node.summary}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {(map.nodes ?? []).length > 0 && (
        <div className="rounded-xl border border-border bg-card p-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Like this map?</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Fork it to your account and start building on top of it.
            </p>
          </div>
          <button onClick={handleFork} disabled={forking || forked}
            className="flex items-center gap-2 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors shrink-0">
            {forking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitFork className="w-3.5 h-3.5" />}
            {forked ? "Forked!" : "Fork map"}
          </button>
        </div>
      )}
    </div>
  );
}