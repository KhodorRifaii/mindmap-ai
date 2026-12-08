/** Small deterministic graph thumbnail for a map (decorative). */
function rng(seed: string) {
  let s = 0;
  for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export function MiniGraph({ seed, mastery, className }: { seed: string; mastery: number; className?: string }) {
  const r = rng(seed);
  const pts = Array.from({ length: 9 }, (_, i) => ({
    x: Math.round(10 + r() * 100),
    y: Math.round(8 + r() * 54),
    on: i / 9 < mastery / 100,
  }));
  const edges = pts.slice(1).map((p, i) => [pts[Math.floor(r() * (i + 1))], p] as const);
  return (
    <svg viewBox="0 0 120 70" className={className} aria-hidden="true" focusable="false">
      {edges.map(([a, b], i) => (
        <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--rd-line)" strokeWidth="1.25" />
      ))}
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={i === 0 ? 5 : 3.5}
          fill={p.on ? "var(--rd-ok)" : "var(--rd-surface)"}
          stroke={p.on ? "var(--rd-ok)" : "var(--rd-faint)"}
          strokeWidth="1.25"
        />
      ))}
    </svg>
  );
}
