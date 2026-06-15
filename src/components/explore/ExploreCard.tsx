"use client";

import { useState } from "react";
import Link from "next/link";
import { GitFork, Star, Eye, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Props {
  map: {
    id:          string;
    title:       string;
    description: string | null;
    forks:       number;
    createdAt:   string;
    _count:      { nodes: number; collaborators: number };
    owner:       { id: string; name: string | null; avatarUrl: string | null };
  };
  onFork: (id: string) => Promise<void>;
}

export default function ExploreCard({ map, onFork }: Props) {
  const [forking, setForking] = useState(false);
  const [forked,  setForked]  = useState(false);
  const [rating,  setRating]  = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);

  const handleFork = async (e: React.MouseEvent) => {
    e.preventDefault();
    setForking(true);
    await onFork(map.id);
    setForked(true);
    setForking(false);
  };

  const handleRate = async (value: number) => {
    setRating(value);
    await fetch(`/api/maps/${map.id}/rate`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ value }),
    });
  };

  const initials = (map.owner.name ?? "?")
    .split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="group rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col">
      <Link href={`/explore/${map.id}`} className="flex-1 p-5 block">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-sm leading-snug line-clamp-2 flex-1">{map.title}</h3>
        </div>

        {map.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-3">
            {map.description}
          </p>
        )}

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Eye className="w-3 h-3" /> {map._count.nodes} nodes
          </span>
          <span className="flex items-center gap-1">
            <GitFork className="w-3 h-3" /> {map.forks}
          </span>
          <span className="ml-auto">{formatDate(map.createdAt)}</span>
        </div>
      </Link>

      <div className="px-5 py-3 border-t border-border flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {map.owner.avatarUrl ? (
            <img src={map.owner.avatarUrl} alt={map.owner.name ?? ""}
              className="w-5 h-5 rounded-full object-cover shrink-0" />
          ) : (
            <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-[9px] font-semibold shrink-0">
              {initials}
            </div>
          )}
          <span className="text-xs text-muted-foreground truncate">{map.owner.name ?? "Anonymous"}</span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {[1, 2, 3, 4, 5].map((s) => (
            <button key={s}
              onMouseEnter={() => setHoveredStar(s)}
              onMouseLeave={() => setHoveredStar(0)}
              onClick={() => handleRate(s)}
              className="p-0.5"
            >
              <Star className={`w-3 h-3 transition-colors ${
                s <= (hoveredStar || rating)
                  ? "text-amber-400 fill-amber-400"
                  : "text-muted-foreground"
              }`} />
            </button>
          ))}
        </div>

        <button
          onClick={handleFork}
          disabled={forking || forked}
          className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors shrink-0 ${
            forked
              ? "bg-green-500/10 text-green-600 border border-green-500/20"
              : "border border-input hover:bg-accent disabled:opacity-50"
          }`}
        >
          {forking
            ? <Loader2 className="w-3 h-3 animate-spin" />
            : <GitFork className="w-3 h-3" />}
          {forked ? "Forked!" : "Fork"}
        </button>
      </div>
    </div>
  );
}