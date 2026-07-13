"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Network,
  FileSearch,
  MessageSquareQuote,
  Repeat,
  Layers,
  GitBranchPlus,
  Zap,
  ShieldCheck,
} from "lucide-react";
import GraphBackdrop from "@/components/GraphBackdrop";
import SiteNav from "@/components/SiteNav";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });
const GRAD = "bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent";

const FEATURES = [
  {
    icon: Network,
    title: "Living knowledge graph",
    body: "Every concept is a node in real 3D space. Related ideas cluster by semantic gravity, so the shape of what you know becomes something you can see, rotate, and walk into.",
    span: "lg:col-span-2 lg:row-span-2",
    stat: "1.2M",
    statLabel: "edges / second",
    accent: "from-violet-500/20 to-cyan-500/5",
  },
  {
    icon: MessageSquareQuote,
    title: "Grounded tutor",
    body: "It cites the node, shows the path, and refuses to invent a link your material doesn't contain.",
    span: "",
    stat: "100%",
    statLabel: "cited answers",
    accent: "from-cyan-500/15 to-transparent",
  },
  {
    icon: Repeat,
    title: "Topological recall",
    body: "Quizzes derived from the nodes you've never traversed — not from a generic schedule.",
    span: "",
    stat: "3×",
    statLabel: "retention lift",
    accent: "from-emerald-500/15 to-transparent",
  },
  {
    icon: FileSearch,
    title: "Provenance, always",
    body: "Every claim traces back to a page and paragraph in the source you gave it. Click through to the original in one hop.",
    span: "lg:col-span-2",
    accent: "from-sky-500/15 to-transparent",
  },
  {
    icon: Zap,
    title: "PDF → graph in 12s",
    body: "Four hundred pages, parsed, extracted, embedded, and linked before you've finished your coffee.",
    span: "",
    accent: "from-fuchsia-500/15 to-transparent",
  },
  {
    icon: GitBranchPlus,
    title: "Cross-source bridges",
    body: "Upload two papers that never cite each other and watch the graph find where they agree — and where they don't.",
    span: "",
    accent: "from-violet-500/15 to-transparent",
  },
  {
    icon: Layers,
    title: "Zero folders",
    body: "There is no filing system. There is no hierarchy. There is nothing to name, nest, or maintain.",
    span: "",
    stat: "0",
    statLabel: "folders required",
    accent: "from-cyan-500/15 to-transparent",
  },
  {
    icon: ShieldCheck,
    title: "Your material stays yours",
    body: "Documents are processed, embedded, and stored against your account alone. Never used to train anything.",
    span: "lg:col-span-2",
    accent: "from-teal-500/15 to-transparent",
  },
];

const CONTRAST = [
  { dead: "Folders you rename at midnight", alive: "Clusters that form themselves" },
  { dead: "Search that returns a filename", alive: "A path between two ideas" },
  { dead: "Highlights you never reopen", alive: "Gaps that become questions" },
  { dead: "An assistant that guesses", alive: "An answer with a citation" },
];

