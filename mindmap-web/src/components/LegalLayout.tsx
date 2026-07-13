"use client";

import { useEffect, useRef, useState, createElement, ReactNode } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import SiteNav from "@/components/SiteNav";
import LegalBackdrop from "@/components/LegalBackdrop";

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
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

    const ctx = gsap.context(() => {
      gsap.set(".lg-title-char", { opacity: 0, y: 70, rotateX: -45 });
      gsap.set(".lg-head-fade", { opacity: 0, y: 24 });
      gsap.set(".lg-toc-item", { opacity: 0, x: -16 });
      gsap.set(".lg-rule", { scaleX: 0 });

      gsap
        .timeline({ delay: 0.3, defaults: { ease: "expo.out" } })
        .to(".lg-eyebrow", { opacity: 1, y: 0, duration: 0.8 })
        .to(".lg-title-char", {
          opacity: 1, y: 0, rotateX: 0, duration: 1.2, stagger: 0.025,
        }, "-=0.4")
        .to(".lg-rule", { scaleX: 1, duration: 0.9, ease: "power3.inOut" }, "-=0.8")
        .to(".lg-head-fade", { opacity: 1, y: 0, duration: 0.9, stagger: 0.1 }, "-=0.6")
        .to(".lg-toc-item", {
          opacity: 1, x: 0, duration: 0.6, stagger: 0.04,
        }, "-=0.7");

      gsap.to("#lg-progress", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          trigger: rootRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.4,
        },
      });

      gsap.utils.toArray<HTMLElement>(".lg-section").forEach((sec) => {
        gsap.fromTo(
          sec.querySelector(".lg-sec-head"),
          { opacity: 0, y: 34 },
          {
            opacity: 1, y: 0, duration: 0.9, ease: "expo.out",
            scrollTrigger: {
              trigger: sec, start: "top 85%",
              toggleActions: "play none none reverse",
            },
          },
        );

        gsap.fromTo(
          sec.querySelector(".lg-sec-num"),
          { opacity: 0, scale: 0.6 },
          {
            opacity: 1, scale: 1, duration: 0.7, ease: "back.out(2)",
            scrollTrigger: {
              trigger: sec, start: "top 85%",
              toggleActions: "play none none reverse",
            },
          },
        );

        gsap.fromTo(
          sec.querySelector(".lg-sec-body"),
          { opacity: 0, y: 24 },
          {
            opacity: 1, y: 0, duration: 1, ease: "power3.out", delay: 0.12,
            scrollTrigger: {
              trigger: sec, start: "top 82%",
              toggleActions: "play none none reverse",
            },
          },
        );

        ScrollTrigger.create({
          trigger: sec,
          start: "top 30%",
          end: "bottom 30%",
          onToggle: (self) => {
            if (self.isActive) setActive(sec.id);
          },
        });
      });

      gsap.utils.toArray<HTMLElement>(".lg-mag").forEach((el) => {
        el.addEventListener("mousemove", (e) => {
          const r = el.getBoundingClientRect();
          gsap.to(el, {
            x: (e.clientX - r.left - r.width / 2) * 0.12,
            y: (e.clientY - r.top - r.height / 2) * 0.12,
            duration: 0.35, ease: "power3.out",
          });
        });
        el.addEventListener("mouseleave", () =>
          gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1,0.4)" }),
        );
      });

      gsap.fromTo(
        "#lg-footer",
        { opacity: 0, y: 40 },
        {
          opacity: 1, y: 0, duration: 1, ease: "expo.out",
          scrollTrigger: { trigger: "#lg-footer", start: "top 92%" },
        },
      );
    }, rootRef);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [sections]);

  useEffect(() => {
    const el = document.querySelector<HTMLElement>(`[data-toc="${active}"]`);
    const marker = document.getElementById("lg-toc-marker");
    if (!el || !marker) return;

    gsap.to(marker, {
      y: el.offsetTop,
      height: el.offsetHeight,
      duration: 0.5,
      ease: "power3.out",
    });
  }, [active]);

  const jump = (id: string) => {
    gsap.to(window, {
      scrollTo: { y: `#${id}`, offsetY: 120, autoKill: true },
      duration: 1,
      ease: "power3.inOut",
    });
  };

  const chars = (text: string) =>
    text.split("").map((ch, i) => (
      <span
        key={i}
        className="lg-title-char inline-block will-change-transform"
        style={{ transformStyle: "preserve-3d" }}
      >
        {ch === " " ? "\u00A0" : ch}
      </span>
    ));

  return (
    <div ref={rootRef} className="relative min-h-screen w-full bg-[#050409] font-sans">
      <LegalBackdrop />

      <div
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 30%, transparent 0%, rgba(5,4,9,0.75) 65%, rgba(5,4,9,0.96) 100%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 z-[2] opacity-[0.045] mix-blend-soft-light"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="fixed left-0 right-0 top-0 z-50 h-[2px] bg-white/[0.04]">
        <span
          id="lg-progress"
          className="block h-full origin-left scale-x-0 bg-gradient-to-r from-violet-500 via-sky-400 to-cyan-300"
          style={{ boxShadow: "0 0 12px rgba(139,92,246,0.6)" }}
        />
      </div>

      <SiteNav />

      <main className="relative z-10 mx-auto max-w-6xl px-7 pb-32 pt-40 sm:px-12">
        <header className="mb-20">
          <span className="lg-eyebrow mb-5 inline-flex translate-y-5 items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/[0.06] px-4 py-1.5 opacity-0 backdrop-blur-md">
            <span
              className="h-1.5 w-1.5 rounded-full bg-violet-400"
              style={{ boxShadow: "0 0 8px rgba(167,139,250,0.9)" }}
            />
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-violet-300">
              {eyebrow}
            </span>
          </span>

          <h1
            className={`${anton.className} flex flex-wrap text-[clamp(2.4rem,7vw,5.5rem)] uppercase leading-[1.02] tracking-[-0.02em] text-[#f4f0ff]`}
            style={{ perspective: "900px" }}
          >
            {title.split(" ").map((word, wi) => (
              <span key={wi} className="mr-[0.25em] flex">
                {chars(word)}
              </span>
            ))}
          </h1>

          <span className="lg-rule mt-7 block h-px w-full origin-left bg-gradient-to-r from-violet-400/60 via-violet-500/20 to-transparent" />

          <p className="lg-head-fade mt-7 text-[11px] font-medium uppercase tracking-[0.18em] text-violet-400/40 opacity-0">
            Last updated · {updated}
          </p>

          <div className="lg-head-fade mt-7 max-w-[66ch] text-[15px] leading-[1.85] text-violet-200/55 opacity-0">
            {intro}
          </div>
        </header>

        <div className="flex flex-col gap-14 lg:flex-row lg:gap-20">
          <nav className="lg:sticky lg:top-32 lg:h-fit lg:w-60 lg:shrink-0">
            <span className="mb-5 block text-[10px] font-semibold uppercase tracking-[0.24em] text-violet-300/40">
              Contents
            </span>

            <div className="relative border-l border-white/[0.07]">
              <span
                id="lg-toc-marker"
                className="absolute left-[-1px] top-0 w-[2px] rounded-full bg-gradient-to-b from-violet-400 to-cyan-300"
                style={{ boxShadow: "0 0 10px rgba(139,92,246,0.7)", height: 0 }}
              />

              <ul>
                {sections.map((s, i) => (
                  <li key={s.id}>
                    {createElement(
                      "button",
                      {
                        type: "button",
                        "data-toc": s.id,
                        onClick: () => jump(s.id),
                        className: `lg-toc-item block w-full py-2 pl-5 pr-2 text-left text-[12.5px] leading-snug transition-colors duration-300 ${
                          active === s.id
                            ? "text-violet-100"
                            : "text-violet-300/35 hover:text-violet-200/70"
                        }`,
                      },
                      <span
                        key="n"
                        className={`mr-2.5 tabular-nums transition-colors duration-300 ${
                          active === s.id ? "text-cyan-300/70" : "text-violet-400/30"
                        }`}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>,
                      s.title,
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <article className="min-w-0 flex-1 space-y-20">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="lg-section scroll-mt-32">
                <div className="lg-sec-head mb-5 flex items-baseline gap-4">
                  <span
                    className={`${anton.className} lg-sec-num shrink-0 bg-gradient-to-br from-violet-400 to-cyan-300 bg-clip-text text-[15px] tabular-nums leading-none text-transparent`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  <h2 className="text-[1.2rem] font-bold tracking-[-0.01em] text-[#f4f0ff]">
                    {s.title}
                  </h2>
                </div>

                <div className="lg-sec-body legal-body max-w-[66ch] space-y-4 border-l border-white/[0.06] pl-6 text-[14.5px] leading-[1.9] text-violet-200/55">
                  {s.body}
                </div>
              </section>
            ))}
          </article>
        </div>

        <footer
          id="lg-footer"
          className="mt-28 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-8 backdrop-blur-xl sm:p-10"
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[13px] font-semibold text-[#f4f0ff]">
                Questions about this document?
              </p>
              <p className="mt-1.5 text-[12.5px] text-violet-300/40">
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
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/terms"
                className="lg-mag rounded-full border border-violet-500/20 bg-violet-500/[0.06] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-200/60 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100"
              >
                Terms
              </Link>
              <Link
                href="/privacy"
                className="lg-mag rounded-full border border-violet-500/20 bg-violet-500/[0.06] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-200/60 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100"
              >
                Privacy
              </Link>
              <Link
                href="/"
                className="lg-mag rounded-full border border-violet-500/20 bg-violet-500/[0.06] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-200/60 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100"
              >
                Home
              </Link>
            </div>
          </div>
        </footer>

        <p className="mt-16 text-center text-[11px] tracking-[0.2em] text-violet-400/25">
          © 2026 MINDMAP AI
        </p>
      </main>

      <style>{`
        .legal-body strong { color: rgba(244,240,255,0.92); font-weight: 600; }
        .legal-body a { color: rgba(167,139,250,0.85); text-decoration: underline; text-underline-offset: 3px; transition: color .2s; }
        .legal-body a:hover { color: rgba(196,181,253,1); }
        .legal-body ul { list-style: none; padding-left: 0; }
        .legal-body li { position: relative; padding-left: 1.25rem; }
        .legal-body li::before {
          content: "";
          position: absolute;
          left: 0; top: 0.78em;
          width: 4px; height: 4px;
          border-radius: 9999px;
          background: linear-gradient(135deg, #a78bfa, #22d3ee);
          box-shadow: 0 0 6px rgba(139,92,246,0.5);
        }
        .legal-placeholder {
          display: inline-block;
          border-radius: 5px;
          padding: 1px 6px;
          background: rgba(234,179,8,0.08);
          border: 1px dashed rgba(234,179,8,0.35);
          color: rgba(253,224,71,0.85);
          font-size: 0.9em;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}