"use client";

import { useState, useEffect, useRef } from "react";
import { Link as LinkIcon, Sparkles, Circle } from "lucide-react";
import type { MapNode, MapEdge } from "@/types/map";

interface Props {
  nodes: MapNode[];
  edges: MapEdge[];
  onNodeSelect?: (node: MapNode | null) => void;
}

const NODE_COLORS = ["#a78bfa", "#22d3ee", "#34d399", "#fbbf24", "#f87171", "#38bdf8", "#f472b6", "#c084fc"];

export default function RadialOrbitalMap({ nodes, edges, onNodeSelect }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [pulse, setPulse] = useState<Record<string, boolean>>({});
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
      setPulse({});
      setAutoRotate(true);
      onNodeSelect?.(null);
    }
  };

  const toggleNode = (node: MapNode) => {
    if (expandedId === node.id) {
      setExpandedId(null);
      setAutoRotate(true);
      setPulse({});
      onNodeSelect?.(null);
    } else {
      setExpandedId(node.id);
      setAutoRotate(false);
      const p: Record<string, boolean> = {};
      relatedOf(node.id).forEach((rid) => (p[rid] = true));
      setPulse(p);
      onNodeSelect?.(node);
      const idx = nodes.findIndex((n) => n.id === node.id);
      const target = (idx / nodes.length) * 360;
      setRotationAngle(270 - target);
    }
  };

  useEffect(() => {
    if (!autoRotate) return;
    const timer = setInterval(() => {
      setRotationAngle((prev) => Number(((prev + 0.3) % 360).toFixed(3)));
    }, 50);
    return () => clearInterval(timer);
  }, [autoRotate]);

  const nodePosition = (index: number, total: number) => {
    const angle = ((index / total) * 360 + rotationAngle) % 360;
    const radius = 220;
    const rad = (angle * Math.PI) / 180;
    const x = radius * Math.cos(rad);
    const y = radius * Math.sin(rad);
    const zIndex = Math.round(100 + 50 * Math.cos(rad));
    const opacity = Math.max(0.45, Math.min(1, 0.45 + 0.55 * ((1 + Math.sin(rad)) / 2)));
    return { x, y, zIndex, opacity };
  };

  const isRelatedToExpanded = (nodeId: string) =>
    expandedId ? relatedOf(expandedId).includes(nodeId) : false;

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      className="w-full h-full flex flex-col items-center justify-center overflow-hidden"
      style={{ background: "radial-gradient(ellipse at center, #0a0714 0%, #040308 100%)" }}
    >
      <div className="relative w-full max-w-4xl h-full flex items-center justify-center">
        <div
          ref={orbitRef}
          className="absolute w-full h-full flex items-center justify-center"
          style={{ perspective: "1000px" }}
        >
          
          <div
            className="absolute w-20 h-20 rounded-full flex items-center justify-center z-10"
            style={{
              background: "linear-gradient(135deg,#a78bfa,#22d3ee)",
              boxShadow: "0 0 60px -10px rgba(167,139,250,.9), inset 0 0 20px rgba(255,255,255,.3)",
            }}
          >
            <div
              className="absolute w-24 h-24 rounded-full animate-ping opacity-60"
              style={{ border: "1px solid rgba(167,139,250,.5)" }}
            />
            <div
              className="absolute w-32 h-32 rounded-full animate-ping opacity-40"
              style={{ border: "1px solid rgba(34,211,238,.4)", animationDelay: "0.6s" }}
            />
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: "rgba(255,255,255,.85)", backdropFilter: "blur(4px)" }}
            >
              <Sparkles className="w-5 h-5" style={{ color: "#7c3aed" }} />
            </div>
          </div>

          
          <div className="absolute w-[440px] h-[440px] rounded-full" style={{ border: "1px solid rgba(139,92,246,.14)" }} />
          <div className="absolute w-[300px] h-[300px] rounded-full" style={{ border: "1px solid rgba(139,92,246,.08)" }} />

          {nodes.map((node, index) => {
            const pos = nodePosition(index, nodes.length);
            const isExpanded = expandedId === node.id;
            const isRelated = isRelatedToExpanded(node.id);
            const isPulsing = pulse[node.id];
            const color = node.color || NODE_COLORS[index % NODE_COLORS.length];

            return (
              <div
                key={node.id}
                className="absolute transition-all duration-700 cursor-pointer"
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px)`,
                  zIndex: isExpanded ? 200 : pos.zIndex,
                  opacity: isExpanded ? 1 : pos.opacity,
                }}
                onClick={(e) => { e.stopPropagation(); toggleNode(node); }}
              >
                
                <div
                  className={`absolute rounded-full ${isPulsing ? "animate-pulse" : ""}`}
                  style={{
                    background: `radial-gradient(circle, ${color}44 0%, transparent 70%)`,
                    width: 56, height: 56, left: -8, top: -8,
                  }}
                />

                
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300"
                  style={{
                    background: isExpanded ? color : isRelated ? `${color}cc` : "rgba(6,4,14,.85)",
                    borderColor: isExpanded ? "#fff" : isRelated ? color : `${color}88`,
                    boxShadow: isExpanded
                      ? `0 0 24px -4px ${color}, inset 0 0 12px rgba(255,255,255,.3)`
                      : isRelated
                      ? `0 0 16px -6px ${color}`
                      : "none",
                    transform: isExpanded ? "scale(1.4)" : "scale(1)",
                    color: isExpanded ? "#0a0118" : "#f0ebff",
                  }}
                >
                  <Circle className="w-3 h-3" style={{ fill: isExpanded ? "#0a0118" : color, color: isExpanded ? "#0a0118" : color }} />
                </div>

                
                <div
                  className="absolute top-12 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold tracking-wide transition-all duration-300"
                  style={{
                    color: isExpanded ? "#f0ebff" : "rgba(224,214,255,.65)",
                    transform: `translateX(-50%) scale(${isExpanded ? 1.15 : 1})`,
                    textShadow: "0 2px 8px rgba(0,0,0,.8)",
                  }}
                >
                  {node.label}
                </div>

                
                {isExpanded && (
                  <div
                    className="absolute top-20 left-1/2 -translate-x-1/2 w-64 rounded-2xl overflow-visible"
                    style={{
                      background: "rgba(10,5,24,.96)",
                      border: "1px solid rgba(139,92,246,.3)",
                      backdropFilter: "blur(20px)",
                      boxShadow: "0 24px 60px -20px rgba(124,58,237,.6)",
                    }}
                  >
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-px h-3" style={{ background: "rgba(139,92,246,.5)" }} />
                    <div
                      className="absolute left-0 top-0 h-[2px] w-full rounded-t-2xl"
                      style={{ background: "linear-gradient(90deg,#a78bfa,#22d3ee)" }}
                    />

                    <div className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        {node.aiGenerated && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                            style={{ background: "rgba(139,92,246,.14)", color: "rgba(196,181,253,.85)", border: "1px solid rgba(139,92,246,.2)" }}
                          >
                            <Sparkles className="w-2.5 h-2.5" /> AI
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold" style={{ color: "#f0ebff" }}>{node.label}</h3>

                      <p className="text-xs mt-2 leading-relaxed" style={{ color: "rgba(224,214,255,.7)" }}>
                        {node.summary || "No summary yet."}
                      </p>

                      {relatedOf(node.id).length > 0 && (
                        <div className="mt-4 pt-3" style={{ borderTop: "1px solid rgba(139,92,246,.14)" }}>
                          <div className="flex items-center mb-2">
                            <LinkIcon className="w-2.5 h-2.5 mr-1" style={{ color: "rgba(196,181,253,.7)" }} />
                            <h4 className="text-[10px] uppercase tracking-wider font-medium" style={{ color: "rgba(196,181,253,.7)" }}>
                              Connected ({relatedOf(node.id).length})
                            </h4>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {relatedOf(node.id).map((rid) => {
                              const rel = nodes.find((n) => n.id === rid);
                              if (!rel) return null;
                              return (
                                <button
                                  key={rid}
                                  onClick={(e) => { e.stopPropagation(); toggleNode(rel); }}
                                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] transition-colors"
                                  style={{ background: "rgba(255,255,255,.04)", color: "rgba(224,214,255,.8)", border: "1px solid rgba(139,92,246,.16)" }}
                                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.16)")}
                                  onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,.04)")}
                                >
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
    </div>
  );
}