"use client";

import Link from "next/link";
import { Trash2, Globe, Lock, ArrowRight } from "lucide-react";
import { formatDate } from "@/lib/utils";
import type { KnowledgeMap } from "@/types/map";

interface Props {
  map:      KnowledgeMap & { _count?: { nodes: number } };
  onDelete: (id: string) => void;
}

export default function MapCard({ map, onDelete }: Props) {
  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    if (confirm("Delete this map? This cannot be undone.")) onDelete(map.id);
  };

  return (
    <div className="group relative rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-sm transition-all">
      <Link href={`/maps/${map.id}`} className="block p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-medium text-sm leading-snug line-clamp-2 flex-1">{map.title}</h3>
          <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5 group-hover:text-foreground transition-colors" />
        </div>
        {map.description && (
          <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{map.description}</p>
        )}
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {map.isPublic
              ? <Globe className="w-3.5 h-3.5" />
              : <Lock  className="w-3.5 h-3.5" />}
            {map.isPublic ? "Public" : "Private"}
          </div>
          <span className="text-xs text-muted-foreground">{formatDate(map.updatedAt)}</span>
        </div>
      </Link>
      {/* Delete button */}
      <button
        onClick={handleDelete}
        className="absolute top-3 right-9 opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}