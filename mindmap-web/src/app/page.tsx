"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import SiteNav from "@/components/SiteNav";
import PaperMark from "@/components/paper3d/PaperMark";
import { paperFontVariables } from "@/components/paper3d/fonts";
import {
  PAPER_SAMPLES,
  buildPaperGraph,
  formatFileName,
  type PaperGraph,
} from "@/components/paper3d/graphAdapter";
import type { StageScrollState } from "@/components/paper3d/PaperScene";
import {
  ReadError,
  readFileText,
  type ReadErrorCode,
} from "@/components/zoom/readFile";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const PaperStage = dynamic(() => import("@/components/paper3d/PaperStage"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-label="Preparing 3D paper stage"
      className="flex h-full w-full items-center justify-center text-[13px] text-[#5E5A52]"
    >
      Preparing 3D paper stage…
    </div>
  ),
});

const READ_ERROR_MESSAGES: Record<ReadErrorCode, string> = {
  "too-large":
    "File exceeds the 10\u00A0MB browser preview limit. Choose a smaller PDF or try a sample below.",
  empty:
    "This file has no readable text. Choose another PDF or plain-text file.",
  scan:
    "This PDF appears to be a scanned image without selectable text. Try a text PDF or .txt notes.",
  locked:
    "This PDF is password-protected. Unlock it first or try a built-in sample.",
  corrupt:
    "Could not parse this file. Choose another PDF or plain-text document.",
  word:
    "Word documents open inside the full workspace. Drop a .pdf or .txt file for the live hero preview.",
  type:
    "Supported preview formats: .pdf and .txt. Choose a PDF, plain text file, or sample.",
  timeout:
    "Reading took longer than 15 seconds. Try a shorter PDF or plain-text excerpt.",
};

const CAPABILITY_PILLARS = [
  {
    index: "01 / Philosophy",
    title: "Notes are dead.\nGraphs are alive.",
    body: "Linear documents flatten hierarchy into a single scroll. MindMap AI surfaces the claims, dependencies, and bridges already hiding inside your pages so you can walk through them spatially.",
    badge: "Zero manual folders · Direct PDF & text mapping",
  },
  {
    index: "02 / Engine",
    title: "Semantic\ngravity.",
    body: "Concepts that share evidence pull together into spatial constellations while weaker bridges stay visible at the perimeter, exposing structure and blind spots in one glance.",
    badge: "Sentence-level co-occurrence & vector clustering",
  },
  {
    index: "03 / Tutor",
    title: "Grounded in\nyour pages.",
    body: "Every tutor explanation cites the exact page and sentence in your uploaded material, tethered directly to the active subgraph so you can verify every claim against your source.",
    badge: "Page- & passage-cited answers only",
  },
  {
    index: "04 / Recall",
    title: "Gaps become\nquestions.",
    body: "Nodes and bridges you have not traversed yet become targeted active-recall prompts, turning passive reading into deliberate retrieval practice without writing flashcards by hand.",
    badge: "Topology-driven study prompts",
  },
] as const;

