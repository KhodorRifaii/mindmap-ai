"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

// Node order top-to-bottom follows the order the terms appear on the page,
// so the inked links never cross each other on their way in.
const NODES = [
  { id: "facilitated", label: "Facilitated diffusion", x: 96, y: 46, place: "above" },
  { id: "channel", label: "Channel proteins", x: 244, y: 86, place: "above" },
  { id: "passive", label: "Passive transport", x: 156, y: 144, hub: true, place: "end" },
  { id: "gradient", label: "Concentration gradient", x: 100, y: 202, place: "above" },
  { id: "atp", label: "ATP", x: 244, y: 226, place: "below" },
] as const;

const EDGES: [string, string][] = [
  ["passive", "facilitated"], ["passive", "channel"], ["passive", "gradient"], ["passive", "atp"], ["facilitated", "channel"],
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
  const [hot, setHot] = useState<string | null>(null);
  // In RTL the page sits on the right, so the graph is mirrored to keep links short and uncrossed.
  const [rtl, setRtl] = useState(false);

  const measure = useCallback(() => {
    const box = root.current?.getBoundingClientRect();
    const page = root.current?.querySelector("article")?.getBoundingClientRect();
    if (!box || !page || !root.current) return;
    const isRtl = getComputedStyle(root.current).direction === "rtl";
    setRtl(isRtl);
    // Node centres come from the SVG's own coordinates, so a node that is
    // mid-animation (scaled by GSAP) still yields its resting position.
    const fig = root.current.querySelector("figure");
    const ctm = fig?.querySelector("svg")?.getScreenCTM();
    if (!fig || !ctm) return;
    const figBox = fig.getBoundingClientRect();
    const next: Link[] = [];
    for (const id of TERMS) {
      const term = root.current.querySelector(`[data-term="${id}"]`)?.getBoundingClientRect();
      const circle = root.current.querySelector<SVGCircleElement>(`[data-node="${id}"]`);
      if (!term || !circle) continue;
      const centre = new DOMPoint(circle.cx.baseVal.value, circle.cy.baseVal.value).matrixTransform(ctm);
      const nx = centre.x - box.left;
      const ny = centre.y - box.top;
      const stacked = centre.y > term.bottom + 48;
      let sx: number, sy: number, d: string;
      if (stacked) {
        // Stacked (phones): the page and the map form one card. Links leave the seam
        // in reading order, run down the trailing gutter inside the map, then turn
        // into their node. The first term takes the innermost lane, so no two cross.
        const lane = TERMS.indexOf(id);
        const r = 12;
        const edge = (isRtl ? figBox.left : figBox.right) - box.left;
        const inward = isRtl ? 1 : -1;
        sx = edge + inward * (8 + (TERMS.length - 1 - lane) * 9);
        sy = page.bottom - box.top;
        d = `M${sx},${sy} L${sx},${ny - r} Q${sx},${ny} ${sx + inward * r},${ny} L${nx},${ny}`;
      } else {
        // Side by side: lines leave from the page edge so they never cross the text.
        sx = (isRtl ? page.left : page.right) - box.left;
        sy = term.top + term.height / 2 - box.top;
        d = `M${sx},${sy} C${(sx + nx) / 2},${sy} ${(sx + nx) / 2},${ny} ${nx},${ny}`;
      }
      next.push({ id, d, x: sx, y: sy });
    }
    setLinks(next);
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(() => measure());
    if (root.current) ro.observe(root.current);
    // A language switch can flip dir without any resize.
    const mo = new MutationObserver(() => measure());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
    document.fonts?.ready.then(measure);
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [measure]);

  // Mirroring moves the nodes, so measure again once they have re-rendered.
  useEffect(() => {
    measure();
  }, [rtl, measure]);

  useGSAP(
    () => {
      if (links.length === 0) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // CSS holds the start state until here (see .hs-root in globals.css), so
        // the finished hero never flashes before the timeline. fromTo renders its
        // start values at once; only then is the CSS gate released.
        const tl = gsap
          .timeline({ delay: 0.45, defaults: { ease: "expo.out" } })
          .fromTo(".hs-mark", { backgroundSize: "0% 100%" }, { backgroundSize: "100% 100%", duration: 0.5, stagger: 0.12, ease: "power2.inOut" })
          .fromTo(".hs-link", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, stagger: 0.08 }, "-=0.15")
          .fromTo(".hs-link-dot", { opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.3, stagger: 0.08 }, "<")
          .fromTo(".hs-node", { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.55, stagger: 0.05, ease: "back.out(1.8)" }, "<0.25");
        root.current?.setAttribute("data-played", "");
        return () => tl.kill();
      });
      // Release the gate either way; under reduced motion the finished state shows as-is.
      root.current?.setAttribute("data-played", "");
    },
    { scope: root, dependencies: [links.length] },
  );

  const nodes = NODES.map((n) => ({ ...n, x: rtl ? 320 - n.x : n.x }));
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  // Pointing at a term or a node lights up the same concept on both sides.
  const hover = (id: string) => ({ onPointerEnter: () => setHot(id), onPointerLeave: () => setHot(null) });

  return (
    <div ref={root} className="hs-root relative grid items-center rounded-[14px] shadow-[var(--rd-shadow)] lg:rounded-none lg:shadow-none lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-12">
      <div className="relative z-10">
      <span aria-hidden="true" className="absolute inset-0 hidden translate-x-3 translate-y-3 rotate-[2.5deg] lg:block rounded-[14px] border border-rd-line bg-rd-surface" />
      <span aria-hidden="true" className="absolute inset-0 hidden -translate-x-1 translate-y-1.5 -rotate-[1.5deg] lg:block rounded-[14px] border border-rd-line bg-rd-surface" />
      <article
        aria-label="Sample lecture page with highlighted concepts"
        className="relative rounded-t-[14px] border border-b-0 border-rd-line bg-rd-surface p-6 sm:p-8 lg:rounded-[14px] lg:border-0 lg:shadow-[var(--rd-shadow-lift)]"
      >
        <p className="text-sm text-rd-faint">BIO 201, Lecture 7.pdf, page 12</p>
        <p className="mt-3 font-rd-serif text-[1.45rem] font-medium leading-snug text-rd-ink">Moving across the membrane</p>
        <p className="mt-3 text-[1rem] leading-[1.7] text-rd-soft">
          Some molecules cannot cross the phospholipid bilayer on their own. In{" "}
          <span data-term="facilitated" {...hover("facilitated")} className={`rd-mark hs-mark transition-shadow ${hot === "facilitated" ? "shadow-[0_0_0_2px_var(--rd-cobalt)]" : ""}`}>facilitated diffusion</span> they pass through{" "}
          <span data-term="channel" {...hover("channel")} className={`rd-mark hs-mark transition-shadow ${hot === "channel" ? "shadow-[0_0_0_2px_var(--rd-cobalt)]" : ""}`}>channel proteins</span>, still moving down their{" "}
          <span data-term="gradient" {...hover("gradient")} className={`rd-mark hs-mark transition-shadow ${hot === "gradient" ? "shadow-[0_0_0_2px_var(--rd-cobalt)]" : ""}`}>concentration gradient</span>, so the cell spends no{" "}
          <span data-term="atp" {...hover("atp")} className={`rd-mark hs-mark transition-shadow ${hot === "atp" ? "shadow-[0_0_0_2px_var(--rd-cobalt)]" : ""}`}>ATP</span>. Pumping against the gradient is a different
          story: that is active transport.
        </p>
      </article>
      </div>

      <figure className="rd-canvas relative z-10 w-full rounded-b-[14px] border border-rd-line p-3 sm:p-4 lg:mx-auto lg:max-w-[460px] lg:rounded-[16px]">
        <svg viewBox="-12 0 344 262" direction="ltr" className="w-full overflow-visible" role="img" aria-labelledby="hs-cap">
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
          {nodes.map((n) => (
            <g key={n.id} className="hs-node" {...hover(n.id)}>
            <g opacity={hot && hot !== n.id && hot !== "passive" && n.id !== "passive" ? 0.45 : 1} style={{ transition: "opacity 200ms ease" }}>
              <circle
                data-node={n.id}
                cx={n.x}
                cy={n.y}
                r={"hub" in n ? 13 : 9}
                fill={"hub" in n ? "var(--rd-ink)" : hot === n.id ? "var(--rd-mark)" : "var(--rd-surface)"}
                stroke="var(--rd-ink)"
                strokeWidth="2"
              />
              <text
                x={n.place === "end" ? n.x + (rtl ? -22 : 22) : n.x}
                y={n.place === "above" ? n.y - 18 : n.place === "below" ? n.y + 28 : n.y + 5}
                textAnchor={n.place === "end" ? (rtl ? "end" : "start") : "middle"}
                fontSize="15"
                className="hs-label"
                fontWeight={"hub" in n ? 700 : 400}
                fill="var(--rd-ink)"
                stroke="var(--rd-sunk)"
                strokeWidth="5"
                strokeLinejoin="round"
                paintOrder="stroke"
                style={{ fontFamily: "var(--font-rd-sans)" }}
              >
                {n.label}
              </text>
            </g>
            </g>
          ))}
        </svg>
        <figcaption id="hs-cap" className="sr-only">
          The four highlighted terms become concepts linked to Passive transport.
        </figcaption>
      </figure>

      <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible" aria-hidden="true">
        {links.map((l) => (
          <path
            key={l.id}
            className="hs-link"
            d={l.d}
            opacity={hot && hot !== l.id ? 0.25 : 1}
            style={{ transition: "opacity 200ms ease" }}
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset="0"
            fill="none"
            stroke="var(--rd-cobalt)"
            strokeWidth={hot === l.id ? 2.5 : 1.5}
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
