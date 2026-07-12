"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

const border = "rgba(139,92,246,.16)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";

export default function Pagination({
  page, totalPages, onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
}) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const from = Math.max(1, page - 2);
  const to   = Math.min(totalPages, page + 2);
  for (let i = from; i <= to; i++) pages.push(i);

  const navBtn = (disabled: boolean) => ({
    width: 36, height: 36, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
    border: `1px solid ${border}`, background: "rgba(255,255,255,.05)", color: "rgba(196,181,253,.6)",
    backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.05)",
    cursor: disabled ? "default" : "pointer", opacity: disabled ? .35 : 1, transition: "all .2s",
  }) as React.CSSProperties;

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
      <button
        onClick={() => page > 1 && onPage(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        style={navBtn(page <= 1)}
        onMouseEnter={(e) => { if (page > 1) e.currentTarget.style.borderColor = "rgba(139,92,246,.4)"; }}
        onMouseLeave={(e) => { if (page > 1) e.currentTarget.style.borderColor = border; }}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {from > 1 && (
        <>
          <PageNum n={1} active={page === 1} onPage={onPage} />
          {from > 2 && <span style={{ color: "rgba(196,181,253,.3)", padding: "0 2px" }}>…</span>}
        </>
      )}

      {pages.map((n) => <PageNum key={n} n={n} active={n === page} onPage={onPage} />)}

      {to < totalPages && (
        <>
          {to < totalPages - 1 && <span style={{ color: "rgba(196,181,253,.3)", padding: "0 2px" }}>…</span>}
          <PageNum n={totalPages} active={page === totalPages} onPage={onPage} />
        </>
      )}

      <button
        onClick={() => page < totalPages && onPage(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
        style={navBtn(page >= totalPages)}
        onMouseEnter={(e) => { if (page < totalPages) e.currentTarget.style.borderColor = "rgba(139,92,246,.4)"; }}
        onMouseLeave={(e) => { if (page < totalPages) e.currentTarget.style.borderColor = border; }}
      >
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
        minWidth: 36, height: 36, borderRadius: 10, fontSize: ".8rem", fontWeight: 700, padding: "0 .5rem",
        border: active ? "1px solid transparent" : `1px solid ${border}`, cursor: "pointer", transition: "all .2s",
        backdropFilter: "blur(16px)",
        ...(active
          ? { background: gradient, color: "#0a0118", boxShadow: "0 0 20px -6px rgba(167,139,250,.7)" }
          : { background: "rgba(255,255,255,.05)", color: "rgba(196,181,253,.6)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.05)" }),
      }}
      onMouseEnter={(e) => { if (!active) { e.currentTarget.style.borderColor = "rgba(139,92,246,.4)"; e.currentTarget.style.color = "#c4b5fd"; } }}
      onMouseLeave={(e) => { if (!active) { e.currentTarget.style.borderColor = border; e.currentTarget.style.color = "rgba(196,181,253,.6)"; } }}
    >
      {n}
    </button>
  );
}