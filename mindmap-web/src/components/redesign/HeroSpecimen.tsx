"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const NODES = [
  { id: "facilitated", label: "Facilitated diffusion", x: 92, y: 66 },
  { id: "gradient", label: "Concentration gradient", x: 232, y: 44 },
  { id: "passive", label: "Passive transport", x: 160, y: 136, hub: true },
  { id: "channel", label: "Channel proteins", x: 70, y: 206 },
  { id: "atp", label: "ATP", x: 252, y: 206 },
] as const;

const EDGES: [string, string][] = [
  ["passive", "facilitated"], ["passive", "gradient"], ["facilitated", "channel"], ["passive", "atp"], ["gradient", "atp"],
];

const TERMS = ["facilitated", "channel", "gradient", "atp"] as const;

type Link = { id: string; d: string; x: number; y: number };

/**
 * The landing hero's one authored moment: terms on a lecture page get
 * highlighted, then inked lines carry them into the concept map.
 * Without JS or with reduced motion, the finished state is shown as-is.
 */
export function HeroSpecimen() {
  const root = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<Link[]>([]);
  const played = useRef(false);

  const measure = useCallback(() => {
    const box = root.current?.getBoundingClientRect();
    const page = root.current?.querySelector("article")?.getBoundingClientRect();
    if (!box || !page || !root.current) return;
    const next: Link[] = [];
    for (const id of TERMS) {
      const term = root.current.querySelector(`[data-term="${id}"]`)?.getBoundingClientRect();
      const node = root.current.querySelector(`[data-node="${id}"]`)?.getBoundingClientRect();
      if (!term || !node) continue;
      const nx = node.left + node.width / 2 - box.left;
      const ny = node.top + node.height / 2 - box.top;
      const stacked = node.top > term.bottom + 40;
      // Lines leave from the page edge so they never cross the text.
      const sx = stacked ? term.left + term.width / 2 - box.left : page.right - box.left;
      const sy = stacked ? term.bottom - box.top : term.top + term.height / 2 - box.top;
      const d = stacked
        ? `M${sx},${sy} C${sx},${(sy + ny) / 2} ${nx},${(sy + ny) / 2} ${nx},${ny}`
        : `M${sx},${sy} C${(sx + nx) / 2},${sy} ${(sx + nx) / 2},${ny} ${nx},${ny}`;
      next.push({ id, d, x: sx, y: sy });
    }
    setLinks(next);
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(() => measure());
    if (root.current) ro.observe(root.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  useGSAP(
    () => {
      if (played.current || links.length === 0) return;
      played.current = true;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .from(".hs-mark", { backgroundSize: "0% 100%", duration: 0.7, stagger: 0.18, ease: "power2.inOut" })
          .from(".hs-link", { strokeDashoffset: 1, duration: 0.9, stagger: 0.12 }, "-=0.2")
          .from(".hs-node", { scale: 0.4, opacity: 0, transformOrigin: "50% 50%", duration: 0.6, stagger: 0.06 }, "-=0.7");
      });
    },
    { scope: root, dependencies: [links.length] },
  );

  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

  return (
    <div ref={root} className="relative grid items-center gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
      <article
        aria-label="Sample lecture page with highlighted concepts"
        className="relative z-10 rounded-[14px] bg-rd-surface p-6 sm:p-8"
        style={{ boxShadow: "var(--rd-shadow)" }}
      >
        <p className="text-sm text-rd-faint">BIO 201, Lecture 7.pdf, page 12</p>
        <h2 className="mt-3 font-rd-serif text-[1.45rem] font-medium leading-snug text-rd-ink">Moving across the membrane</h2>
        <p className="mt-3 text-[1rem] leading-[1.7] text-rd-soft">
          Some molecules cannot cross the phospholipid bilayer on their own. In{" "}
          <span data-term="facilitated" className="rd-mark hs-mark">facilitated diffusion</span> they pass through{" "}
          <span data-term="channel" className="rd-mark hs-mark">channel proteins</span>, still moving down their{" "}
          <span data-term="gradient" className="rd-mark hs-mark">concentration gradient</span>, so the cell spends no{" "}
          <span data-term="atp" className="rd-mark hs-mark">ATP</span>. Pumping against the gradient is a different
          story: that is active transport.
        </p>
      </article>

      <figure className="relative z-10 mx-auto w-full max-w-[420px]">
        <svg viewBox="-10 0 340 250" className="w-full overflow-visible" role="img" aria-labelledby="hs-cap">
          {EDGES.map(([a, b]) => (
            <line
              key={a + b}
              x1={byId[a].x}
              y1={byId[a].y}
              x2={byId[b].x}
              y2={byId[b].y}
              stroke="var(--rd-line)"
              strokeWidth="1.5"
            />
          ))}
          {NODES.map((n) => (
            <g key={n.id} className="hs-node">
              <circle
                data-node={n.id}
                cx={n.x}
                cy={n.y}
                r={"hub" in n ? 13 : 9}
                fill={"hub" in n ? "var(--rd-ink)" : "var(--rd-surface)"}
                stroke="var(--rd-ink)"
                strokeWidth="2"
              />
              <text
                x={n.x}
                y={n.y + ("hub" in n ? 30 : 25)}
                textAnchor="middle"
                fontSize="14"
                fill="var(--rd-ink)"
                style={{ fontFamily: "var(--font-rd-sans)" }}
              >
                {n.label}
              </text>
            </g>
          ))}
        </svg>
        <figcaption id="hs-cap" className="sr-only">
          The four highlighted terms become concepts linked to Passive transport.
        </figcaption>
      </figure>

      <svg className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full overflow-visible sm:block" aria-hidden="true">
        {links.map((l) => (
          <path
            key={l.id}
            className="hs-link"
            d={l.d}
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset="0"
            fill="none"
            stroke="var(--rd-cobalt)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        ))}
        {links.map((l) => (
          <circle key={l.id + "-dot"} className="hs-link-dot" cx={l.x} cy={l.y} r="3.5" fill="var(--rd-mark)" stroke="var(--rd-cobalt)" strokeWidth="1.5" />
        ))}
      </svg>
    </div>
  );
}
