"use client";

import { Search } from "lucide-react";

const border = "rgba(139,92,246,.14)";

const SORTS = [
  { id: "popular", label: "Popular" },
  { id: "recent",  label: "Recent"  },
  { id: "nodes",   label: "Most nodes" },
];

export default function ExploreFilters({
  query, sort, onQuery, onSort,
}: {
  query: string;
  sort: string;
  onQuery: (v: string) => void;
  onSort: (v: string) => void;
}) {
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
      {/* search */}
      <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
        <Search className="w-4 h-4" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "rgba(167,139,250,.5)" }} />
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search knowledge maps..."
          style={{ width: "100%", borderRadius: 10, border: `1px solid ${border}`, background: "rgba(255,255,255,.03)", padding: ".6rem .75rem .6rem 2.25rem", fontSize: ".85rem", color: "#f0ebff", outline: "none", backdropFilter: "blur(8px)" }}
          onFocus={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.5)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(139,92,246,.12)"; }}
          onBlur={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; }}
        />
      </div>

      {/* sort segmented control */}
      <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,.03)", border: `1px solid ${border}`, borderRadius: 10, padding: 3 }}>
        {SORTS.map((s) => {
          const active = sort === s.id;
          return (
            <button
              key={s.id}
              onClick={() => onSort(s.id)}
              style={{ borderRadius: 8, padding: ".4rem .85rem", fontSize: ".78rem", fontWeight: 600, border: "none", cursor: "pointer", whiteSpace: "nowrap", transition: "all .2s", ...(active ? { background: "rgba(139,92,246,.2)", color: "#f0ebff" } : { background: "transparent", color: "rgba(196,181,253,.45)" }) }}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}