export default function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Rami race-condition guard: sequence token invalidates stale async file reads
  const fileSeqRef = useRef(0);

  const initialGraph = useMemo(
    () => buildPaperGraph(PAPER_SAMPLES[0].source),
    []
  );

  const [graph, setGraph] = useState<PaperGraph>(initialGraph);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(
    PAPER_SAMPLES[0].id
  );
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [activeNodeId, setActiveNodeId] = useState<number>(
    initialGraph.nodes[0]?.id ?? 0
  );
  const [busyReading, setBusyReading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [fileFeedback, setFileFeedback] = useState<{
    tone: "info" | "error";
    prefix?: string;
    label?: string;
    suffix: string;
  } | null>(null);

  const [activeChapter, setActiveChapter] = useState<number>(0);
  const [flippedQuizIds, setFlippedQuizIds] = useState<Record<number, boolean>>(
    {}
  );

  const scrollStateRef = useRef<StageScrollState>({
    chapterFloat: 0,
    scanProgress: 0,
  });
  const stageInvalidateRef = useRef<(() => void) | null>(null);

  const activeNode =
    graph.nodes.find((n) => n.id === activeNodeId) ?? graph.nodes[0];

  const selectSample = useCallback((sampleId: string) => {
    fileSeqRef.current += 1;
    const found = PAPER_SAMPLES.find((s) => s.id === sampleId);
    if (!found) return;
    const nextGraph = buildPaperGraph(found.source);
    setBusyReading(false);
    setGraph(nextGraph);
    setActiveSampleId(sampleId);
    setUploadedFileName(null);
    setActiveNodeId(nextGraph.nodes[0]?.id ?? 0);
    setFlippedQuizIds({});
    setFileFeedback({
      tone: "info",
      prefix: "Loaded sample “",
      label: found.label,
      suffix: `” · ${nextGraph.nodes.length} concepts across ${nextGraph.sentenceCount} sentences.`,
    });
  }, []);

  const handleFileUpload = useCallback(async (file: File) => {
    const mySeq = ++fileSeqRef.current;
    setBusyReading(true);
    setFileFeedback({
      tone: "info",
      prefix: "Reading “",
      label: formatFileName(file.name, 34),
      suffix: "” locally…",
    });

    try {
      const result = await readFileText(file);
      if (mySeq !== fileSeqRef.current) return;

      const cleanTitle = file.name.replace(/\.[^.]+$/, "") || file.name;
      const nextGraph = buildPaperGraph({
        key: `upload-${mySeq}-${file.name}`,
        title: cleanTitle,
        kind: "file",
        pages: result.pages,
        notes: result.notes,
      });
      if (mySeq !== fileSeqRef.current) return;

      if (nextGraph.nodes.length === 0) {
        setBusyReading(false);
        setFileFeedback({
          tone: "error",
          suffix:
            "Not enough distinct phrases found to build a 3D map. Try a longer PDF or lecture notes.",
        });
        return;
      }

      setGraph(nextGraph);
      setActiveSampleId(null);
      setUploadedFileName(file.name);
      setActiveNodeId(nextGraph.nodes[0]?.id ?? 0);
      setFlippedQuizIds({});
      setBusyReading(false);
      setFileFeedback({
        tone: "info",
        suffix: `Mapped ${nextGraph.nodes.length} ${
          nextGraph.nodes.length === 1 ? "concept" : "concepts"
        } from ${nextGraph.sentenceCount} ${
          nextGraph.sentenceCount === 1 ? "sentence" : "sentences"
        } on your device.`,
      });
    } catch (err) {
      if (mySeq !== fileSeqRef.current) return;
      setBusyReading(false);
      const code: ReadErrorCode =
        err instanceof ReadError ? err.code : "corrupt";
      setFileFeedback({
        tone: "error",
        suffix: READ_ERROR_MESSAGES[code],
      });
    }
  }, []);

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      void handleFileUpload(file);
    }
  };

  const onHeroDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    if (!dragOver) setDragOver(true);
  };

  const onHeroDragLeave = (e: DragEvent<HTMLElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragOver(false);
  };

  const onHeroDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      void handleFileUpload(file);
    }
  };

  // Native scroll + GSAP ScrollTrigger choreography (NO Lenis)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Above-the-fold Hero h1 & copy stay solid at opacity: 1 from frame 0 (Rami #3: zero SSR flash-out!)

        // Hero -> Chapter 0 baseline
        ScrollTrigger.create({
          trigger: "#p3d-hero-block",
          start: "top top",
          end: "bottom center",
          onEnter: () => {
            setActiveChapter(0);
            stageInvalidateRef.current?.();
          },
          onEnterBack: () => {
            scrollStateRef.current.chapterFloat = 0;
            setActiveChapter(0);
            stageInvalidateRef.current?.();
          },
        });

        // 4 Scroll Chapters driving the persistent 3D camera & object morphs
        const chapterIds = [
          "chapter-capture",
          "chapter-connect",
          "chapter-learn",
          "chapter-master",
        ];

        chapterIds.forEach((id, idx) => {
          const targetChapter = idx + 1;
          ScrollTrigger.create({
            trigger: `#${id}`,
            start: "top 75%",
            end: "bottom 35%",
            scrub: true,
            onEnter: () => {
              setActiveChapter(targetChapter);
              stageInvalidateRef.current?.();
            },
            onEnterBack: () => {
              setActiveChapter(targetChapter);
              stageInvalidateRef.current?.();
            },
            onUpdate: (self) => {
              const ramp = Math.min(1, self.progress * 1.55);
              scrollStateRef.current.chapterFloat =
                targetChapter - 1 + ramp;
              if (targetChapter === 1) {
                scrollStateRef.current.scanProgress = self.progress;
              }
              stageInvalidateRef.current?.();
            },
          });
        });
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        scrollStateRef.current.chapterFloat = 0;
        scrollStateRef.current.scanProgress = 0.45;
      });

      return () => mm.revert();
    },
    { scope: rootRef }
  );

  const toggleQuizFlip = (nodeId: number) => {
    setFlippedQuizIds((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }));
  };

  return (
    <div
      ref={rootRef}
      className={`p3d-page ${paperFontVariables} min-h-dvh w-full`}
    >
      <a href="#main-content" className="p3d-skip">
        Skip to main content
      </a>

      <SiteNav animateIn />

      <main id="main-content" className="pt-16 sm:pt-[68px]">
        {/* ── Unified Architectural Split: Hero + 4 Scroll Chapters with Single Persistent 3D Stage ── */}
        <div className="mx-auto max-w-[1360px] border-b border-[#E3DDD2]">
          <div className="relative flex flex-col lg:grid lg:grid-cols-12">
            {/* Left Editorial Column (~42% desktop = 5 of 12 cols) */}
            <div className="order-1 lg:col-span-5 lg:border-e lg:border-[#E3DDD2]">
              {/* ── HERO COPY & LIVE PDF CONTROLS ── */}
              <section
                id="p3d-hero-block"
                aria-labelledby="p3d-hero-heading"
                onDragOver={onHeroDragOver}
                onDragLeave={onHeroDragLeave}
                onDrop={onHeroDrop}
                className="flex flex-col justify-center px-4 pt-6 pb-6 sm:px-8 sm:pt-12 sm:pb-12 lg:min-h-[calc(100dvh-68px)] lg:px-12 lg:py-16"
              >
                <h1
                  id="p3d-hero-heading"
                  className="p3d-serif p3d-hero-enter text-[clamp(2.45rem,6.4vw,4.65rem)] font-normal leading-[1.02] tracking-[-0.02em] text-[#141413] text-balance"
                >
                  Turn documents into living 3D thought.
                </h1>

                <p className="p3d-hero-enter mt-4 max-w-[44ch] text-[15.5px] leading-[1.58] text-[#4A4741] sm:mt-5 sm:text-[17px]">
                  Drop a PDF or notes. Watch ideas peel off the page into a
                  connected 3D knowledge graph with a cited AI tutor.
                </p>

                {/* Primary & Secondary CTAs */}
                <div className="p3d-hero-enter mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
                  <Link
                    href="/register"
                    className="p3d-pill-solid min-h-[46px] px-6 text-[14.5px]"
                  >
                    <span>Get started</span>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 15 15"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M2.5 7.5H12.5M8.5 3.5L12.5 7.5L8.5 11.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>

                  <Link
                    href="/how-it-works"
                    className="p3d-pill-outline min-h-[46px] px-6 text-[14.5px]"
                  >
                    How it works
                  </Link>
                </div>

                {/* Tactile Dashed Live PDF Drop Pill + Sample Switcher */}
                <div className="p3d-hero-enter mt-5 space-y-3 sm:mt-6">
                  <div>
                    <label htmlFor="p3d-file-upload" className="sr-only">
                      Upload a PDF or plain-text document to preview in 3D
                    </label>
                    <input
                      ref={fileInputRef}
                      id="p3d-file-upload"
                      name="document-preview"
                      type="file"
                      accept=".pdf,.txt,.md,application/pdf,text/plain"
                      onChange={onInputChange}
                      className="sr-only"
                    />
                    <button
                      type="button"
                      data-over={dragOver ? "true" : "false"}
                      onClick={() => fileInputRef.current?.click()}
                      className="p3d-pill-dashed min-h-[44px] px-5 text-[13.5px]"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                        className="shrink-0 text-[#4A4741]"
                      >
                        <path
                          d="M4 2.25H9.5L12.5 5.25V13.25C12.5 13.6642 12.1642 14 11.75 14H4C3.58579 14 3.25 13.6642 3.25 13.25V3C3.25 2.58579 3.58579 2.25 4 2.25Z"
                          stroke="currentColor"
                          strokeWidth="1.25"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9.25 2.5V5.5H12.25M8 7.5V11.25M6.125 9.375H9.875"
                          stroke="currentColor"
                          strokeWidth="1.25"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>
                        {busyReading
                          ? "Reading document…"
                          : dragOver
                            ? "Release PDF or .txt to map live"
                            : "Drop a PDF to try live"}
                      </span>
                    </button>
                  </div>

                  {/* Compact Sample Switcher Chips + Loaded File Chip */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="p3d-mono me-1 text-[11px] text-[#5E5A52]">
                      Try sample:
                    </span>
                    {PAPER_SAMPLES.map((sample) => {
                      const active = activeSampleId === sample.id;
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          lang={sample.lang}
                          dir="auto"
                          aria-pressed={active}
                          onClick={() => selectSample(sample.id)}
                          className={`min-h-[40px] rounded-full border px-3.5 py-1 text-[12px] font-medium transition-colors ${
                            active
                              ? "border-[#141413] bg-[#141413] text-[#F2EEE6]"
                              : "border-[#D6CFC2] bg-[#FAF8F3]/75 text-[#4A4741] hover:border-[#857E72] hover:text-[#141413]"
                          }`}
                        >
                          {sample.shortLabel}
                        </button>
                      );
                    })}

                    {uploadedFileName ? (
                      <span
                        title={uploadedFileName}
                        dir="auto"
                        className="p3d-anywhere inline-flex min-h-[34px] max-w-full items-center gap-1.5 rounded-full border border-[#B8321D] bg-[#FAF8F3] px-3 py-1 text-[12px] font-medium text-[#141413]"
                      >
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9432B]"
                        />
                        <span className="p3d-anywhere">
                          {formatFileName(uploadedFileName, 30)}
                        </span>
                      </span>
                    ) : null}
                  </div>

                  {/* Live Document Parse / Error Status (Rami #10: <bdi> isolates RTL Arabic sample titles) */}
                  {fileFeedback ? (
                    <p
                      role="status"
                      aria-live="polite"
                      dir="auto"
                      className={`p3d-anywhere text-[12.5px] leading-[1.45] ${
                        fileFeedback.tone === "error"
                          ? "font-medium text-[#B8321D]"
                          : "text-[#4A4741]"
                      }`}
                    >
                      {fileFeedback.prefix ?? null}
                      {fileFeedback.label ? (
                        <bdi>{fileFeedback.label}</bdi>
                      ) : null}
                      {fileFeedback.suffix}
                    </p>
                  ) : (
                    <p className="text-[12px] leading-[1.45] text-[#5E5A52]">
                      Parsed locally in your browser via unpdf · 0 bytes sent to
                      any server.
                    </p>
                  )}
                </div>
              </section>
            </div>

            {/* Right Persistent 3D Stage (~58% desktop = 7 of 12 cols; sticky on desktop, airy full-height block on mobile so chapters stay unobstructed) */}
            <div className="order-2 relative z-10 h-[430px] w-full border-y border-[#E3DDD2] bg-[#F2EEE6]/96 sm:h-[480px] lg:sticky lg:top-[68px] lg:z-20 lg:order-2 lg:col-span-7 lg:row-span-2 lg:h-[calc(100dvh-68px)] lg:border-y-0">
              <PaperStage
                graph={graph}
                activeNodeId={activeNode?.id ?? 0}
                onSelectNode={setActiveNodeId}
                scrollStateRef={scrollStateRef}
                activeChapter={activeChapter}
                quizRevealed={!!flippedQuizIds[activeNode?.id ?? 0]}
                onToggleQuizReveal={() => {
                  if (activeNode) toggleQuizFlip(activeNode.id);
                }}
                invalidateRef={stageInvalidateRef}
              />
            </div>

            {/* ── 4 SCROLL CHAPTERS (Capture -> Connect -> Learn -> Master) ── */}
            <div className="order-3 divide-y divide-[#E3DDD2] lg:col-span-5 lg:border-e lg:border-t lg:border-[#E3DDD2]">
              {/* CHAPTER 01 · CAPTURE */}
              <section
                id="chapter-capture"
                aria-labelledby="heading-capture"
                className="flex flex-col justify-center px-4 py-12 sm:px-8 sm:py-16 lg:min-h-[78dvh] lg:px-12"
              >
                <div className="p3d-mono flex items-center gap-2 text-[12px] font-medium text-[#B8321D]">
                  <span>01 · Capture</span>
                  <span aria-hidden="true" className="h-px w-8 bg-[#D6CFC2]" />
                  <span className="text-[#5E5A52]">
                    {graph.pageCount}{" "}
                    {graph.pageCount === 1 ? "page" : "pages"} ·{" "}
                    {graph.sentenceCount} sentences
                  </span>
                </div>

                <h2
                  id="heading-capture"
                  className="p3d-serif mt-3 text-[clamp(1.9rem,3.6vw,2.85rem)] font-normal leading-[1.08] tracking-[-0.015em] text-[#141413] text-balance"
                >
                  Pages fan open. Key claims lift off the sheet.
                </h2>

                <p className="mt-3 max-w-[44ch] text-[15px] leading-[1.6] text-[#4A4741]">
                  Drop lecture slides, research PDFs, or raw study notes. The
                  parser segments every paragraph, normalizes English and Arabic
                  script, and anchors each extracted idea to its exact line on
                  the page.
                </p>

                <div className="p3d-vellum-card mt-6 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E3DDD2] pb-2.5">
                    <span
                      dir="auto"
                      className="p3d-anywhere text-[13px] font-semibold text-[#141413]"
                    >
                      {graph.title}
                    </span>
                    <span className="p3d-mono shrink-0 text-[11px] text-[#B8321D]">
                      Live scan
                    </span>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {graph.nodes.slice(0, 4).map((node) => {
                      const isCurrent = activeNode?.id === node.id;
                      return (
                        <li key={`cap-item-${node.id}`}>
                          <button
                            type="button"
                            dir="auto"
                            onClick={() => setActiveNodeId(node.id)}
                            className={`flex min-h-[40px] w-full items-baseline justify-between gap-3 rounded-xl border px-3 py-2 text-start text-[13px] transition-colors ${
                              isCurrent
                                ? "border-[#B8321D] bg-[#FAF8F3] text-[#141413]"
                                : "border-transparent bg-[#F2EEE6]/65 text-[#4A4741] hover:border-[#D6CFC2] hover:text-[#141413]"
                            }`}
                          >
                            <span className="font-medium">{node.label}</span>
                            <span className="p3d-mono shrink-0 text-[11px] text-[#5E5A52]">
                              {node.citation.pageLabel}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {graph.nodes.length > 4 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#E3DDD2] pt-2.5">
                      {graph.nodes.slice(4).map((node) => {
                        const isCurrent = activeNode?.id === node.id;
                        return (
                          <button
                            key={`cap-chip-${node.id}`}
                            type="button"
                            dir="auto"
                            onClick={() => setActiveNodeId(node.id)}
                            className={`min-h-[34px] rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors ${
                              isCurrent
                                ? "border-[#B8321D] bg-[#FAF8F3] text-[#141413]"
                                : "border-[#D6CFC2] bg-[#F2EEE6]/70 text-[#4A4741] hover:border-[#857E72] hover:text-[#141413]"
                            }`}
                          >
                            {node.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              </section>

              {/* CHAPTER 02 · CONNECT */}
              <section
                id="chapter-connect"
                aria-labelledby="heading-connect"
                className="flex flex-col justify-center px-4 py-12 sm:px-8 sm:py-16 lg:min-h-[78dvh] lg:px-12"
              >
                <div className="p3d-mono flex items-center gap-2 text-[12px] font-medium text-[#B8321D]">
                  <span>02 · Connect</span>
                  <span aria-hidden="true" className="h-px w-8 bg-[#D6CFC2]" />
                  <span className="text-[#5E5A52]">
                    {graph.groups.length} semantic{" "}
                    {graph.groups.length === 1 ? "cluster" : "clusters"} ·{" "}
                    {graph.edges.length} links
                  </span>
                </div>

                <h2
                  id="heading-connect"
                  className="p3d-serif mt-3 text-[clamp(1.9rem,3.6vw,2.85rem)] font-normal leading-[1.08] tracking-[-0.015em] text-[#141413] text-balance"
                >
                  Ink threads pull taut into semantic constellations.
                </h2>

                <p className="mt-3 max-w-[44ch] text-[15px] leading-[1.6] text-[#4A4741]">
                  Concepts that co-occur across sentences draw together in 3D
                  space with clear spatial separation. Select any cluster below
                  to trace how ideas bridge separate sections of your document.
                </p>

                <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                  {graph.groups.map((grp, gIdx) => {
                    const firstNodeId = grp.nodeIds[0] ?? 0;
                    const containsActive = grp.nodeIds.includes(
                      activeNode?.id ?? -1
                    );
                    return (
                      <button
                        key={`grp-card-${grp.id}`}
                        type="button"
                        dir="auto"
                        onClick={() => setActiveNodeId(firstNodeId)}
                        className={`p3d-vellum-card flex flex-col items-start gap-1.5 rounded-2xl p-3.5 text-start transition-colors ${
                          containsActive
                            ? "border-[#B8321D] bg-[#FAF8F3]"
                            : "hover:border-[#857E72]"
                        }`}
                      >
                        <span className="p3d-mono text-[11px] text-[#5E5A52]">
                          Cluster 0{gIdx + 1} · {grp.nodeIds.length}{" "}
                          {grp.nodeIds.length === 1 ? "node" : "nodes"}
                        </span>
                        <span className="text-[14px] font-semibold text-[#141413]">
                          {grp.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* CHAPTER 03 · LEARN */}
              <section
                id="chapter-learn"
                aria-labelledby="heading-learn"
                className="flex flex-col justify-center px-4 py-12 sm:px-8 sm:py-16 lg:min-h-[78dvh] lg:px-12"
              >
                <div className="p3d-mono flex items-center gap-2 text-[12px] font-medium text-[#B8321D]">
                  <span>03 · Learn</span>
                  <span aria-hidden="true" className="h-px w-8 bg-[#D6CFC2]" />
                  <span className="text-[#5E5A52]">Cited AI Tutor</span>
                </div>

                <h2
                  id="heading-learn"
                  className="p3d-serif mt-3 text-[clamp(1.9rem,3.6vw,2.85rem)] font-normal leading-[1.08] tracking-[-0.015em] text-[#141413] text-balance"
                >
                  Ask a question. See the exact sentence light up below.
                </h2>

                <p className="mt-3 max-w-[44ch] text-[15px] leading-[1.6] text-[#4A4741]">
                  Stand inside any node and ask how concepts relate. The tutor
                  answers strictly from your uploaded text and highlights the
                  supporting passage directly on the sheet.
                </p>

                {activeNode ? (
                  <div className="p3d-vellum-card mt-6 space-y-3 rounded-2xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="p3d-mono text-[11px] font-medium text-[#B8321D]">
                        Grounded Q&amp;A · {activeNode.tutor.citedLabel}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {graph.nodes.slice(0, 3).map((n) => (
                          <button
                            key={`tutor-tab-${n.id}`}
                            type="button"
                            dir="auto"
                            aria-pressed={activeNode.id === n.id}
                            onClick={() => setActiveNodeId(n.id)}
                            className={`min-h-[36px] rounded-full border px-3 py-0.5 text-[11.5px] font-medium ${
                              activeNode.id === n.id
                                ? "border-[#141413] bg-[#141413] text-[#F2EEE6]"
                                : "border-[#D6CFC2] bg-[#F2EEE6] text-[#4A4741] hover:text-[#141413]"
                            }`}
                          >
                            {n.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <p
                      dir="auto"
                      className="text-[14px] font-semibold leading-[1.45] text-[#141413]"
                    >
                      {activeNode.tutor.question}
                    </p>

                    <div
                      dir="auto"
                      className="rounded-xl border border-[#E3DDD2] bg-[#F2EEE6]/75 p-3 text-[13.5px] leading-[1.55] text-[#4A4741]"
                    >
                      {activeNode.citation.segments.map((seg, idx) =>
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
                    </div>
                  </div>
                ) : null}
              </section>

              {/* CHAPTER 04 · MASTER */}
              <section
                id="chapter-master"
                aria-labelledby="heading-master"
                className="flex flex-col justify-center px-4 py-12 sm:px-8 sm:py-16 lg:min-h-[78dvh] lg:px-12"
              >
                <div className="p3d-mono flex items-center gap-2 text-[12px] font-medium text-[#B8321D]">
                  <span>04 · Master</span>
                  <span aria-hidden="true" className="h-px w-8 bg-[#D6CFC2]" />
                  <span className="text-[#5E5A52]">Active recall</span>
                </div>

                <h2
                  id="heading-master"
                  className="p3d-serif mt-3 text-[clamp(1.9rem,3.6vw,2.85rem)] font-normal leading-[1.08] tracking-[-0.015em] text-[#141413] text-balance"
                >
                  Unvisited nodes flip into active-recall checks.
                </h2>

                <p className="mt-3 max-w-[44ch] text-[15px] leading-[1.6] text-[#4A4741]">
                  Instead of generic flashcards, study prompts come straight
                  from the bridges in your own graph. Flip any card below to
                  verify recall against your source passage.
                </p>

                <div className="mt-6 space-y-2.5">
                  {graph.nodes.slice(0, 3).map((node) => {
                    const revealed = !!flippedQuizIds[node.id];
                    return (
                      <div
                        key={`quiz-card-${node.id}`}
                        className="p3d-vellum-card rounded-2xl p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="p3d-mono inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5E5A52]">
                            <span
                              aria-hidden="true"
                              className={
                                revealed
                                  ? "font-bold text-[#B8321D]"
                                  : "text-[#857E72]"
                              }
                            >
                              {revealed ? "✓" : "○"}
                            </span>
                            {node.quiz.detail}
                          </span>
                          <button
                            type="button"
                            aria-pressed={revealed}
                            onClick={() => {
                              setActiveNodeId(node.id);
                              toggleQuizFlip(node.id);
                            }}
                            className="min-h-[38px] rounded-full border border-[#D6CFC2] bg-[#F2EEE6] px-3.5 py-1 text-[11.5px] font-medium text-[#141413] hover:border-[#857E72]"
                          >
                            {revealed ? "Verified ✓" : "Flip card"}
                          </button>
                        </div>

                        <p
                          dir="auto"
                          className="mt-2 text-[13.5px] leading-[1.52] text-[#141413]"
                        >
                          {revealed
                            ? node.citation.segments.map((seg, idx) =>
                                seg.highlight ? (
                                  <mark
                                    key={idx}
                                    className="rounded bg-[#D9432B]/18 px-1.5 font-semibold text-[#141413]"
                                  >
                                    ✓ {seg.text}
                                  </mark>
                                ) : (
                                  <span key={idx}>{seg.text}</span>
                                )
                              )
                            : node.quiz.promptSegments.map((seg, idx) =>
                                seg.highlight ? (
                                  <span
                                    key={idx}
                                    className="p3d-mono mx-0.5 inline-block rounded border border-dashed border-[#B8321D] bg-[#D9432B]/10 px-1.5 text-[12px] font-medium text-[#B8321D]"
                                  >
                                    {seg.text}
                                  </span>
                                ) : (
                                  <span key={idx}>{seg.text}</span>
                                )
                              )}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </div>

        {/* ── 4 CAPABILITIES / FEATURES SHOWCASE (#features-preview) ── */}
        <section
          id="features-preview"
          aria-labelledby="heading-capabilities"
          style={{ scrollMarginTop: "88px" }}
          className="mx-auto max-w-[1360px] border-b border-[#E3DDD2] px-4 py-16 sm:px-8 sm:py-24 lg:px-12"
        >
          <div className="flex flex-col justify-between gap-6 border-b border-[#E3DDD2] pb-10 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <h2
                id="heading-capabilities"
                className="p3d-serif text-[clamp(2.15rem,4.5vw,3.6rem)] font-normal leading-[1.06] tracking-[-0.02em] text-[#141413] text-balance"
              >
                Built for deep comprehension, not folder maintenance.
              </h2>
              <p className="mt-3 max-w-[54ch] text-[15.5px] leading-[1.6] text-[#4A4741]">
                Four connected instruments turn dense PDFs and lecture notes
                into spatial understanding you can inspect, question, and
                retain.
              </p>
            </div>

            <Link
              href="/features"
              className="p3d-pill-outline min-h-[44px] self-start px-5 text-[14px] md:self-auto"
            >
              <span>Explore all capabilities</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="grid divide-y divide-[#E3DDD2] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
            {CAPABILITY_PILLARS.map((pillar, idx) => (
              <article
                key={pillar.index}
                className={`flex flex-col justify-between py-8 sm:p-7 ${
                  idx % 2 === 0 ? "sm:border-e sm:border-[#E3DDD2]" : ""
                } ${idx < 2 ? "sm:border-b sm:border-[#E3DDD2] lg:border-b-0" : ""} ${
                  idx < 3 ? "lg:border-e lg:border-[#E3DDD2]" : ""
                } ${idx === 0 ? "sm:ps-0 lg:ps-0" : ""} ${
                  idx === 3 ? "lg:pe-0" : ""
                }`}
              >
                <div>
                  <span className="p3d-mono text-[11.5px] font-medium text-[#B8321D]">
                    {pillar.index}
                  </span>
                  <h3 className="p3d-serif mt-3 whitespace-pre-line text-[clamp(1.65rem,2.4vw,2.15rem)] font-normal leading-[1.08] tracking-[-0.015em] text-[#141413]">
                    {pillar.title}
                  </h3>
                  <p className="mt-3.5 text-[14.5px] leading-[1.62] text-[#4A4741]">
                    {pillar.body}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E3DDD2]">
                  <span className="p3d-mono inline-block rounded-full border border-[#D6CFC2] bg-[#FAF8F3] px-3 py-1 text-[11px] font-medium text-[#4A4741]">
                    {pillar.badge}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ── FINAL EDITORIAL CTA (generous breathing space below sticky nav even at scroll bottom) ── */}
        <section
          aria-labelledby="heading-final-cta"
          style={{ scrollMarginTop: "96px" }}
          className="mx-auto max-w-[1360px] px-4 pt-20 pb-14 sm:px-8 sm:pt-24 sm:pb-16 lg:px-12"
        >
          <div className="p3d-vellum-card relative overflow-hidden rounded-3xl px-6 py-10 text-center sm:px-12 sm:py-12">
            <h2
              id="heading-final-cta"
              className="p3d-serif mx-auto max-w-[20ch] text-[clamp(2.2rem,5vw,3.9rem)] font-normal leading-[1.04] tracking-[-0.02em] text-[#141413] text-balance"
            >
              Read once. See how every idea connects.
            </h2>
            <p className="mx-auto mt-4 max-w-[48ch] text-[15.5px] leading-[1.6] text-[#4A4741]">
              Open your workspace to build persistent 3D maps, ask cited
              questions across multi-chapter PDFs, and practice active recall.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/register"
                className="p3d-pill-solid min-h-[48px] px-7 text-[15px]"
              >
                <span>Get started</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/features"
                className="p3d-pill-outline min-h-[48px] px-7 text-[15px]"
              >
                Explore features
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ── STRUCTURED EDITORIAL FOOTER ── */}
      <footer className="border-t border-[#E3DDD2] bg-[#EFEAE0]/65">
        <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-12">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <Link
                href="/"
                translate="no"
                className="inline-flex min-h-[40px] items-center gap-2.5 text-[#141413] no-underline"
              >
                <PaperMark size={24} accentCenter />
                <span className="text-[14.5px] font-bold tracking-[0.04em]">
                  MINDMAP<span className="text-[#B8321D]">·</span>AI
                </span>
              </Link>
              <p className="mt-3 max-w-[36ch] text-[14px] leading-[1.58] text-[#4A4741]">
                Spatial 3D knowledge graphs, page-cited AI tutoring, and
                topology-driven active recall for dense documents.
              </p>
            </div>

            <div>
              <h3 className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
                Product
              </h3>
              <ul className="mt-3 space-y-2 text-[14px]">
                <li>
                  <Link
                    href="/how-it-works"
                    className="inline-flex min-h-[36px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                  >
                    How it works
                  </Link>
                </li>
                <li>
                  <Link
                    href="/features"
                    className="inline-flex min-h-[36px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                  >
                    Features
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
                Account
              </h3>
              <ul className="mt-3 space-y-2 text-[14px]">
                <li>
                  <Link
                    href="/login"
                    className="inline-flex min-h-[36px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                  >
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link
                    href="/register"
                    className="inline-flex min-h-[36px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                  >
                    Get started
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
                Legal
              </h3>
              <ul className="mt-3 space-y-2 text-[14px]">
                <li>
                  <Link
                    href="/privacy"
                    className="inline-flex min-h-[36px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                  >
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms"
                    className="inline-flex min-h-[36px] items-center text-[#141413] no-underline hover:text-[#B8321D]"
                  >
                    Terms
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[#E3DDD2] pt-6 text-[12.5px] text-[#5E5A52] sm:flex-row sm:items-center">
            <p translate="no">© 2026 MindMap AI</p>
            <p>
              Live hero preview runs client-side in your browser; uploaded
              preview files stay on your device.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
