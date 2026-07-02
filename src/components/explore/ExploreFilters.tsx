"use client";

import { Search } from "lucide-react";

const border = "rgba(139,92,246,.16)";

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
      <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
        <Search className="w-4 h-4" style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "rgba(167,139,250,.5)", pointerEvents: "none" }} />
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search knowledge maps…"
          style={{ width: "100%", borderRadius: 12, border: `1px solid ${border}`, background: "rgba(255,255,255,.05)", padding: ".65rem .85rem .65rem 2.35rem", fontSize: ".85rem", color: "#f0ebff", outline: "none", backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.05)", transition: "all .2s" }}
          onFocus={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.5)"; e.currentTarget.style.background = "rgba(139,92,246,.06)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(139,92,246,.12)"; }}
          onBlur={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.background = "rgba(255,255,255,.05)"; e.currentTarget.style.boxShadow = "inset 0 1px 0 rgba(255,255,255,.05)"; }}
        />
      </div>

      <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,.05)", border: `1px solid ${border}`, borderRadius: 12, padding: 3, backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.05)" }}>
        {SORTS.map((s) => {
          const active = sort === s.id;
          return (
            <button
              key={s.id}
              onClick={() => onSort(s.id)}
              style={{ borderRadius: 9, padding: ".42rem .9rem", fontSize: ".78rem", fontWeight: 600, border: "none", cursor: "pointer", whiteSpace: "nowrap", transition: "all .2s", ...(active ? { background: "linear-gradient(120deg,rgba(167,139,250,.28),rgba(34,211,238,.22))", color: "#f0ebff", boxShadow: "inset 0 0 0 1px rgba(139,92,246,.4)" } : { background: "transparent", color: "rgba(196,181,253,.45)" }) }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.color = "#c4b5fd"; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.color = "rgba(196,181,253,.45)"; }}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}