"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { masteryColor } from "./Mastery";
import { masteryLabel, type Mastery } from "./mock-data";
import {
  CONCEPTS,
  DEMO_PAGE,
  HERO_CAPTION,
  HERO_HEADLINE,
  HERO_SUBLINE,
  LINKS,
  SENTENCES,
  STEPS,
  conceptById,
  discRadius,
  neighbours,
  sentenceOf,
  type ConceptId,
} from "./erasure-data";

type Box = { x: number; y: number; w: number; h: number };
type Geo = { paths: { a: ConceptId; b: ConceptId; d: string }[]; hits: Record<string, Box> };

const r1 = (n: number) => Math.round(n * 10) / 10;
const names = (ids: ConceptId[]) => {
  const l = ids.map((i) => conceptById(i).label);
  return l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`;
};

/** Square box the disc is drawn in: dot, ring gap, ring and a paper-coloured casing. */
const discBox = (id: ConceptId) => (discRadius(id) + 4.5) * 2;

/** Disc sized by link count, with a mastery ring; shape carries the state, colour only repeats it. */
function Disc({ id, mastery }: { id: ConceptId; mastery: Mastery }) {
  const r = discRadius(id);
  const ring = r + 2.5;
  const s = discBox(id);
  const c = s / 2;
  const col = masteryColor[mastery];
  return (
    <svg data-disc={id} className="er-disc" width={s} height={s} viewBox={`0 0 ${s} ${s}`} aria-hidden="true">
      <circle cx={c} cy={c} r={r + 4} fill="var(--rd-surface)" />
      {mastery === "mastered" && <circle cx={c} cy={c} r={ring} fill="none" stroke={col} strokeWidth="1.5" />}
      {mastery === "review" && <circle cx={c} cy={c} r={ring} fill="none" stroke={col} strokeWidth="1.5" strokeDasharray="2.4 2" />}
      {mastery === "learning" && (
        <path d={`M${c} ${c - ring} A${ring} ${ring} 0 0 0 ${c} ${c + ring}`} fill="none" stroke={col} strokeWidth="1.5" />
      )}
      <circle cx={c} cy={c} r={r} fill="var(--rd-ink)" />
    </svg>
  );
}

/** Legend glyphs reuse the disc drawing at fixed sizes. */
function RingGlyph({ mastery }: { mastery: Mastery }) {
  const col = masteryColor[mastery];
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
      {mastery === "mastered" && <circle cx="10" cy="10" r="7.5" fill="none" stroke={col} strokeWidth="1.5" />}
      {mastery === "review" && <circle cx="10" cy="10" r="7.5" fill="none" stroke={col} strokeWidth="1.5" strokeDasharray="2.4 2" />}
      {mastery === "learning" && <path d="M10 2.5 A7.5 7.5 0 0 0 10 17.5" fill="none" stroke={col} strokeWidth="1.5" />}
      <circle cx="10" cy="10" r="4.5" fill="var(--rd-ink)" />
    </svg>
  );
}

function Legend({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <p className="text-sm text-rd-faint">Legend for this demo page</p>
      <dl className="mt-2 space-y-2 text-[0.9375rem] leading-snug text-rd-soft">
        <div className="flex items-center gap-2.5">
          <dt className="flex shrink-0 items-center gap-1" aria-hidden="true">
            <svg width="30" height="20" viewBox="0 0 30 20"><circle cx="5" cy="10" r="3" fill="var(--rd-ink)" /><circle cx="20" cy="10" r="7.5" fill="var(--rd-ink)" /></svg>
          </dt>
          <dd>Dot size: how many concepts it links to</dd>
        </div>
        <div className="flex items-start gap-2.5">
          <dt className="sr-only">Ring</dt>
          <dd>
            Ring: how well you know it
            <ul className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
              {(["mastered", "learning", "review", "new"] as const).map((m) => (
                <li key={m} className="flex items-center gap-1.5"><RingGlyph mastery={m} />{masteryLabel[m]}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </div>
  );
}

/** Covered words: each word carries its own bar, so no measuring is needed and no-JS shows the same page. */
function Run({ text, s }: { text: string; s: number }) {
  // Punctuation right after a kept phrase joins the next word under one bar (", with"),
  // so no sliver of a bar sticks to the yellow phrase. (The demo text never ends a sentence on a phrase.)
  const lead = text.match(/^[,.:;]\s+\S+/)?.[0];
  const rest = lead ? text.slice(lead.length) : text;
  const tokens = rest.split(/(\s+)/).filter((t) => t !== "");
  return (
    <>
      {lead && (
        <span className="er-w whitespace-nowrap" data-s={s}>
          {lead}
          <span aria-hidden="true" className="er-bar" />
        </span>
      )}
      {tokens.map((tok, i) =>
        /^\s+$/.test(tok) ? (
          " "
        ) : (
          <span key={i} className="er-w" data-s={s}>
            {tok}
            <span aria-hidden="true" className="er-bar" />
          </span>
        ),
      )}
    </>
  );
}

/** Quadratic link from a to b, bowed to the side that crosses fewer other phrases. */
function curve(a: { x: number; y: number }, b: { x: number; y: number }, avoid: Box[]) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const sameLine = Math.abs(dy) < 8;
  const bow = sameLine ? 26 + dist * 0.08 : Math.min(44, Math.max(14, dist * 0.14));
  const nx = sameLine ? 0 : -dy / dist;
  const ny = sameLine ? -1 : dx / dist;
  const score = (cx: number, cy: number) => {
    let hits = 0;
    for (let t = 0.1; t < 0.95; t += 0.05) {
      const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x;
      const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y;
      for (const r of avoid) if (x > r.x - 4 && x < r.x + r.w + 4 && y > r.y - 4 && y < r.y + r.h + 4) hits++;
    }
    return hits;
  };
  const c1 = { x: mx + nx * bow, y: my + ny * bow };
  const c2 = { x: mx - nx * bow, y: my - ny * bow };
  const c = score(c2.x, c2.y) < score(c1.x, c1.y) ? c2 : c1;
  return `M${r1(a.x)} ${r1(a.y)}Q${r1(c.x)} ${r1(c.y)} ${r1(b.x)} ${r1(b.y)}`;
}

/**
 * Landing hero, "Erasure": a demo lecture page where everything but six key phrases is set
 * aside under ink bars, and cased lines join the phrases, so the page becomes its own map.
 * Stage 1: the finished frame only (also the no-JS and reduced-motion state). No motion code.
 */
export function HeroErasure() {
  const page = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [selected, setSelected] = useState<ConceptId | null>(null);

  /** Measure, don't hard-code: every point comes from the rendered page, so RTL and reflow just work. */
  const measure = useCallback(() => {
    const el = page.current;
    if (!el) return;
    const o = el.getBoundingClientRect();
    const rel = (r: DOMRect): Box => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
    const centre: Record<string, { x: number; y: number }> = {};
    const chips: Record<string, Box> = {};
    const hits: Record<string, Box> = {};
    for (const c of CONCEPTS) {
      const disc = el.querySelector(`[data-disc="${c.id}"]`);
      const chip = el.querySelector(`[data-chip="${c.id}"]`);
      if (!disc || !chip) return;
      const d = rel(disc.getBoundingClientRect());
      const k = rel(chip.getBoundingClientRect());
      centre[c.id] = { x: d.x + d.w / 2, y: d.y + d.h / 2 };
      chips[c.id] = k;
      const x0 = Math.min(d.x, k.x);
      const x1 = Math.max(d.x + d.w, k.x + k.w);
      const cy = k.y + k.h / 2;
      hits[c.id] = { x: x0 - 2, y: cy - 22, w: x1 - x0 + 4, h: 44 };
    }
    const paths = LINKS.map(([a, b]) => ({
      a,
      b,
      d: curve(centre[a], centre[b], CONCEPTS.filter((c) => c.id !== a && c.id !== b).map((c) => chips[c.id])),
    }));
    setGeo({ paths, hits });
  }, []);

  useEffect(() => {
    const el = page.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    const mo = new MutationObserver(() => measure());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
    document.fonts?.ready.then(() => measure());
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [measure]);

  const sel = selected ? conceptById(selected) : null;
  const near = selected ? neighbours(selected) : [];
  const live = sel
    ? `Selected: ${sel.label}, ${masteryLabel[sel.mastery].toLowerCase()}, page ${DEMO_PAGE.page}, linked to ${names(near)}. Its sentence is shown.`
    : "";

  return (
    <>
      <a
        href="#how"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:z-50 focus:mt-1 focus:rounded-md focus:bg-rd-surface focus:px-4 focus:py-2"
      >
        Skip the demo
      </a>
      <section aria-labelledby="hero-h" className="er-story" data-step="4">
        <div className="er-stage bg-rd-surface">
          <div className="mx-auto grid max-w-[1200px] px-5 pb-3 pt-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_16.5rem] lg:gap-x-16 lg:pb-12 lg:pt-10">
            <h1
              id="hero-h"
              className="max-w-[16ch] font-rd-serif text-[clamp(2rem,min(1rem+6vw,10svh),5.5rem)] font-normal italic leading-[1.02] tracking-[-0.02em] text-balance"
            >
              {HERO_HEADLINE}
            </h1>
            <p className="mt-5 hidden max-w-[36rem] text-[1.0625rem] leading-[1.6] text-rd-soft lg:block">{HERO_SUBLINE}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 lg:mt-6">
              <Button asChild variant="ink" size="lg" className="h-12 w-full rounded-full px-7 text-base sm:w-auto">
                <Link href="/register">Map your first PDF</Link>
              </Button>
              <Link
                href="/preview/map"
                className="hidden py-2 text-rd-ink underline decoration-rd-faint decoration-1 underline-offset-[5px] hover:decoration-rd-cobalt hover:decoration-2 sm:inline-block"
              >
                See the map screen
              </Link>
            </div>

            <article aria-label="Demo page" className="mt-5 lg:mt-10">
              <p className="text-sm leading-snug text-rd-faint">{HERO_CAPTION}</p>
              <div ref={page} className="er-page relative isolate mt-3 lg:mt-4">
                <p className="text-sm text-rd-faint">
                  {DEMO_PAGE.lecture}, page {DEMO_PAGE.page}
                </p>
                <h2 dir="auto" className="mt-0.5 font-rd-serif text-[1.3rem] font-medium leading-tight lg:text-[1.6rem]">
                  {DEMO_PAGE.title}
                </h2>
                <p dir="auto" className="er-text mt-2 max-w-[34em] font-rd-serif lg:mt-3" data-lift={selected ? sentenceOf[selected] : undefined}>
                  {SENTENCES.map((sentence, s) => (
                    <Fragment key={s}>
                      {s > 0 && " "}
                      {sentence.map((seg, i) =>
                        typeof seg === "string" ? (
                          <Fragment key={i}>
                            {i > 0 && !/^[,.:;]/.test(seg) && " "}
                            <Run text={seg} s={s} />
                          </Fragment>
                        ) : (
                          <Fragment key={i}>
                            {i > 0 && " "}
                            <span className="er-kp" style={{ "--er-pad": `${discBox(seg.c) + 3}px` } as React.CSSProperties}>
                              <span aria-hidden="true" data-chip={seg.c} className="er-mark" />
                              <span className="er-kt">{seg.text}</span>
                              <Disc id={seg.c} mastery={conceptById(seg.c).mastery} />
                            </span>
                          </Fragment>
                        ),
                      )}
                    </Fragment>
                  ))}
                </p>

                {geo && (
                  <>
                    <svg aria-hidden="true" className="er-lines">
                      {geo.paths.map((p) => {
                        const on = selected ? (p.a === selected || p.b === selected ? "is-on" : "is-dim") : "";
                        return <path key={`c-${p.a}-${p.b}`} className={`er-case ${on}`} d={p.d} />;
                      })}
                      {geo.paths.map((p) => {
                        const on = selected ? (p.a === selected || p.b === selected ? "is-on" : "is-dim") : "";
                        return <path key={`k-${p.a}-${p.b}`} className={`er-core ${on}`} d={p.d} />;
                      })}
                    </svg>
                    <div role="group" aria-label="Concepts on this demo page" onKeyDown={(e) => e.key === "Escape" && setSelected(null)}>
                      {CONCEPTS.map((c) => {
                        const h = geo.hits[c.id];
                        return (
                          <button
                            key={c.id}
                            type="button"
                            aria-pressed={selected === c.id}
                            aria-label={`${c.label}, ${masteryLabel[c.mastery].toLowerCase()}, page ${DEMO_PAGE.page}, linked to ${names(neighbours(c.id))}`}
                            className="er-hit"
                            style={{ left: h.x, top: h.y, width: h.w, height: h.h }}
                            onClick={() => setSelected((cur) => (cur === c.id ? null : c.id))}
                          />
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </article>

            <aside aria-label="How the demo works" className="mt-5 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:mt-0 lg:self-end">
              <ol className="er-steps text-[0.9375rem] leading-snug text-rd-soft" aria-label="Demo steps">
                {STEPS.map((s, i) => (
                  <li key={s} className="er-step" data-n={i + 1} aria-current={i === STEPS.length - 1 ? "step" : undefined}>
                    <span className="er-step-n">Step {i + 1} of {STEPS.length}: </span>
                    {s}
                  </li>
                ))}
              </ol>
              <p aria-live="polite" className="mt-2 min-h-[1.5em] text-sm leading-snug text-rd-soft lg:mt-4">
                {live || (geo ? "Tap a phrase to show its sentence." : "")}
              </p>
              <Legend className="mt-8 hidden lg:block" />
            </aside>
          </div>
        </div>
      </section>

      {/* The linear equivalent of the page map: every concept, its state and its links, as text. */}
      <section aria-labelledby="concepts-h" className="mx-auto max-w-[1200px] px-5 pb-16 pt-8 sm:px-8 lg:pb-20 lg:pt-10">
        <p className="mb-8 max-w-[36rem] text-[1.0625rem] leading-[1.6] text-rd-soft lg:hidden">{HERO_SUBLINE}</p>
        <h2 id="concepts-h" className="font-rd-serif text-[1.35rem] font-medium leading-tight">
          The six concepts on this demo page
        </h2>
        <ul className="mt-4 grid gap-x-12 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {CONCEPTS.map((c) => (
            <li key={c.id}>
              <p dir="auto" className="font-rd-serif text-[1.125rem] italic leading-snug">{c.label}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-rd-soft">
                <RingGlyph mastery={c.mastery} />
                {masteryLabel[c.mastery]}, page {DEMO_PAGE.page}
              </p>
              <p className="mt-0.5 text-sm leading-snug text-rd-soft">Linked to {names(neighbours(c.id))}</p>
            </li>
          ))}
        </ul>
        <Legend className="mt-8 lg:hidden" />
      </section>
    </>
  );
}
