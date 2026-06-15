"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  page:       number;
  totalPages: number;
  onPage:     (p: number) => void;
}

export default function Pagination({ page, totalPages, onPage }: Props) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
    if (totalPages <= 5) return i + 1;
    if (page <= 3) return i + 1;
    if (page >= totalPages - 2) return totalPages - 4 + i;
    return page - 2 + i;
  });

  return (
    <div className="flex items-center justify-center gap-1">
      <button onClick={() => onPage(page - 1)} disabled={page === 1}
        className="p-2 rounded-md border border-input hover:bg-accent disabled:opacity-30 transition-colors">
        <ChevronLeft className="w-4 h-4" />
      </button>

      {pages[0] > 1 && (
        <>
          <button onClick={() => onPage(1)}
            className="w-9 h-9 rounded-md border border-input text-sm hover:bg-accent transition-colors">1</button>
          {pages[0] > 2 && <span className="text-muted-foreground text-sm px-1">…</span>}
        </>
      )}

      {pages.map((p) => (
        <button key={p} onClick={() => onPage(p)}
          className={cn(
            "w-9 h-9 rounded-md border text-sm transition-colors",
            p === page
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input hover:bg-accent"
          )}>
          {p}
        </button>
      ))}

      {pages[pages.length - 1] < totalPages && (
        <>
          {pages[pages.length - 1] < totalPages - 1 && <span className="text-muted-foreground text-sm px-1">…</span>}
          <button onClick={() => onPage(totalPages)}
            className="w-9 h-9 rounded-md border border-input text-sm hover:bg-accent transition-colors">
            {totalPages}
          </button>
        </>
      )}

      <button onClick={() => onPage(page + 1)} disabled={page === totalPages}
        className="p-2 rounded-md border border-input hover:bg-accent disabled:opacity-30 transition-colors">
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}