export default function FeaturesPage() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.set(".hero-char", { opacity: 0, y: 80 });
      gsap.set(".hero-fade", { opacity: 0, y: 24 });

      gsap.timeline({ delay: 0.35, defaults: { ease: "expo.out" } })
        .to(".hero-char", { opacity: 1, y: 0, duration: 1.3, stagger: 0.035 })
        .to(".hero-fade", { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, "-=0.9");

      gsap.utils.toArray<HTMLElement>(".feat-card").forEach((card) => {
        gsap.fromTo(card,
          { opacity: 0, y: 70, scale: 0.97 },
          {
            opacity: 1, y: 0, scale: 1, duration: 1, ease: "expo.out",
            scrollTrigger: { trigger: card, start: "top 88%", toggleActions: "play none none reverse" },
          });

        const glow = card.querySelector<HTMLElement>(".feat-glow");
        card.addEventListener("mousemove", (e) => {
          const r = card.getBoundingClientRect();
          gsap.to(glow, {
            x: e.clientX - r.left, y: e.clientY - r.top,
            opacity: 1, duration: 0.5, ease: "power2.out",
          });
        });
        card.addEventListener("mouseleave", () =>
          gsap.to(glow, { opacity: 0, duration: 0.5 }));
      });

      gsap.fromTo(".contrast-row",
        { opacity: 0, x: -40 },
        {
          opacity: 1, x: 0, duration: 0.8, stagger: 0.1, ease: "expo.out",
          scrollTrigger: { trigger: "#contrast", start: "top 75%", toggleActions: "play none none reverse" },
        });

      gsap.fromTo("#cta-h",
        { opacity: 0, y: 60 },
        {
          opacity: 1, y: 0, duration: 1, ease: "expo.out",
          scrollTrigger: { trigger: "#cta", start: "top 72%", end: "top 32%", scrub: 1 },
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
      <GraphBackdrop tint="cyan" density="rich" />
      <SiteNav />

      <section className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 py-32 text-center">
        <span className="hero-fade mb-6 text-[10px] font-semibold uppercase tracking-[0.3em] text-violet-300/50">
          What&apos;s inside
        </span>

        <h1 className={`${anton.className} flex text-[clamp(3rem,13vw,10rem)] uppercase leading-[1] tracking-[-0.02em]`}>
          {chars("Features", "hero-char", GRAD)}
        </h1>

        <p className="hero-fade mt-8 max-w-[50ch] text-[clamp(1rem,1.8vw,1.2rem)] leading-relaxed text-violet-200/55">
          Not a longer list of things a note app already does. A different substrate underneath the whole idea.
        </p>
      </section>

      <section className="relative z-10 px-7 pb-32 sm:px-12 lg:px-20">
        <div className="mx-auto grid max-w-6xl auto-rows-[minmax(200px,auto)] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <article
                key={f.title}
                className={`feat-card group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] p-7 backdrop-blur-xl transition-colors duration-300 hover:border-violet-400/25 ${f.span}`}
              >
                <span
                  className="feat-glow pointer-events-none absolute h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-3xl"
                  style={{ background: "radial-gradient(circle, rgba(139,92,246,0.22), transparent 65%)" }}
                />
                <span className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${f.accent} opacity-60`} />

                <div className="relative">
                  <span className="mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10">
                    <Icon className="h-[18px] w-[18px] text-violet-300" strokeWidth={1.6} />
                  </span>

                  <h3 className="mb-2.5 text-[1.05rem] font-bold tracking-[-0.01em] text-[#f4f0ff]">
                    {f.title}
                  </h3>

                  <p className="max-w-[46ch] text-[13.5px] leading-[1.7] text-violet-200/50">
                    {f.body}
                  </p>

                  {f.stat && (
                    <div className="mt-6 flex items-baseline gap-2.5">
                      <span className={`${anton.className} bg-gradient-to-br from-cyan-300 to-violet-400 bg-clip-text text-3xl leading-none text-transparent`}>
                        {f.stat}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-400/50">
                        {f.statLabel}
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="contrast" className="relative z-10 px-7 pb-36 sm:px-12 lg:px-20">
        <div className="mx-auto max-w-4xl">
          <h2 className={`${anton.className} mb-12 text-center text-[clamp(1.8rem,4.5vw,3.4rem)] uppercase leading-[1.05] tracking-[-0.02em] text-[#f4f0ff]`}>
            What you leave behind
          </h2>

          <div className="space-y-px overflow-hidden rounded-2xl border border-white/[0.08]">
            {CONTRAST.map((c) => (
              <div
                key={c.dead}
                className="contrast-row grid grid-cols-1 gap-3 bg-white/[0.02] px-6 py-6 backdrop-blur-sm sm:grid-cols-2 sm:gap-8 sm:px-9"
              >
                <div className="flex items-center gap-3">
                  <span className="h-1 w-1 shrink-0 rounded-full bg-red-400/40" />
                  <span className="text-[14px] leading-snug text-violet-200/35 line-through decoration-red-400/25">
                    {c.dead}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="h-1 w-1 shrink-0 rounded-full bg-cyan-400/70" />
                  <span className="text-[14px] font-medium leading-snug text-violet-100/80">
                    {c.alive}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="cta" className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 py-24 text-center">
        <h2 id="cta-h" className={`${anton.className} max-w-[14ch] text-[clamp(2.4rem,8vw,6.5rem)] uppercase leading-[1] tracking-[-0.02em] text-[#f4f0ff]`}>
          Stop filing.<br />
          <span className={GRAD}>Start mapping.</span>
        </h2>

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
            href="/how-it-works"
            className="rounded-lg border border-violet-500/25 bg-violet-500/5 px-7 py-3.5 text-sm font-semibold text-violet-200/70 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100"
          >
            See how it works
          </Link>
        </div>

        <p className="mt-8 text-[11px] tracking-[0.05em] text-violet-400/40">
          No credit card · Free forever tier
        </p>

        <p className="mt-20 text-[11px] tracking-[0.2em] text-violet-400/30">© 2026 MINDMAP AI</p>
      </section>
    </div>
  );
}