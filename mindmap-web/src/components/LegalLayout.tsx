"use client";

import { useEffect, useRef, useState, createElement, ReactNode } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import SiteNav from "@/components/SiteNav";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

export type LegalSection = {
  id: string;
  title: string;
  body: ReactNode;
};

export default function LegalLayout({
  eyebrow,
  title,
  updated,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-96px 0px -70% 0px", threshold: 0 },
    );

    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });

    return () => obs.disconnect();
  }, [sections]);

  return (
    <div ref={rootRef} className="relative min-h-screen w-full bg-[#050409] font-sans">
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 50% at 50% -10%, rgba(76,29,149,0.18) 0%, transparent 60%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.04] mix-blend-soft-light"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <SiteNav />

      <main className="relative z-10 mx-auto max-w-6xl px-7 pb-32 pt-40 sm:px-12">
        <header className="mb-16 border-b border-white/[0.08] pb-14">
          <span className="mb-4 block text-[10px] font-semibold uppercase tracking-[0.3em] text-violet-300/50">
            {eyebrow}
          </span>

          <h1
            className={`${anton.className} text-[clamp(2.4rem,6vw,4.5rem)] uppercase leading-[1] tracking-[-0.02em] text-[#f4f0ff]`}
          >
            {title}
          </h1>

          <p className="mt-6 text-[11px] font-medium uppercase tracking-[0.16em] text-violet-400/40">
            Last updated · {updated}
          </p>

          <div className="mt-8 max-w-[68ch] text-[15px] leading-[1.8] text-violet-200/55">
            {intro}
          </div>
        </header>

        <div className="flex flex-col gap-14 lg:flex-row lg:gap-20">
          <nav className="lg:sticky lg:top-32 lg:h-fit lg:w-56 lg:shrink-0">
            <span className="mb-4 block text-[10px] font-semibold uppercase tracking-[0.22em] text-violet-300/40">
              Contents
            </span>

            <ul className="space-y-1 border-l border-white/[0.08]">
              {sections.map((s, i) => (
                <li key={s.id}>
                  {createElement(
                    "a",
                    {
                      href: `#${s.id}`,
                      className: `-ml-px block border-l py-1.5 pl-4 text-[12.5px] leading-snug transition-colors ${
                        active === s.id
                          ? "border-violet-400 text-violet-100"
                          : "border-transparent text-violet-300/40 hover:border-violet-500/40 hover:text-violet-200/70"
                      }`,
                    },
                    <span key="n" className="mr-2 tabular-nums text-violet-400/40">
                      {String(i + 1).padStart(2, "0")}
                    </span>,
                    s.title,
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <article className="min-w-0 flex-1 space-y-14">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-32">
                <h2 className="mb-4 flex items-baseline gap-3 text-[1.15rem] font-bold tracking-[-0.01em] text-[#f4f0ff]">
                  <span
                    className={`${anton.className} shrink-0 text-[13px] tabular-nums text-violet-400/40`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {s.title}
                </h2>

                <div className="legal-body max-w-[68ch] space-y-4 text-[14.5px] leading-[1.85] text-violet-200/55">
                  {s.body}
                </div>
              </section>
            ))}
          </article>
        </div>

        <footer className="mt-24 flex flex-col gap-4 border-t border-white/[0.08] pt-10 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12.5px] text-violet-300/40">
            Questions about this document?{" "}
            {createElement(
              "a",
              {
                href: "mailto:legal@example.com",
                className:
                  "text-violet-400/70 underline underline-offset-2 transition-colors hover:text-violet-300",
              },
              "legal@example.com",
            )}
          </p>

          <div className="flex items-center gap-5 text-[12px]">
            <Link
              href="/terms"
              className="text-violet-300/40 transition-colors hover:text-violet-100"
            >
              Terms
            </Link>
            <Link
              href="/privacy"
              className="text-violet-300/40 transition-colors hover:text-violet-100"
            >
              Privacy
            </Link>
            <Link
              href="/"
              className="text-violet-300/40 transition-colors hover:text-violet-100"
            >
              Home
            </Link>
          </div>
        </footer>

        <p className="mt-14 text-center text-[11px] tracking-[0.2em] text-violet-400/25">
          © 2026 MINDMAP AI
        </p>
      </main>

      <style>{`
        .legal-body strong { color: rgba(244,240,255,0.9); font-weight: 600; }
        .legal-body a { color: rgba(167,139,250,0.8); text-decoration: underline; text-underline-offset: 2px; }
        .legal-body a:hover { color: rgba(196,181,253,1); }
        .legal-body ul { list-style: none; padding-left: 0; }
        .legal-body li { position: relative; padding-left: 1.15rem; }
        .legal-body li::before {
          content: "";
          position: absolute;
          left: 0; top: 0.75em;
          width: 4px; height: 4px;
          border-radius: 9999px;
          background: rgba(139,92,246,0.5);
        }
        .legal-placeholder {
          display: inline-block;
          border-radius: 4px;
          padding: 0 5px;
          background: rgba(234,179,8,0.1);
          border: 1px dashed rgba(234,179,8,0.35);
          color: rgba(253,224,71,0.85);
          font-size: 0.9em;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}