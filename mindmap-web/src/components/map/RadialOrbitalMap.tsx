"use client";

import { useState, useEffect, useRef } from "react";
import { Link as LinkIcon, Sparkles } from "lucide-react";
import type { MapNode, MapEdge } from "@/types/map";

interface Props {
  nodes: MapNode[];
  edges: MapEdge[];
  onNodeSelect?: (node: MapNode | null) => void;
}

const NODE_COLORS = ["#7c9cff", "#5ce1e6", "#4ade80", "#fcd34d", "#fb7185", "#60a5fa", "#f0abfc", "#a78bfa"];
const RADIUS = 224;

export default function RadialOrbitalMap({ nodes, edges, onNodeSelect }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);

  const relatedOf = (nodeId: string): string[] => {
    const ids = new Set<string>();
    edges.forEach((e) => {
      if (e.sourceNodeId === nodeId) ids.add(e.targetNodeId);
      if (e.targetNodeId === nodeId) ids.add(e.sourceNodeId);
    });
    return [...ids];
  };

  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === containerRef.current || e.target === orbitRef.current) {
      setExpandedId(null);
      setAutoRotate(true);
      onNodeSelect?.(null);
    }
  };

  const toggleNode = (node: MapNode) => {
    if (expandedId === node.id) {
      setExpandedId(null);
      setAutoRotate(true);
      onNodeSelect?.(null);
    } else {
      setExpandedId(node.id);
      setAutoRotate(false);
      onNodeSelect?.(node);
      const idx = nodes.findIndex((n) => n.id === node.id);
      const target = (idx / nodes.length) * 360;
      setRotationAngle(270 - target);
    }
  };

  useEffect(() => {
    if (!autoRotate) return;
    const timer = setInterval(() => {
      setRotationAngle((prev) => Number(((prev + 0.24) % 360).toFixed(3)));
    }, 50);
    return () => clearInterval(timer);
  }, [autoRotate]);

  const nodePosition = (index: number, total: number) => {
    const angle = ((index / total) * 360 + rotationAngle) % 360;
    const rad = (angle * Math.PI) / 180;
    const x = RADIUS * Math.cos(rad);
    const y = RADIUS * Math.sin(rad);
    const depth = (1 + Math.sin(rad)) / 2;
    const zIndex = Math.round(100 + 50 * Math.cos(rad));
    const opacity = Math.max(0.4, 0.4 + 0.6 * depth);
    const scale = 0.82 + 0.18 * depth;
    return { x, y, zIndex, opacity, scale, rad };
  };

  const isRelatedToExpanded = (nodeId: string) =>
    expandedId ? relatedOf(expandedId).includes(nodeId) : false;

  const centerColor = expandedId
    ? nodes.find((n) => n.id === expandedId)?.color || "#7c9cff"
    : "#7c9cff";

  const activeEdges = (() => {
    const focus = expandedId || hoveredId;
    if (!focus) return [];
    const focusIdx = nodes.findIndex((n) => n.id === focus);
    if (focusIdx < 0) return [];
    const fp = nodePosition(focusIdx, nodes.length);
    return relatedOf(focus)
      .map((rid) => {
        const ri = nodes.findIndex((n) => n.id === rid);
        if (ri < 0) return null;
        const rp = nodePosition(ri, nodes.length);
        return { key: `${focus}-${rid}`, x1: fp.x, y1: fp.y, x2: rp.x, y2: rp.y };
      })
      .filter(Boolean) as { key: string; x1: number; y1: number; x2: number; y2: number }[];
  })();

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      className="w-full h-full flex flex-col items-center justify-center overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 50% 42%, #10131f 0%, #070810 55%, #030308 100%)" }}
    >
      <div className="relative w-full max-w-4xl h-full flex items-center justify-center">
        <div
          ref={orbitRef}
          className="absolute w-full h-full flex items-center justify-center"
          style={{ perspective: "1200px" }}
        >
          <svg
            className="absolute pointer-events-none"
            width={RADIUS * 2 + 120}
            height={RADIUS * 2 + 120}
            style={{ overflow: "visible", zIndex: 90 }}
          >
            <g transform={`translate(${RADIUS + 60}, ${RADIUS + 60})`}>
              {activeEdges.map((edge) => (
                <line
                  key={edge.key}
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke="url(#bond)"
                  strokeWidth={1.4}
                  strokeDasharray="3 5"
                  opacity={0.7}
                />
              ))}
              <defs>
                <linearGradient id="bond" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7c9cff" stopOpacity="0.15" />
                  <stop offset="50%" stopColor="#5ce1e6" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#7c9cff" stopOpacity="0.15" />
                </linearGradient>
              </defs>
            </g>
          </svg>

          <div className="absolute z-10 flex items-center justify-center" style={{ width: 132, height: 132 }}>
            <div
              className="absolute rounded-full"
              style={{
                width: 116,
                height: 116,
                border: `1px solid ${centerColor}22`,
                animation: "molspin 22s linear infinite",
              }}
            >
              <span
                className="absolute rounded-full"
                style={{
                  width: 9,
                  height: 9,
                  top: -4,
                  left: "calc(50% - 4.5px)",
                  background: centerColor,
                  boxShadow: `0 0 10px ${centerColor}`,
                }}
              />
            </div>
            <div
              className="absolute rounded-full"
              style={{
                width: 116,
                height: 116,
                border: `1px solid #5ce1e622`,
                animation: "molspin2 16s linear infinite reverse",
              }}
            >
              <span
                className="absolute rounded-full"
                style={{
                  width: 8,
                  height: 8,
                  top: -3.5,
                  left: "calc(50% - 4px)",
                  background: "#5ce1e6",
                  boxShadow: "0 0 10px #5ce1e6",
                }}
              />
            </div>
            <div
              className="absolute rounded-full"
              style={{
                width: 116,
                height: 116,
                border: `1px solid ${centerColor}22`,
                animation: "molspin3 19s linear infinite",
              }}
            >
              <span
                className="absolute rounded-full"
                style={{
                  width: 7,
                  height: 7,
                  bottom: -3,
                  left: "calc(50% - 3.5px)",
                  background: "#a78bfa",
                  boxShadow: "0 0 10px #a78bfa",
                }}
              />
            </div>

            <div
              className="absolute rounded-full"
              style={{
                width: 90,
                height: 90,
                background: `radial-gradient(circle at 40% 35%, ${centerColor}55, transparent 70%)`,
                filter: "blur(8px)",
              }}
            />
            <div
              className="relative rounded-full flex items-center justify-center"
              style={{
                width: 46,
                height: 46,
                background: `radial-gradient(circle at 38% 32%, #ffffff, ${centerColor} 55%, #1b2140 100%)`,
                boxShadow: `0 0 40px -6px ${centerColor}, inset 0 -6px 12px rgba(0,0,0,.4), inset 0 4px 8px rgba(255,255,255,.5)`,
              }}
            />
          </div>

          <div className="absolute rounded-full" style={{ width: RADIUS * 2, height: RADIUS * 2, border: "1px solid rgba(124,156,255,.08)" }} />
          <div className="absolute rounded-full" style={{ width: 300, height: 300, border: "1px solid rgba(124,156,255,.05)" }} />

          {nodes.map((node, index) => {
            const pos = nodePosition(index, nodes.length);
            const isExpanded = expandedId === node.id;
            const isRelated = isRelatedToExpanded(node.id);
            const dimmed = expandedId && !isExpanded && !isRelated;
            const color = node.color || NODE_COLORS[index % NODE_COLORS.length];

            return (
              <div
                key={node.id}
                className="absolute"
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px)`,
                  zIndex: isExpanded ? 220 : pos.zIndex,
                  opacity: isExpanded ? 1 : dimmed ? 0.28 : pos.opacity,
                  transition: "opacity .5s ease, transform .7s cubic-bezier(.22,1,.36,1)",
                  pointerEvents: "none",
                }}
              >
                <div
                  className="absolute rounded-full"
                  style={{
                    background: `radial-gradient(circle, ${color}40 0%, transparent 68%)`,
                    width: 64,
                    height: 64,
                    left: -12,
                    top: -12,
                    opacity: isExpanded || isRelated ? 1 : 0.5,
                    transition: "opacity .4s",
                    pointerEvents: "none",
                  }}
                />

                <div
                  className="rounded-full flex items-center justify-center cursor-pointer"
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={(e) => { e.stopPropagation(); toggleNode(node); }}
                  style={{
                    width: 40,
                    height: 40,
                    pointerEvents: "auto",
                    background: isExpanded
                      ? `radial-gradient(circle at 38% 32%, #ffffff, ${color} 60%)`
                      : isRelated
                      ? `radial-gradient(circle at 38% 32%, ${color}, ${color}aa)`
                      : `radial-gradient(circle at 38% 32%, ${color}dd, #0a0c16 90%)`,
                    border: `1.5px solid ${isExpanded ? "#ffffff" : `${color}${isRelated ? "" : "66"}`}`,
                    boxShadow: isExpanded
                      ? `0 0 30px -4px ${color}, inset 0 -4px 8px rgba(0,0,0,.3), inset 0 3px 6px rgba(255,255,255,.6)`
                      : isRelated
                      ? `0 0 18px -6px ${color}`
                      : "inset 0 -3px 6px rgba(0,0,0,.5), inset 0 2px 4px rgba(255,255,255,.15)",
                    transform: `scale(${isExpanded ? 1.4 : pos.scale})`,
                    transition: "transform .4s cubic-bezier(.22,1,.36,1), box-shadow .4s, background .4s, border-color .4s",
                  }}
                />

                <div
                  className="absolute top-12 left-1/2 whitespace-nowrap text-[11px] font-semibold tracking-wide cursor-pointer"
                  onClick={(e) => { e.stopPropagation(); toggleNode(node); }}
                  style={{
                    color: isExpanded ? "#f2f4ff" : dimmed ? "rgba(210,215,240,.35)" : "rgba(210,215,240,.7)",
                    transform: `translateX(-50%) scale(${isExpanded ? 1.12 : 1})`,
                    textShadow: "0 2px 10px rgba(0,0,0,.9)",
                    transition: "color .4s, transform .4s",
                    letterSpacing: ".01em",
                    pointerEvents: "auto",
                  }}
                >
                  {node.label}
                </div>

                {isExpanded && (
                  <div
                    className="absolute top-20 left-1/2 w-64 rounded-2xl"
                    style={{
                      transform: "translateX(-50%)",
                      background: "linear-gradient(180deg, rgba(18,22,38,.97), rgba(10,12,24,.97))",
                      border: "1px solid rgba(124,156,255,.22)",
                      backdropFilter: "blur(24px)",
                      boxShadow: "0 30px 70px -24px rgba(0,0,0,.9), 0 0 0 1px rgba(255,255,255,.02) inset",
                      animation: "cardin .35s cubic-bezier(.22,1,.36,1)",
                      pointerEvents: "auto",
                    }}
                  >
                    <div
                      className="absolute -top-3 left-1/2 w-px h-3"
                      style={{ transform: "translateX(-50%)", background: `linear-gradient(${color}, transparent)` }}
                    />
                    <div
                      className="absolute left-0 top-0 h-[2px] w-full rounded-t-2xl"
                      style={{ background: `linear-gradient(90deg, ${color}, #5ce1e6)` }}
                    />

                    <div className="p-4">
                      {node.aiGenerated && (
                        <div className="mb-3">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                            style={{ background: `${color}1f`, color: `${color}`, border: `1px solid ${color}33` }}
                          >
                            <Sparkles className="w-2.5 h-2.5" /> AI generated
                          </span>
                        </div>
                      )}
                      <h3 className="text-sm font-bold tracking-tight" style={{ color: "#f2f4ff" }}>
                        {node.label}
                      </h3>

                      <p className="text-xs mt-2 leading-relaxed" style={{ color: "rgba(210,215,240,.72)" }}>
                        {node.summary || "No summary yet."}
                      </p>

                      {relatedOf(node.id).length > 0 && (
                        <div className="mt-4 pt-3" style={{ borderTop: "1px solid rgba(124,156,255,.12)" }}>
                          <div className="flex items-center mb-2">
                            <LinkIcon className="w-2.5 h-2.5 mr-1.5" style={{ color: "rgba(180,190,240,.7)" }} />
                            <h4 className="text-[10px] uppercase tracking-[.14em] font-semibold" style={{ color: "rgba(180,190,240,.7)" }}>
                              Bonds · {relatedOf(node.id).length}
                            </h4>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {relatedOf(node.id).map((rid) => {
                              const rel = nodes.find((n) => n.id === rid);
                              if (!rel) return null;
                              const rc = rel.color || NODE_COLORS[nodes.indexOf(rel) % NODE_COLORS.length];
                              return (
                                <button
                                  key={rid}
                                  onClick={(e) => { e.stopPropagation(); toggleNode(rel); }}
                                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-medium transition-colors"
                                  style={{ background: "rgba(255,255,255,.03)", color: "rgba(210,215,240,.85)", border: "1px solid rgba(124,156,255,.14)" }}
                                  onMouseEnter={(e) => (e.currentTarget.style.background = `${rc}22`)}
                                  onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,.03)")}
                                >
                                  <span className="inline-block rounded-full" style={{ width: 6, height: 6, background: rc }} />
                                  {rel.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes molspin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes molspin2 { from { transform: rotate(60deg); } to { transform: rotate(420deg); } }
        @keyframes molspin3 { from { transform: rotate(-60deg); } to { transform: rotate(-420deg); } }
        @keyframes cardin { from { opacity: 0; transform: translateX(-50%) translateY(6px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
      `}</style>
    </div>
  );
}