"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, FileText, ArrowRight, X } from "lucide-react";

interface MapResult {
  id: string;
  title: string;
  description?: string | null;
  _count?: { nodes: number };
  nodeCount?: number;
}

export default function MapSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MapResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const runSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/maps?q=${encodeURIComponent(q)}`);
      const data = res.ok ? await res.json() : { maps: [] };
      const maps: MapResult[] = (data.maps ?? []).slice(0, 6);
      setResults(maps);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    debounceRef.current = setTimeout(() => runSearch(query), 250);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, runSearch]);

  const go = (id: string) => {
    setOpen(false);
    setQuery("");
    router.push(`/maps/${id}`);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") {
      if (active >= 0 && results[active]) go(results[active].id);
      else if (query.trim()) { setOpen(false); router.push(`/maps?q=${encodeURIComponent(query)}`); }
    } else if (e.key === "Escape") { setOpen(false); }
  };

  return (
    <div ref={boxRef} style={{ position: "relative" }}>
      <div
        className="hidden md:flex items-center gap-2 rounded-lg px-3 py-1.5"
        style={{ background: "rgba(255,255,255,.04)", border: `1px solid ${open ? "rgba(139,92,246,.4)" : "rgba(139,92,246,.14)"}`, transition: "border-color .2s", width: 220 }}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" style={{ color: "rgba(167,139,250,.6)" }} />
        ) : (
          <Search className="w-3.5 h-3.5 shrink-0" style={{ color: "rgba(167,139,250,.5)" }} />
        )}
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder="Search maps…"
          className="bg-transparent text-sm outline-none flex-1 min-w-0"
          style={{ color: "#f0ebff" }}
        />
        {query && (
          <button onClick={() => { setQuery(""); inputRef.current?.focus(); }} aria-label="Clear" style={{ display: "flex", border: "none", background: "transparent", cursor: "pointer", color: "rgba(196,181,253,.5)" }}>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && query.trim() && (
        <div
          style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, right: 0, minWidth: 280, borderRadius: 14, background: "rgba(8,5,18,0.97)", border: "1px solid rgba(139,92,246,.2)", boxShadow: "0 24px 60px -20px rgba(124,58,237,.5)", backdropFilter: "blur(16px)", overflow: "hidden", zIndex: 60 }}
        >
          {loading && results.length === 0 ? (
            <div style={{ padding: "1.25rem", display: "flex", justifyContent: "center" }}>
              <Loader2 className="w-4 h-4 animate-spin" style={{ color: "rgba(167,139,250,.6)" }} />
            </div>
          ) : results.length === 0 ? (
            <div style={{ padding: "1.25rem", textAlign: "center", fontSize: ".8rem", color: "rgba(196,181,253,.45)" }}>
              No maps found for “{query}”
            </div>
          ) : (
            <div style={{ padding: 6 }}>
              {results.map((m, i) => {
                const count = m._count?.nodes ?? m.nodeCount ?? 0;
                const isActive = i === active;
                return (
                  <button
                    key={m.id}
                    onClick={() => go(m.id)}
                    onMouseEnter={() => setActive(i)}
                    style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: ".6rem .7rem", borderRadius: 10, border: "none", cursor: "pointer", textAlign: "left", background: isActive ? "rgba(139,92,246,.14)" : "transparent", transition: "background .15s" }}
                  >
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 30, height: 30, borderRadius: 8, background: "rgba(139,92,246,.16)", flexShrink: 0 }}>
                      <FileText className="w-3.5 h-3.5" style={{ color: "#a78bfa" }} />
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: ".82rem", fontWeight: 600, color: "#f0ebff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.title}</span>
                      <span style={{ display: "block", fontSize: ".68rem", color: "rgba(196,181,253,.4)" }}>{count} nodes</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: isActive ? "#a78bfa" : "rgba(167,139,250,.3)" }} />
                  </button>
                );
              })}
              <button
                onClick={() => { setOpen(false); router.push(`/maps?q=${encodeURIComponent(query)}`); }}
                style={{ width: "100%", marginTop: 4, padding: ".5rem", borderRadius: 10, border: "none", cursor: "pointer", background: "transparent", fontSize: ".72rem", fontWeight: 600, color: "rgba(167,139,250,.7)", borderTop: "1px solid rgba(139,92,246,.1)" }}
              >
                See all results for “{query}”
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}