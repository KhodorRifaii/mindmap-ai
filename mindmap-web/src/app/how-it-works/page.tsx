"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import GraphBackdrop from "@/components/GraphBackdrop";
import SiteNav from "@/components/SiteNav";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });
const GRAD = "bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent";

const STEPS = [
  {
    n: "01",
    word: "Ingest",
    title: "Drop it in. Anything.",
    body: "A 400-page PDF, a wall of lecture notes, a half-finished draft. The parser strips layout, resolves citations, and hands the raw claims to the extractor. No tagging. No folders. No setup screen.",
    detail: ["PDF, DOCX, MD, plain text", "OCR fallback for scans", "Batch upload, 50 files at a time"],
    tint: "from-violet-400 via-sky-400 to-cyan-300",
  },
  {
    n: "02",
    word: "Extract",
    title: "Every idea becomes a node.",
    body: "The model reads for structure, not summary. It pulls out atomic claims — one assertion each — and records where the claim came from, down to the page and paragraph. Nothing is invented; everything traces back.",
    detail: ["Atomic claim extraction", "Page-level provenance", "Contradiction flagging"],
    tint: "from-cyan-300 via-sky-400 to-violet-400",
  },
  {
    n: "03",
    word: "Link",
    title: "Semantic gravity does the rest.",
    body: "Each node carries an embedding. Related concepts pull toward each other in real 3D space; unrelated ones drift apart. The clusters that emerge weren't designed by you — they were already latent in the material.",
    detail: ["Vector-space clustering", "Bridge detection across sources", "Live force simulation"],
    tint: "from-violet-400 via-fuchsia-400 to-cyan-300",
  },
  {
    n: "04",
    word: "Recall",
    title: "The gaps become your quiz.",
    body: "The graph knows which nodes you've never traversed and which edges you've never followed. Those become the questions. Spaced repetition, but the schedule comes from topology instead of a guess.",
    detail: ["Topology-derived scheduling", "Cited answers, always", "Traversal heatmap"],
    tint: "from-emerald-300 via-cyan-300 to-violet-400",
  },
];

