"use client";

import { Search, TrendingUp, Clock, GitFork } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  query:    string;
  sort:     string;
  onQuery:  (q: string) => void;
  onSort:   (s: string) => void;
}

const sorts = [
  { id: "popular", label: "Popular",  icon: TrendingUp },
  { id: "recent",  label: "Recent",   icon: Clock      },
  { id: "forks",   label: "Most forked", icon: GitFork },
];

export default function ExploreFilters({ query, sort, onQuery, onSort }: Props) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search public maps..."
          className="w-full rounded-md border border-input bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <div className="flex items-center gap-1 bg-muted rounded-md p-1 shrink-0">
        {sorts.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => onSort(id)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors",
              sort === id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}>
            <Icon className="w-3 h-3" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}