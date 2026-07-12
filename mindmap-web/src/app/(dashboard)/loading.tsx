import { Anton } from "next/font/google";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

export default function Loading() {
  const nodes = [
    { cx: 60, cy: 40, r: 4, d: "0s" },
    { cx: 140, cy: 30, r: 5, d: "0.3s" },
    { cx: 100, cy: 75, r: 6, d: "0.15s" },
    { cx: 40, cy: 95, r: 4, d: "0.5s" },
    { cx: 160, cy: 90, r: 4, d: "0.4s" },
    { cx: 110, cy: 120, r: 5, d: "0.65s" },
    { cx: 55, cy: 135, r: 3, d: "0.8s" },
    { cx: 150, cy: 135, r: 3, d: "0.55s" },
  ];

  const edges = [
    [0, 2], [1, 2], [2, 3], [2, 4], [2, 5], [3, 6], [5, 6], [5, 7], [4, 7], [0, 1],
  ];

  return (
    <div className="relative flex min-h-full flex-col items-center justify-center gap-7 bg-[#040308] py-24">
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse 45% 40% at 50% 45%, rgba(124,58,237,0.12), transparent 70%)" }}
      />

      <svg width="170" height="150" viewBox="0 0 200 175" fill="none" style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id="mm-dbload-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <filter id="mm-dbload-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {edges.map(([a, b], i) => (
          <line
            key={i}
            x1={nodes[a].cx}
            y1={nodes[a].cy}
            x2={nodes[b].cx}
            y2={nodes[b].cy}
            stroke="url(#mm-dbload-grad)"
            strokeWidth="1.5"
            strokeLinecap="round"
            style={{ opacity: 0.25, strokeDasharray: 120, animation: `mmDbEdge 2.2s ease-in-out ${i * 0.15}s infinite` }}
          />
        ))}

        {nodes.map((n, i) => (
          <circle
            key={i}
            cx={n.cx}
            cy={n.cy}
            r={n.r}
            fill="url(#mm-dbload-grad)"
            filter="url(#mm-dbload-glow)"
            style={{ transformOrigin: `${n.cx}px ${n.cy}px`, animation: `mmDbNode 1.8s ease-in-out ${n.d} infinite` }}
          />
        ))}
      </svg>

      <div className="relative flex flex-col items-center gap-3.5">
        <div className="h-[3px] w-36 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full w-1/3 rounded-full"
            style={{ background: "linear-gradient(90deg, transparent, #a78bfa, #22d3ee, transparent)", animation: "mmDbShimmer 1.3s ease-in-out infinite" }}
          />
        </div>
        <span className="text-[11px] uppercase tracking-[0.25em] text-violet-300/40">Loading your workspace</span>
      </div>

      <style>{`
        @keyframes mmDbNode {
          0%, 100% { transform: scale(0.7); opacity: 0.5; }
          50% { transform: scale(1.25); opacity: 1; }
        }
        @keyframes mmDbEdge {
          0% { stroke-dashoffset: 120; opacity: 0.1; }
          50% { stroke-dashoffset: 0; opacity: 0.55; }
          100% { stroke-dashoffset: -120; opacity: 0.1; }
        }
        @keyframes mmDbShimmer {
          0% { transform: translateX(-140%); }
          100% { transform: translateX(400%); }
        }
      `}</style>
    </div>
  );
}