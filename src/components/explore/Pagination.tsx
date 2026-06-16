"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

const border = "rgba(139,92,246,.14)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";

export default function Pagination({
  page, totalPages, onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
}) {
  if (totalPages <= 1) return null;

  // windowed page numbers around the current page
  const pages: number[] = [];
  const from = Math.max(1, page - 2);
  const to   = Math.min(totalPages, page + 2);
  for (let i = from; i <= to; i++) pages.push(i);

  const navBtn = (disabled: boolean) => ({
    width: 34, height: 34, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
    border: `1px solid ${border}`, background: "rgba(255,255,255,.03)", color: "rgba(196,181,253,.55)",
    cursor: disabled ? "default" : "pointer", opacity: disabled ? .4 : 1, transition: "all .2s",
  }) as React.CSSProperties;

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
      <button onClick={() => page > 1 && onPage(page - 1)} disabled={page <= 1} style={navBtn(page <= 1)}>
        <ChevronLeft className="w-4 h-4" />
      </button>

      {from > 1 && (
        <>
          <PageNum n={1} active={page === 1} onPage={onPage} />
          {from > 2 && <span style={{ color: "rgba(196,181,253,.35)", padding: "0 2px" }}>…</span>}
        </>
      )}

      {pages.map((n) => <PageNum key={n} n={n} active={n === page} onPage={onPage} />)}

      {to < totalPages && (
        <>
          {to < totalPages - 1 && <span style={{ color: "rgba(196,181,253,.35)", padding: "0 2px" }}>…</span>}
          <PageNum n={totalPages} active={page === totalPages} onPage={onPage} />
        </>
      )}

      <button onClick={() => page < totalPages && onPage(page + 1)} disabled={page >= totalPages} style={navBtn(page >= totalPages)}>
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

function PageNum({ n, active, onPage }: { n: number; active: boolean; onPage: (p: number) => void }) {
  return (
    <button
      onClick={() => onPage(n)}
      style={{
        minWidth: 34, height: 34, borderRadius: 8, fontSize: ".8rem", fontWeight: 600, padding: "0 .5rem",
        border: active ? "1px solid transparent" : `1px solid ${border}`, cursor: "pointer", transition: "all .2s",
        ...(active ? { background: gradient, color: "#0a0118" } : { background: "rgba(255,255,255,.03)", color: "rgba(196,181,253,.55)" }),
      }}
    >
      {n}
    </button>
  );
}