export default function HowItWorksPage() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.set(".hero-char", { opacity: 0, y: 80 });
      gsap.set(".hero-fade", { opacity: 0, y: 24 });

      gsap.timeline({ delay: 0.35, defaults: { ease: "expo.out" } })
        .to(".hero-char", { opacity: 1, y: 0, duration: 1.3, stagger: 0.035 })
        .to(".hero-fade", { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, "-=0.9");

      STEPS.forEach((_, i) => {
        const sel = `#step-${i}`;

        gsap.timeline({
          scrollTrigger: {
            trigger: sel,
            start: "top top",
            end: "+=120%",
            pin: true,
            scrub: 1,
            anticipatePin: 1,
          },
        })
          .fromTo(`${sel} .step-n`, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.5 })
          .fromTo(`${sel} .step-word`, { opacity: 0, y: 90 }, { opacity: 1, y: 0, duration: 1, ease: "expo.out" }, "-=0.3")
          .fromTo(`${sel} .step-rule`, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "power3.inOut" }, "-=0.6")
          .fromTo(`${sel} .step-copy`, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1 }, "-=0.4")
          .fromTo(`${sel} .step-pill`, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, "-=0.5")
          .to({}, { duration: 0.8 })
          .to(`${sel} .step-word`, { opacity: 0, y: -80, duration: 0.7, ease: "expo.in" })
          .to(`${sel} .step-copy, ${sel} .step-pill`, { opacity: 0, y: -30, duration: 0.5, stagger: 0.04 }, "<")
          .to(`${sel} .step-rule`, { scaleX: 0, duration: 0.4 }, "<")
          .to(`${sel} .step-n`, { opacity: 0, x: 40, duration: 0.4 }, "<");

        gsap.fromTo(`${sel} .step-ghost`,
          { opacity: 0, scale: 1.4 },
          {
            opacity: 0.05, scale: 1, ease: "none",
            scrollTrigger: { trigger: sel, start: "top bottom", end: "top top", scrub: 1 },
          });
      });

      gsap.to("#rail-fill", {
        scaleY: 1, ease: "none",
        scrollTrigger: { trigger: rootRef.current, start: "top top", end: "bottom bottom", scrub: true },
      });

      gsap.fromTo("#outro-h",
        { opacity: 0, y: 60 },
        {
          opacity: 1, y: 0, duration: 1, ease: "expo.out",
          scrollTrigger: { trigger: "#outro", start: "top 70%", end: "top 30%", scrub: 1 },
        });
    }, rootRef);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, []);

  const chars = (word: string, cls: string, grad?: string) =>
    word.split("").map((ch, i) => (
      <span key={i} className={`${cls} ${grad ?? ""} inline-block will-change-transform`}>
        {ch === " " ? "\u00A0" : ch}
      </span>
    ));

  return (
    <div ref={rootRef} className="relative w-full bg-[#040308] font-sans">
      <GraphBackdrop tint="violet" density="rich" />
      <SiteNav />

      <div className="pointer-events-none fixed right-10 top-1/2 z-20 hidden h-40 w-px -translate-y-1/2 bg-violet-500/15 lg:block">
        <span id="rail-fill" className="block h-full origin-top scale-y-0 bg-gradient-to-b from-violet-400 to-cyan-300" />
      </div>

      <section className="relative z-10 flex h-screen flex-col items-center justify-center px-6 text-center">
        <span className="hero-fade mb-6 text-[10px] font-semibold uppercase tracking-[0.3em] text-violet-300/50">
          The Process
        </span>

        <h1 className={`${anton.className} flex flex-wrap justify-center text-[clamp(2.6rem,10vw,8rem)] uppercase leading-[1] tracking-[-0.02em] text-[#f4f0ff]`}>
          {chars("How it", "hero-char")}
          <span className="w-[0.25em]" />
          {chars("works", "hero-char", GRAD)}
        </h1>

        <p className="hero-fade mt-8 max-w-[52ch] text-[clamp(1rem,1.8vw,1.2rem)] leading-relaxed text-violet-200/55">
          Four steps between a file on your desktop and a knowledge graph you can walk through. None of them require you to organize anything.
        </p>

        <div className="hero-fade mt-10 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-violet-300/40">
          Scroll <span className="inline-block h-px w-10 bg-violet-400/40" />
        </div>
      </section>

      {STEPS.map((s, i) => (
        <section
          key={i}
          id={`step-${i}`}
          className="relative z-10 flex h-screen items-center px-7 sm:px-16 lg:px-28"
        >
          <span className={`${anton.className} step-ghost pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 select-none text-[34vw] leading-none text-violet-300 opacity-[0.05] lg:right-20`}>
            {s.n}
          </span>

          <div className="relative max-w-2xl">
            <span className="step-n mb-5 block text-[11px] font-semibold uppercase tracking-[0.3em] text-violet-300/50">
              Step {s.n}
            </span>

            <h2 className={`${anton.className} step-word flex text-[clamp(3rem,11vw,9rem)] uppercase leading-[1] tracking-[-0.02em]`}>
              {chars(s.word, "", `bg-gradient-to-r ${s.tint} bg-clip-text text-transparent`)}
            </h2>

            <span className="step-rule mt-5 block h-px w-32 origin-left bg-gradient-to-r from-violet-400/70 to-transparent" />

            <h3 className="step-copy mt-7 text-[clamp(1.2rem,2.4vw,1.9rem)] font-semibold leading-[1.3] tracking-[-0.01em] text-[#f4f0ff]">
              {s.title}
            </h3>

            <p className="step-copy mt-4 max-w-[54ch] text-[15px] leading-[1.8] text-violet-200/55">
              {s.body}
            </p>

            <div className="mt-8 flex flex-wrap gap-2.5">
              {s.detail.map((d) => (
                <span
                  key={d}
                  className="step-pill rounded-full border border-violet-500/20 bg-violet-500/[0.06] px-3.5 py-1.5 text-[11px] font-medium tracking-[0.02em] text-violet-200/60 backdrop-blur-sm"
                >
                  {d}
                </span>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section id="outro" className="relative z-10 flex h-screen flex-col items-center justify-center px-6 text-center">
        <h2 id="outro-h" className={`${anton.className} max-w-[16ch] text-[clamp(2.2rem,7vw,5.5rem)] uppercase leading-[1] tracking-[-0.02em] text-[#f4f0ff]`}>
          That&apos;s it.<br />
          <span className={GRAD}>No step five.</span>
        </h2>

        <p className="mt-8 max-w-[44ch] text-[15px] leading-relaxed text-violet-200/50">
          You never file anything. You never name a folder. You just read, and the graph keeps up.
        </p>

        <div className="mt-11 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/register"
            className="mm-btn group relative inline-flex items-center gap-2 overflow-hidden rounded-lg bg-gradient-to-br from-violet-600 to-cyan-600 px-8 py-3.5 text-sm font-bold text-sky-50"
            style={{ boxShadow: "0 0 45px rgba(109,40,217,0.45), inset 0 1px 0 rgba(255,255,255,0.12)" }}
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            Get started free
          </Link>

          <Link
            href="/features"
            className="rounded-lg border border-violet-500/25 bg-violet-500/5 px-7 py-3.5 text-sm font-semibold text-violet-200/70 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100"
          >
            See the features
          </Link>
        </div>

        <p className="mt-20 text-[11px] tracking-[0.2em] text-violet-400/30">© 2026 MINDMAP AI</p>
      </section>
    </div>
  );
}