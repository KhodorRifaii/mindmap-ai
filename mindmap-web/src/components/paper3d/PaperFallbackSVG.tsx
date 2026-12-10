"use client";

import type { PaperGraph } from "./graphAdapter";

interface PaperFallbackSVGProps {
  graph: PaperGraph;
  activeNodeId: number;
  onSelectNode: (id: number) => void;
  reason: "reduced-motion" | "no-webgl";
}

/**
 * Editorial architectural SVG fallback rendered under `prefers-reduced-motion: reduce`
 * or when WebGL is unavailable/lost. Preserves full interactive node selection,
 * thread highlighting, and exact paper citation markers.
 */
export default function PaperFallbackSVG({
  graph,
  activeNodeId,
  onSelectNode,
  reason,
}: PaperFallbackSVGProps) {
  const activeNode =
    graph.nodes.find((n) => n.id === activeNodeId) ?? graph.nodes[0];

  // Project 3D coordinates deterministically into an isometric 760x540 SVG viewBox
  const projectPoint = (x: number, y: number, z: number): [number, number] => {
    const isoX = 376 + x * 112 - z * 46;
    const isoY = 355 - y * 106 + z * 34 + x * 14;
    return [Math.round(isoX * 10) / 10, Math.round(isoY * 10) / 10];
  };

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col justify-between overflow-hidden select-none">
      <svg
        viewBox="0 0 760 540"
        className="min-h-0 w-full flex-1"
        role="img"
        aria-label={`Static diagram of ${graph.title} showing ${graph.nodes.length} concepts connected to cited document lines`}
      >
        <defs>
          <radialGradient id="p3d-vellum-grad" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#F5F1E8" />
            <stop offset="100%" stopColor="#E3DDD0" />
          </radialGradient>
          <radialGradient id="p3d-vellum-active" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFFDFB" />
            <stop offset="62%" stopColor="#FBEAE4" />
            <stop offset="100%" stopColor="#E8BEB3" />
          </radialGradient>
          <filter id="p3d-sheet-shadow" x="-15%" y="-15%" width="130%" height="140%">
            <feDropShadow
              dx="0"
              dy="14"
              stdDeviation="14"
              floodColor="#2C261D"
              floodOpacity="0.14"
            />
          </filter>
        </defs>

        {/* Isometric architectural drafting floor grid */}
        <g stroke="#E3DDD2" strokeWidth="1" opacity="0.85">
          {Array.from({ length: 11 }, (_, i) => {
            const t = i - 5;
            const [x1, y1] = projectPoint(t * 0.65, -0.35, -2.4);
            const [x2, y2] = projectPoint(t * 0.65, -0.35, 2.4);
            const [x3, y3] = projectPoint(-3.2, -0.35, t * 0.48);
            const [x4, y4] = projectPoint(3.2, -0.35, t * 0.48);
            return (
              <g key={`grid-${i}`}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} />
                <line x1={x3} y1={y3} x2={x4} y2={y4} />
              </g>
            );
          })}
        </g>

        {/* Stacked cotton paper PDF sheets */}
        <g filter="url(#p3d-sheet-shadow)">
          {[4, 3, 2, 1, 0].map((layer) => {
            const dy = layer * 4.5;
            const dx = layer * -2.2;
            return (
              <path
                key={`sheet-${layer}`}
                d={`M ${175 + dx} ${366 + dy} Q ${365 + dx} ${334 + dy} ${532 + dx} ${320 + dy} L ${598 + dx} ${418 + dy} Q ${402 + dx} ${444 + dy} ${232 + dx} ${472 + dy} Z`}
                fill={layer === 0 ? "#FCFBF7" : "#F5F1E8"}
                stroke="#D6CFC2"
                strokeWidth="1.1"
              />
            );
          })}
        </g>

        {/* Simulated text lines + active vermilion highlight bar on top sheet */}
        <g>
          {Array.from({ length: 8 }, (_, idx) => {
            const t = idx / 7;
            const xStart = 206 + t * 26;
            const yStart = 368 + t * 11.5;
            const xEnd = 514 + t * 28;
            const yEnd = 334 + t * 11.5;
            const isHighlighted =
              activeNode && idx === Math.min(7, Math.floor(activeNode.pageLineIndex / 2));
            return (
              <g key={`pline-${idx}`}>
                {isHighlighted ? (
                  <line
                    x1={xStart - 4}
                    y1={yStart}
                    x2={xEnd + 4}
                    y2={yEnd}
                    stroke="#D9432B"
                    strokeOpacity="0.22"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                ) : null}
                <line
                  x1={xStart}
                  y1={yStart}
                  x2={xEnd}
                  y2={yEnd}
                  stroke={isHighlighted ? "#141413" : "#8A8479"}
                  strokeOpacity={isHighlighted ? "0.78" : "0.42"}
                  strokeWidth={isHighlighted ? "2.1" : "1.4"}
                  strokeDasharray="24 5 38 6 19 5"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>

        {/* Semantic node-to-node threads */}
        {graph.edges.map((edge) => {
          const a = graph.nodes.find((n) => n.id === edge.from);
          const b = graph.nodes.find((n) => n.id === edge.to);
          if (!a || !b) return null;
          const [x1, y1] = projectPoint(...a.heroPos);
          const [x2, y2] = projectPoint(...b.heroPos);
          const connected =
            activeNode?.id === a.id || activeNode?.id === b.id;
          const midX = (x1 + x2) / 2;
          const midY = Math.min(y1, y2) - 22;
          return (
            <path
              key={edge.id}
              d={`M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`}
              fill="none"
              stroke={connected ? "#D9432B" : "#767067"}
              strokeWidth={connected ? "2" : "1.15"}
              strokeOpacity={connected ? "0.92" : "0.34"}
            />
          );
        })}

        {/* Page-to-node curved peel threads */}
        {graph.nodes.map((node) => {
          const [ax, ay] = projectPoint(
            node.pageAnchorXZ[0],
            -0.05,
            node.pageAnchorXZ[1]
          );
          const [nx, ny] = projectPoint(...node.heroPos);
          const isSelected = activeNode?.id === node.id;
          const isNeighbor = activeNode?.neighbors.includes(node.id) ?? false;
          const highlight = isSelected || isNeighbor || node.isPrimary;
          const c1x = ax + (nx - ax) * 0.18;
          const c1y = ay - 68;
          const c2x = nx - (nx - ax) * 0.22;
          const c2y = ny + 54;

          return (
            <g key={`peel-${node.id}`}>
              <circle
                cx={ax}
                cy={ay}
                r={isSelected ? "4.5" : "3"}
                fill={isSelected || node.isPrimary ? "#D9432B" : "#5E5A52"}
              />
              <path
                d={`M ${ax} ${ay} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${nx} ${ny}`}
                fill="none"
                stroke={
                  isSelected
                    ? "#D9432B"
                    : highlight
                      ? "#D9432B"
                      : "#6E6A63"
                }
                strokeWidth={isSelected ? "2.4" : highlight ? "1.65" : "1.15"}
                strokeOpacity={isSelected ? "1" : isNeighbor ? "0.78" : "0.46"}
              />
            </g>
          );
        })}

        {/* Sculptural frosted-vellum 3D nodes */}
        {graph.nodes.map((node) => {
          const [nx, ny] = projectPoint(...node.heroPos);
          const isSelected = activeNode?.id === node.id;
          const r = 14 + node.score * 10;
          return (
            <g
              key={`svg-node-${node.id}`}
              onClick={() => onSelectNode(node.id)}
              className="cursor-pointer"
            >
              {node.shape === "capsule" ? (
                <rect
                  x={nx - r * 1.25}
                  y={ny - r * 0.72}
                  width={r * 2.5}
                  height={r * 1.44}
                  rx={r * 0.72}
                  fill={
                    isSelected
                      ? "url(#p3d-vellum-active)"
                      : "url(#p3d-vellum-grad)"
                  }
                  stroke={isSelected ? "#D9432B" : "#CFC7B8"}
                  strokeWidth={isSelected ? "2" : "1.2"}
                />
              ) : (
                <circle
                  cx={nx}
                  cy={ny}
                  r={r}
                  fill={
                    isSelected
                      ? "url(#p3d-vellum-active)"
                      : "url(#p3d-vellum-grad)"
                  }
                  stroke={isSelected ? "#D9432B" : "#CFC7B8"}
                  strokeWidth={isSelected ? "2" : "1.2"}
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Accessible interactive concept pills bar for keyboard & click selection */}
      <div className="shrink-0 px-4 pb-2">
        <p className="p3d-mono mb-1.5 text-[11px] text-[#5E5A52]">
          {reason === "reduced-motion"
            ? "Static architectural plate (reduced motion enabled) · Select a concept:"
            : "Static architectural plate · Select a concept:"}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {graph.nodes.map((node) => {
            const selected = activeNode?.id === node.id;
            return (
              <button
                key={`fallback-btn-${node.id}`}
                type="button"
                dir="auto"
                aria-pressed={selected}
                onClick={() => onSelectNode(node.id)}
                className={`min-h-[34px] rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors ${
                  selected
                    ? "border-[#B8321D] bg-[#FAF8F3] text-[#141413]"
                    : "border-[#D6CFC2] bg-[#FAF8F3]/80 text-[#4A4741] hover:border-[#857E72] hover:text-[#141413]"
                }`}
              >
                {node.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
