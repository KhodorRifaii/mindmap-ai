"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import PaperFallbackSVG from "./PaperFallbackSVG";
import PaperScene, {
  type StageControlState,
  type StageScrollState,
} from "./PaperScene";
import {
  safeSessionGet,
  safeSessionSet,
  type PaperGraph,
} from "./graphAdapter";

const PAUSE_STORAGE_KEY = "p3d-motion-paused";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    const ctx =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    return !!ctx;
  } catch {
    return false;
  }
}

interface PaperStageProps {
  graph: PaperGraph;
  activeNodeId: number;
  onSelectNode: (id: number) => void;
  scrollStateRef: MutableRefObject<StageScrollState>;
  /** Active scroll chapter index (0 = Hero, 1 = Capture, 2 = Connect, 3 = Learn, 4 = Master) */
  activeChapter: number;
  /** Single source of truth for Chapter 04 Master active-recall reveal (synced with left panel) */
  quizRevealed: boolean;
  onToggleQuizReveal: () => void;
  /** Exposed R3F invalidate() ref so ScrollTrigger can trigger on-demand renders while paused */
  invalidateRef: MutableRefObject<(() => void) | null>;
}

export default function PaperStage({
  graph,
  activeNodeId,
  onSelectNode,
  scrollStateRef,
  activeChapter,
  quizRevealed,
  onToggleQuizReveal,
  invalidateRef,
}: PaperStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Map<number, HTMLButtonElement>>(new Map());
  const sourceBadgeElRef = useRef<HTMLDivElement | null>(null);
  const canvasCleanupRef = useRef<(() => void) | null>(null);

  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const [webglAvailable, setWebglAvailable] = useState<boolean>(() =>
    detectWebGLSupport()
  );
  const [paused, setPaused] = useState<boolean>(
    () => safeSessionGet(PAUSE_STORAGE_KEY) === "1"
  );
  const [stageInView, setStageInView] = useState<boolean>(true);
  const [zoomDisplay, setZoomDisplay] = useState(100);
  const [hasCustomOrbit, setHasCustomOrbit] = useState(false);
  const [tutorPreviewOpen, setTutorPreviewOpen] = useState(false);
  // Hero keeps the stage open: the evidence strip only appears after an explicit node/Source click
  const [heroEvidenceOpen, setHeroEvidenceOpen] = useState(false);

  const controlStateRef = useRef<StageControlState>({
    zoom: 1,
    orbitYaw: 0,
    orbitPitch: 0,
    pointerX: 0,
    pointerY: 0,
    paused: safeSessionGet(PAUSE_STORAGE_KEY) === "1",
    active: true,
  });

  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    baseYaw: number;
    basePitch: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    baseYaw: 0,
    basePitch: 0,
  });

  useEffect(() => {
    controlStateRef.current.paused = paused;
    invalidateRef.current?.();
  }, [paused, invalidateRef]);

  useEffect(() => {
    return () => {
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  // Rami #2: Track visibility in React state so `<Canvas frameloop>` switches to `"demand"` off-screen
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let inView = true;
    let visible = document.visibilityState === "visible";

    const syncActive = () => {
      const next = inView && visible;
      controlStateRef.current.active = next;
      setStageInView(next);
      if (next) invalidateRef.current?.();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncActive();
      },
      { threshold: 0.02 }
    );
    io.observe(el);

    const onVis = () => {
      visible = document.visibilityState === "visible";
      syncActive();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [invalidateRef]);

  const togglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      controlStateRef.current.paused = next;
      safeSessionSet(PAUSE_STORAGE_KEY, next ? "1" : "0");
      invalidateRef.current?.();
      return next;
    });
  }, [invalidateRef]);

  const adjustZoom = useCallback(
    (delta: number) => {
      const next = Math.min(
        1.42,
        Math.max(0.74, Math.round((controlStateRef.current.zoom + delta) * 100) / 100)
      );
      controlStateRef.current.zoom = next;
      setZoomDisplay(Math.round(next * 100));
      invalidateRef.current?.();
    },
    [invalidateRef]
  );

  const resetView = useCallback(() => {
    controlStateRef.current.zoom = 1;
    controlStateRef.current.orbitYaw = 0;
    controlStateRef.current.orbitPitch = 0;
    setZoomDisplay(100);
    setHasCustomOrbit(false);
    invalidateRef.current?.();
  }, [invalidateRef]);

  const onStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    dragStateRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      baseYaw: controlStateRef.current.orbitYaw,
      basePitch: controlStateRef.current.orbitPitch,
    };
  };

  const onStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    controlStateRef.current.pointerX = nx;
    controlStateRef.current.pointerY = -ny;

    if (dragStateRef.current.dragging) {
      const dx = e.clientX - dragStateRef.current.startX;
      const dy = e.clientY - dragStateRef.current.startY;
      controlStateRef.current.orbitYaw = Math.max(
        -0.95,
        Math.min(0.95, dragStateRef.current.baseYaw + dx * 0.0055)
      );
      controlStateRef.current.orbitPitch = Math.max(
        -0.28,
        Math.min(0.34, dragStateRef.current.basePitch + dy * 0.0035)
      );
      invalidateRef.current?.();
    }
  };

  const stopDragging = () => {
    if (dragStateRef.current.dragging) {
      dragStateRef.current.dragging = false;
      // Rami #9: check both horizontal yaw AND vertical pitch so vertical drags show Reset
      setHasCustomOrbit(
        Math.abs(controlStateRef.current.orbitYaw) > 0.02 ||
          Math.abs(controlStateRef.current.orbitPitch) > 0.02
      );
    }
  };

  // Separate persisted active node (anchors Source card) from hover preview
  const persistedActiveNode =
    graph.nodes.find((n) => n.id === activeNodeId) ?? graph.nodes[0];
  const previewNode =
    (hoveredNodeId !== null
      ? graph.nodes.find((n) => n.id === hoveredNodeId)
      : null) ?? persistedActiveNode;

  const activeNodeIndex = Math.max(
    0,
    graph.nodes.findIndex((n) => n.id === (persistedActiveNode?.id ?? -1))
  );

  const stepNode = useCallback(
    (dir: 1 | -1) => {
      if (graph.nodes.length <= 1) return;
      const nextIdx =
        (activeNodeIndex + dir + graph.nodes.length) % graph.nodes.length;
      setHoveredNodeId(null);
      onSelectNode(graph.nodes[nextIdx].id);
    },
    [graph.nodes, activeNodeIndex, onSelectNode]
  );

  const showFallback = reducedMotion || !webglAvailable;
  const frameloopMode = stageInView && !paused ? "always" : "demand";

  return (
    <div
      ref={stageRef}
      onPointerDown={onStagePointerDown}
      onPointerMove={onStagePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onPointerLeave={stopDragging}
      style={{ touchAction: "pan-y" }}
      className="p3d-grab relative flex h-full w-full flex-col justify-between overflow-hidden select-none"
    >
      {/* Top-Right Stage Controls matching preview-1-paper-thought.jpg */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-end gap-1.5 sm:inset-x-5 sm:top-4 sm:gap-2">
        {!showFallback ? (
          <>
            <div
              role="group"
              aria-label="3D camera zoom"
              className="pointer-events-auto inline-flex items-center rounded-full border border-[#D6CFC2] bg-[#FAF8F3]/90 backdrop-blur-md"
            >
              <button
                type="button"
                aria-label="Zoom in 3D view"
                onClick={() => adjustZoom(0.12)}
                className="inline-flex h-[36px] w-[38px] items-center justify-center rounded-s-full text-[15px] font-medium text-[#141413] hover:bg-[#F2EEE6] sm:h-[34px] sm:w-[36px]"
              >
                +
              </button>
              <span aria-hidden="true" className="h-3.5 w-px bg-[#D6CFC2]" />
              <button
                type="button"
                aria-label="Zoom out 3D view"
                onClick={() => adjustZoom(-0.12)}
                className="inline-flex h-[36px] w-[38px] items-center justify-center rounded-e-full text-[15px] font-medium text-[#141413] hover:bg-[#F2EEE6] sm:h-[34px] sm:w-[36px]"
              >
                −
              </button>
            </div>

            {zoomDisplay !== 100 || hasCustomOrbit ? (
              <button
                type="button"
                onClick={resetView}
                className="pointer-events-auto inline-flex h-[36px] items-center rounded-full border border-[#D6CFC2] bg-[#FAF8F3]/90 px-3 text-[12px] font-medium text-[#141413] hover:border-[#857E72] sm:h-[34px]"
              >
                Reset
              </button>
            ) : null}

            <button
              type="button"
              aria-pressed={paused}
              aria-label={paused ? "Resume 3D motion" : "Pause 3D motion"}
              onClick={togglePause}
              className="pointer-events-auto inline-flex h-[36px] items-center gap-1.5 rounded-full border border-[#D6CFC2] bg-[#FAF8F3]/90 px-3 text-[12px] font-medium text-[#141413] hover:border-[#857E72] sm:h-[34px]"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  paused ? "bg-[#857E72]" : "bg-[#D9432B]"
                }`}
              />
              {paused ? "Paused" : "Pause"}
            </button>
          </>
        ) : null}

        <span className="pointer-events-auto inline-flex h-[36px] items-center rounded-full border border-[#D6CFC2] bg-[#FAF8F3]/90 px-3 text-[12px] font-medium text-[#4A4741] backdrop-blur-md sm:h-[34px]">
          {showFallback ? "Static / Editorial" : "3D / Interactive"}
        </span>
      </div>

      {/* Main 3D WebGL Canvas OR Static Editorial SVG Fallback */}
      <div className="relative min-h-0 w-full flex-1">
        {showFallback ? (
          <PaperFallbackSVG
            graph={graph}
            activeNodeId={persistedActiveNode?.id ?? 0}
            onSelectNode={onSelectNode}
            reason={reducedMotion ? "reduced-motion" : "no-webgl"}
          />
        ) : (
          <>
            <Canvas
              frameloop={frameloopMode}
              dpr={[1, 1.75]}
              camera={{ position: [0.3, 3.45, 7.6], fov: 37, near: 0.1, far: 45 }}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: "high-performance",
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.1,
              }}
              onCreated={({ gl }) => {
                gl.setClearColor(0x000000, 0);
                const canvasEl = gl.domElement;
                const onLost = (event: Event) => {
                  event.preventDefault();
                  setWebglAvailable(false);
                };
                canvasCleanupRef.current?.();
                canvasEl.addEventListener("webglcontextlost", onLost, false);
                canvasCleanupRef.current = () => {
                  canvasEl.removeEventListener("webglcontextlost", onLost, false);
                };
              }}
            >
              <PaperScene
                graph={graph}
                activeNodeId={persistedActiveNode?.id ?? 0}
                hoveredNodeId={hoveredNodeId}
                activeChapter={activeChapter}
                onSelectNode={(id) => {
                  setHoveredNodeId(null);
                  setHeroEvidenceOpen(true);
                  onSelectNode(id);
                }}
                onHoverNode={setHoveredNodeId}
                scrollStateRef={scrollStateRef}
                controlStateRef={controlStateRef}
                labelElsRef={labelElsRef}
                sourceBadgeElRef={sourceBadgeElRef}
                invalidateRef={invalidateRef}
              />
            </Canvas>

            {/* Anchored floating Source badge strictly tied to persisted activeNode (desktop >= 640px) */}
            {persistedActiveNode ? (
              <div
                ref={sourceBadgeElRef}
                style={{
                  left: 0,
                  top: 0,
                  opacity: 0,
                  visibility: "hidden",
                  pointerEvents: "none",
                  willChange: "transform, opacity",
                }}
                className="absolute z-20 hidden sm:block"
              >
                <button
                  type="button"
                  aria-expanded={activeChapter !== 0 || heroEvidenceOpen}
                  aria-label={`Source: ${persistedActiveNode.citation.pageLabel}. Show cited evidence`}
                  onClick={() => setHeroEvidenceOpen((v) => !v)}
                  className="block rounded-xl border border-[#DDD6C9] bg-[#FCFBF8]/94 px-3.5 py-2.5 text-start shadow-[0_10px_28px_-14px_rgba(20,20,19,0.2)] backdrop-blur-md hover:border-[#B8321D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8321D]"
                >
                  <span className="block text-[12px] font-semibold leading-tight text-[#141413]">
                    Source:
                  </span>
                  <span
                    dir="auto"
                    className="p3d-mono mt-0.5 block whitespace-nowrap text-[12px] leading-tight text-[#4A4741]"
                  >
                    {persistedActiveNode.citation.pageLabel}
                  </span>
                </button>
              </div>
            ) : null}

            {/* Minimal clean white concept tag chips projected from 3D nodes (stable under hover!) */}
            <div
              role="group"
              aria-label="Extracted 3D knowledge graph concepts"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
            >
              {graph.nodes.map((node) => {
                const isSelected = persistedActiveNode?.id === node.id;
                const isHovered = hoveredNodeId === node.id;
                return (
                  <button
                    key={`proj-pill-${node.id}`}
                    ref={(el) => {
                      if (el) labelElsRef.current.set(node.id, el);
                      else labelElsRef.current.delete(node.id);
                    }}
                    type="button"
                    dir="auto"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setHoveredNodeId(null);
                      setHeroEvidenceOpen(true);
                      onSelectNode(node.id);
                    }}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() =>
                      setHoveredNodeId((prev) => (prev === node.id ? null : prev))
                    }
                    style={{
                      left: 0,
                      top: 0,
                      opacity: 0,
                      visibility: "hidden",
                      willChange: "transform, opacity",
                    }}
                    className={`pointer-events-auto absolute inline-flex min-h-[28px] max-w-[140px] items-center rounded-[6px] border px-2.5 py-0.5 text-[11.5px] font-medium tracking-[-0.005em] shadow-[0_3px_10px_-4px_rgba(20,20,19,0.14)] backdrop-blur-md transition-colors sm:max-w-[154px] sm:text-[12px] ${
                      isSelected || isHovered
                        ? "border-[#B8321D] bg-[#FCFBF8] text-[#141413]"
                        : "border-[#DDD6C9] bg-[#FCFBF8]/92 text-[#23211E] hover:border-[#B8321D] hover:text-[#141413]"
                    }`}
                  >
                    <span className="truncate">{node.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Slim Bottom Interactive Citation Bar (complementary in Chapters 03/04 — ZERO duplicate cards!) */}
      {previewNode && (activeChapter !== 0 || heroEvidenceOpen) ? (
        <div
          aria-live="polite"
          className="pointer-events-auto relative z-20 mx-3 mb-2.5 rounded-xl border border-[#DDD6C9] bg-[#FCFBF8]/92 px-3 py-2.5 shadow-[0_10px_26px_-16px_rgba(20,20,19,0.2)] backdrop-blur-md sm:mx-5 sm:mb-3.5 sm:max-w-[470px] sm:self-end sm:px-3.5 sm:py-2.5"
        >
          {activeChapter === 4 ? (
            /* Chapter 04 · Master: Sleek synced status strip (left panel owns full interactive quiz cards) */
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={
                    quizRevealed
                      ? "font-bold text-[#B8321D]"
                      : "text-[#5E5A52]"
                  }
                >
                  {quizRevealed ? "✓" : "○"}
                </span>
                <span
                  dir="auto"
                  className="max-w-[150px] truncate text-[12.5px] font-semibold text-[#141413]"
                >
                  {persistedActiveNode.label}
                </span>
                <span aria-hidden="true" className="text-[#857E72]">
                  ·
                </span>
                <span
                  dir="auto"
                  className="p3d-mono truncate text-[11.5px] text-[#4A4741]"
                >
                  {persistedActiveNode.citation.pageLabel}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {graph.nodes.length > 1 ? (
                  <div
                    role="group"
                    aria-label="Cycle concepts"
                    className="inline-flex items-center rounded-full border border-[#D6CFC2] bg-[#F2EEE6]/80"
                  >
                    <button
                      type="button"
                      aria-label="Previous concept"
                      onClick={() => stepNode(-1)}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-s-full text-[14px] text-[#141413] hover:bg-[#FAF8F3] sm:h-[30px] sm:w-[30px]"
                    >
                      ‹
                    </button>
                    <span
                      aria-hidden="true"
                      className="p3d-mono px-1.5 text-[11.5px] text-[#4A4741]"
                    >
                      {activeNodeIndex + 1}/{graph.nodes.length}
                    </span>
                    <button
                      type="button"
                      aria-label="Next concept"
                      onClick={() => stepNode(1)}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-e-full text-[14px] text-[#141413] hover:bg-[#FAF8F3] sm:h-[30px] sm:w-[30px]"
                    >
                      ›
                    </button>
                  </div>
                ) : null}
                <button
                  type="button"
                  aria-pressed={quizRevealed}
                  onClick={onToggleQuizReveal}
                  className={`min-h-[34px] rounded-full border px-3 py-0.5 text-[12px] font-medium sm:min-h-[30px] ${
                    quizRevealed
                      ? "border-[#B8321D] bg-[#FAF8F3] text-[#B8321D]"
                      : "border-[#D6CFC2] bg-[#F2EEE6] text-[#141413] hover:border-[#857E72]"
                  }`}
                >
                  {quizRevealed ? "Verified ✓" : "Flip card"}
                </button>
              </div>
            </div>
          ) : activeChapter === 3 ? (
            /* Chapter 03 · Learn: Sleek pinpoint strip synced with left Grounded Q&A (zero duplicate Q&A) */
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="p3d-mono text-[11.5px] font-medium text-[#B8321D]">
                  Cited on page
                </span>
                <span aria-hidden="true" className="text-[#857E72]">
                  ·
                </span>
                <span
                  dir="auto"
                  className="max-w-[140px] truncate text-[12.5px] font-semibold text-[#141413]"
                >
                  {previewNode.label}
                </span>
                <span
                  dir="auto"
                  className="p3d-mono hidden truncate text-[11.5px] text-[#4A4741] sm:inline"
                >
                  ({previewNode.citation.pageLabel})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {graph.nodes.length > 1 ? (
                  <div
                    role="group"
                    aria-label="Cycle concepts"
                    className="inline-flex items-center rounded-full border border-[#D6CFC2] bg-[#F2EEE6]/80"
                  >
                    <button
                      type="button"
                      aria-label="Previous concept"
                      onClick={() => stepNode(-1)}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-s-full text-[14px] text-[#141413] hover:bg-[#FAF8F3] sm:h-[30px] sm:w-[30px]"
                    >
                      ‹
                    </button>
                    <span
                      aria-hidden="true"
                      className="p3d-mono px-1.5 text-[11.5px] text-[#4A4741]"
                    >
                      {activeNodeIndex + 1}/{graph.nodes.length}
                    </span>
                    <button
                      type="button"
                      aria-label="Next concept"
                      onClick={() => stepNode(1)}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-e-full text-[14px] text-[#141413] hover:bg-[#FAF8F3] sm:h-[30px] sm:w-[30px]"
                    >
                      ›
                    </button>
                  </div>
                ) : null}
                <Link
                  href="/register"
                  className="inline-flex min-h-[34px] items-center text-[12px] font-medium text-[#B8321D] underline underline-offset-4 hover:text-[#141413] sm:min-h-[30px]"
                >
                  Open full map
                </Link>
              </div>
            </div>
          ) : tutorPreviewOpen ? (
            /* Hero interactive "Ask Tutor" toggle view */
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="p3d-mono text-[11.5px] font-medium text-[#B8321D]">
                  Cited Tutor · {previewNode.tutor.citedLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setTutorPreviewOpen(false)}
                  className="min-h-[32px] rounded-full border border-[#D6CFC2] bg-[#F2EEE6] px-2.5 py-0.5 text-[12px] font-medium text-[#141413] hover:border-[#857E72]"
                >
                  Back to source
                </button>
              </div>
              <p
                dir="auto"
                className="text-[13px] font-semibold leading-[1.4] text-[#141413]"
              >
                {previewNode.tutor.question}
              </p>
              <p
                dir="auto"
                className="line-clamp-3 rounded-lg border border-[#E3DDD2] bg-[#F2EEE6]/70 px-2.5 py-1.5 text-[12.5px] leading-[1.48] text-[#4A4741]"
              >
                {previewNode.citation.segments.map((seg, idx) =>
                  seg.highlight ? (
                    <mark
                      key={idx}
                      className="rounded bg-[#D9432B]/18 px-1 font-medium text-[#141413]"
                    >
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  )
                )}
              </p>
            </div>
          ) : (
            /* Default Hero / Capture / Connect Citation Bar */
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    dir="auto"
                    className="max-w-[135px] truncate text-[12.5px] font-semibold text-[#141413] sm:max-w-[170px]"
                  >
                    {previewNode.label}
                  </span>
                  <span aria-hidden="true" className="text-[#857E72]">
                    ·
                  </span>
                  <span
                    dir="auto"
                    className="p3d-mono truncate text-[11.5px] text-[#4A4741]"
                  >
                    {previewNode.citation.pageLabel}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {graph.nodes.length > 1 ? (
                    <div
                      role="group"
                      aria-label="Cycle concepts"
                      className="inline-flex items-center rounded-full border border-[#D6CFC2] bg-[#F2EEE6]/80"
                    >
                      <button
                        type="button"
                        aria-label="Previous concept"
                        onClick={() => stepNode(-1)}
                        className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-s-full text-[14px] text-[#141413] hover:bg-[#FAF8F3] sm:h-[30px] sm:w-[30px]"
                      >
                        ‹
                      </button>
                      <span
                        aria-hidden="true"
                        className="p3d-mono px-1.5 text-[11.5px] text-[#4A4741]"
                      >
                        {activeNodeIndex + 1}/{graph.nodes.length}
                      </span>
                      <button
                        type="button"
                        aria-label="Next concept"
                        onClick={() => stepNode(1)}
                        className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-e-full text-[14px] text-[#141413] hover:bg-[#FAF8F3] sm:h-[30px] sm:w-[30px]"
                      >
                        ›
                      </button>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setTutorPreviewOpen(true)}
                    className="min-h-[34px] rounded-full border border-[#D6CFC2] bg-[#F2EEE6] px-2.5 py-0.5 text-[12px] font-medium text-[#141413] hover:border-[#B8321D] hover:text-[#B8321D] sm:min-h-[30px]"
                  >
                    Ask Tutor
                  </button>
                  <Link
                    href="/register"
                    className="inline-flex min-h-[34px] items-center text-[12px] font-medium text-[#B8321D] underline underline-offset-4 hover:text-[#141413] sm:min-h-[30px]"
                  >
                    Open full map
                  </Link>
                  {activeChapter === 0 ? (
                    <button
                      type="button"
                      aria-label="Hide cited evidence"
                      onClick={() => setHeroEvidenceOpen(false)}
                      className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full text-[15px] text-[#4A4741] hover:bg-[#F2EEE6] hover:text-[#141413] sm:h-[30px] sm:w-[30px]"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              </div>
              <p
                dir="auto"
                className="line-clamp-2 text-[12.5px] leading-[1.48] text-[#4A4741]"
              >
                “
                {previewNode.citation.segments.map((seg, idx) =>
                  seg.highlight ? (
                    <mark
                      key={idx}
                      className="rounded bg-[#D9432B]/18 px-1 font-medium text-[#141413]"
                    >
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  )
                )}
                ”
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
