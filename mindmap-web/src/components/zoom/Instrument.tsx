"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import type { TextModel } from "./extract";
import { C, layoutModel, markerPath, rotatePoint, visibleLabels, type Layout } from "./geometry";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type Motion = { reduced: boolean; paused: boolean; lite: boolean };

type Props = {
  model: TextModel;
  selected: number | null;
  current: number;
  motion: Motion;
  /** words fly into the dial from this screen rect when a new model arrives (drop or sample) */
  launchFrom: DOMRect | null;
  onSelect: (id: number | null) => void;
  onScrub: (sentence: number) => void;
  onInteract: () => void;
  groupLabel: (g: number) => string;
};

/** Intro timing (s): rings draw, ticks sweep, dots spring, chords draw, arcs settle. */
const T = { ring: 0.0, ringStep: 0.12, tick: 0.25, tickSpan: 1.1, dot: 1.05, dotStep: 0.07, chord: 1.6, chordStep: 0.03, band: 1.7, label: 2.3 };

function normDelta(d: number) {
  return ((((d + 180) % 360) + 360) % 360) - 180;
}

export function Instrument({ model, selected, current, motion, launchFrom, onSelect, onScrub, onInteract, groupLabel }: Props) {
  const layout: Layout = useMemo(() => layoutModel(model), [model]);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rotRef = useRef(0);
  const [settledRot, setSettledRot] = useState(0);
  const [size, setSize] = useState(560);
  const animated = !motion.reduced;
  const dir = layout.dir;


  // measure the dial so label placement matches the real size
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visible = useMemo(() => visibleLabels(model, layout, settledRot, size, selected), [model, layout, settledRot, size, selected]);

  // new model: reset rotation
  useIsoLayoutEffect(() => {
    rotRef.current = 0;
    setSettledRot(0);
    const els = rootRef.current?.querySelectorAll<HTMLElement>(".zm-rot");
    if (els) gsap.set(els, { rotation: 0 });
  }, [model.key]);

  const applyLabels = (rot: number) => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>("[data-label]").forEach((el) => {
      const d = layout.dots[Number(el.dataset.label)];
      if (!d) return;
      const p = rotatePoint(d.x, d.y, rot);
      el.style.setProperty("--x", (p.x / 10).toFixed(2));
      el.style.setProperty("--y", (p.y / 10).toFixed(2));
      el.dataset.side = p.x >= C ? "end" : "start";
    });
  };

  // rotate the dial so the current sentence sits under the needle
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = root.querySelectorAll<HTMLElement>(".zm-rot");
    const target0 = -dir * (layout.sentenceAngle[current] ?? 0);
    const target = rotRef.current + normDelta(target0 - rotRef.current);
    const done = () => {
      rotRef.current = target;
      setSettledRot(target);
    };
    if (!animated || Math.abs(target - rotRef.current) < 0.01) {
      gsap.killTweensOf(els);
      gsap.set(els, { rotation: target });
      applyLabels(target);
      done();
      return;
    }
    const proxy = { r: rotRef.current };
    const tw = gsap.to(proxy, {
      r: target,
      duration: 1.15,
      ease: "back.out(1.25)",
      onUpdate: () => {
        rotRef.current = proxy.r;
        gsap.set(els, { rotation: proxy.r });
        applyLabels(proxy.r);
      },
      onComplete: done,
    });
    return () => {
      tw.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, model.key, animated]);

  // drag to spin (horizontal), tilt toward the drag, magnetic dots, pointer tilt
  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;
    const live = animated && !motion.paused && !motion.lite;
    const tiltX = gsap.quickTo(stage, "rotationX", { duration: 0.6, ease: "power3.out" });
    const tiltY = gsap.quickTo(stage, "rotationY", { duration: 0.6, ease: "power3.out" });
    const dots = [...root.querySelectorAll<SVGGElement>("[data-dot]")];
    const movers = dots.map((g) => ({
      g,
      id: Number(g.dataset.dot),
      x: gsap.quickTo(g, "x", { duration: 0.45, ease: "power3.out" }),
      y: gsap.quickTo(g, "y", { duration: 0.45, ease: "power3.out" }),
    }));
    const labelMovers = new Map<number, { x: (v: number) => void; y: (v: number) => void }>();
    root.querySelectorAll<HTMLElement>("[data-label-inner]").forEach((el) => {
      labelMovers.set(Number(el.dataset.labelInner), {
        x: gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" }),
        y: gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" }),
      });
    });
    const finePointer = window.matchMedia("(pointer: fine)").matches;

    let drag: { id: number; x0: number; rot0: number; moved: boolean; lastX: number; lastT: number; v: number } | null = null;
    const els = () => root.querySelectorAll<HTMLElement>(".zm-rot");

    const resetMagnet = () => {
      movers.forEach((m) => {
        m.x(0);
        m.y(0);
        labelMovers.get(m.id)?.x(0);
        labelMovers.get(m.id)?.y(0);
      });
    };

    const onMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      if (drag && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x0;
        if (!drag.moved && Math.abs(dx) > 6) {
          drag.moved = true;
          onInteract();
          root.setPointerCapture(e.pointerId);
        }
        if (drag.moved) {
          const now = performance.now();
          drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
          drag.lastX = e.clientX;
          drag.lastT = now;
          const r = drag.rot0 + dx * (360 / (Math.PI * rect.width)) * 1.2;
          rotRef.current = r;
          gsap.killTweensOf(els());
          gsap.set(els(), { rotation: r });
          applyLabels(r);
          if (live) tiltY(gsap.utils.clamp(-9, 9, drag.v * 6));
        }
        return;
      }
      if (!live || !finePointer || e.pointerType !== "mouse") return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      tiltY(nx * 12);
      tiltX(-ny * 12);
      const scale = rect.width / 1000;
      const rot = rotRef.current;
      for (const m of movers) {
        const d = layout.dots[m.id];
        const p = rotatePoint(d.x, d.y, rot);
        const px = rect.left + p.x * scale;
        const py = rect.top + p.y * scale;
        const dx = e.clientX - px;
        const dy = e.clientY - py;
        const dist = Math.hypot(dx, dy);
        const f = dist < 72 ? (1 - dist / 72) * 0.32 : 0;
        const ox = gsap.utils.clamp(-9, 9, dx * f);
        const oy = gsap.utils.clamp(-9, 9, dy * f);
        // dots live in the rotated plane: undo the dial rotation for their own offset
        const a = (-rot * Math.PI) / 180;
        m.x((ox * Math.cos(a) - oy * Math.sin(a)) / scale);
        m.y((ox * Math.sin(a) + oy * Math.cos(a)) / scale);
        labelMovers.get(m.id)?.x(ox);
        labelMovers.get(m.id)?.y(oy);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x0: e.clientX, rot0: rotRef.current, moved: false, lastX: e.clientX, lastT: performance.now(), v: 0 };
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const wasDrag = drag.moved;
      const v = drag.v;
      drag = null;
      if (root.hasPointerCapture(e.pointerId)) root.releasePointerCapture(e.pointerId);
      tiltY(0);
      if (!wasDrag) return;
      // inertia, then snap to the nearest sentence under the needle
      const rect = root.getBoundingClientRect();
      const fling = animated ? v * 220 * (360 / (Math.PI * rect.width)) : 0;
      const projected = rotRef.current + fling;
      let best = current;
      let bestD = Infinity;
      for (let s = 0; s < layout.sentenceAngle.length; s++) {
        const want = -dir * layout.sentenceAngle[s];
        const dd = Math.abs(normDelta(want - projected));
        // prefer the current ring on ties
        const tie = model.sentences[s].part === model.sentences[current]?.part ? -0.01 : 0;
        if (dd + tie < bestD) {
          bestD = dd + tie;
          best = s;
        }
      }
      if (best === current) {
        // same sentence: settle back under the needle
        const target = rotRef.current + normDelta(-dir * layout.sentenceAngle[best] - rotRef.current);
        const proxy = { r: rotRef.current };
        gsap.to(proxy, {
          r: target,
          duration: animated ? 0.7 : 0,
          ease: "back.out(1.4)",
          onUpdate: () => {
            gsap.set(els(), { rotation: proxy.r });
            applyLabels(proxy.r);
          },
          onComplete: () => {
            rotRef.current = target;
            setSettledRot(target);
          },
        });
      } else onScrub(best);
    };
    const onLeave = () => {
      tiltX(0);
      tiltY(0);
      resetMagnet();
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    root.addEventListener("pointerleave", onLeave);
    if (!live) {
      tiltX(0);
      tiltY(0);
      resetMagnet();
    }
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("pointerleave", onLeave);
      gsap.killTweensOf(stage);
      movers.forEach((m) => gsap.killTweensOf(m.g));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, animated, motion.paused, motion.lite, current, model.key]);

  // words fly from the drop zone (or the sample button) into the dial
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !launchFrom || !animated || motion.lite || motion.paused) return;
    const rect = root.getBoundingClientRect();
    const scale = rect.width / 1000;
    const layer = document.createElement("div");
    layer.className = "zm-flight";
    layer.setAttribute("aria-hidden", "true");
    (root.closest(".zm-page") ?? document.body).appendChild(layer);
    const sx = launchFrom.left + launchFrom.width / 2;
    const sy = launchFrom.top + launchFrom.height / 2;
    const tl = gsap.timeline({ onComplete: () => layer.remove() });
    const order = [...model.phrases].sort((a, b) => b.score - a.score);
    order.forEach((p, i) => {
      const d = layout.dots[p.id];
      const span = document.createElement("span");
      span.className = "zm-flight-word";
      span.dir = "auto";
      span.textContent = p.text; // text node only
      layer.appendChild(span);
      const tx = rect.left + d.x * scale;
      const ty = rect.top + d.y * scale;
      const arrive = T.dot + i * T.dotStep;
      const dur = 0.85;
      const lift = -60 - (i % 4) * 22;
      gsap.set(span, { x: sx, y: sy, xPercent: -50, yPercent: -50, opacity: 0 });
      tl.to(span, { opacity: 1, duration: 0.12 }, Math.max(0, arrive - dur));
      tl.to(span, { x: tx, duration: dur, ease: "power2.inOut" }, Math.max(0, arrive - dur));
      tl.to(span, { keyframes: { y: [sy, Math.min(sy, ty) + lift, ty], easeEach: "sine.inOut" }, duration: dur, ease: "power1.in" }, Math.max(0, arrive - dur));
      tl.to(span, { opacity: 0, scale: 0.6, duration: 0.18, ease: "power2.in" }, arrive - 0.05);
    });
    // a handful of ordinary words drift into the rings and dissolve (sentences become ticks)
    const words = model.sentences
      .slice(0, 40)
      .flatMap((s) => s.text.split(/\s+/))
      .filter((w) => w.length > 3)
      .slice(0, 18);
    words.forEach((w, i) => {
      const ring = layout.rings[i % layout.rings.length];
      const tk = ring.ticks[(i * 7) % ring.ticks.length];
      if (!tk) return;
      const span = document.createElement("span");
      span.className = "zm-flight-word is-minor";
      span.dir = "auto";
      span.textContent = w;
      layer.appendChild(span);
      gsap.set(span, { x: sx, y: sy, xPercent: -50, yPercent: -50, opacity: 0 });
      const at = 0.05 + i * 0.045;
      tl.to(span, { opacity: 0.9, duration: 0.1 }, at);
      tl.to(span, { x: rect.left + tk.x2 * scale, y: rect.top + tk.y2 * scale, duration: 0.7, ease: "expo.out" }, at);
      tl.to(span, { opacity: 0, duration: 0.3 }, at + 0.45);
    });
    return () => {
      tl.kill();
      layer.remove();
    };
  }, [model.key, launchFrom]);

  const selectedLinks = useMemo(() => {
    if (selected == null) return new Set<number>();
    return new Set(model.links.flatMap((l) => (l.a === selected ? [l.b] : l.b === selected ? [l.a] : [])));
  }, [model, selected]);

  const nRings = layout.rings.length;
  const keySentence = (layout.sentenceAngle.length && model.sentences[current]) ? current : 0;
  const currentPart = model.sentences[keySentence]?.part ?? 0;

  // roving tab stop for the phrase dots
  const [focusId, setFocusId] = useState<number>(0);
  const tabId = selected ?? focusId;
  const focusDot = (id: number) => {
    setFocusId(id);
    rootRef.current?.querySelector<SVGGElement>(`[data-dot="${id}"]`)?.focus();
  };
  const onDotKey = (e: React.KeyboardEvent, id: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onInteract();
      onSelect(selected === id ? null : id);
      return;
    }
    if (e.key === "Escape") {
      onSelect(null);
      return;
    }
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const sorted = [...model.phrases].sort((a, b) => b.score - a.score);
      focusDot((e.key === "Home" ? sorted[0] : sorted[sorted.length - 1]).id);
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    // nearest linked phrase in the arrow's direction (screen space)
    const from = rotatePoint(layout.dots[id].x, layout.dots[id].y, rotRef.current);
    const vec = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
    const pool = model.links.flatMap((l) => (l.a === id ? [l.b] : l.b === id ? [l.a] : []));
    const candidates = pool.length ? pool : model.phrases.map((p) => p.id).filter((x) => x !== id);
    let best = -1;
    let bestScore = Infinity;
    for (const c of candidates) {
      const p = rotatePoint(layout.dots[c].x, layout.dots[c].y, rotRef.current);
      const dx = p.x - from.x;
      const dy = p.y - from.y;
      const along = dx * vec[0] + dy * vec[1];
      if (along <= 0) continue;
      const score = Math.hypot(dx, dy) + Math.abs(dx * vec[1] - dy * vec[0]) * 1.5;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    if (best >= 0) focusDot(best);
  };

  // inner rings sit deepest; the phrase network (Z 0) and labels float above every ring
  const ringZ = (i: number) => -14 - (nRings - 1 - i) * 22;
  // translateZ + matching scale: each plane projects at its designed radius when the dial is flat
  const zt = (z: number) => `translateZ(${z}px) scale(${((1400 - z) / 1400).toFixed(4)})`;

  return (
    <div
      ref={rootRef}
      className="zm-dial"
      data-model={model.key}
      style={{ "--zm-size": `${size}px` } as CSSProperties}
    >
      <div ref={stageRef} className="zm-stage">
        {/* back ring: the whole file, one tick per sentence */}
        <div className="zm-layer" style={{ transform: zt(-110) }} key={`back-${model.key}`}>
          <div className="zm-spin-cw">
            <svg viewBox="0 0 1000 1000" className="zm-svg" aria-hidden="true">
              {layout.back.map((t, i) => (
                <line
                  key={i}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  className={`zm-tick zm-back-tick${t.key ? " is-key" : ""}`}
                  style={{ "--d": `${(T.tick + (t.angle / 360) * T.tickSpan).toFixed(3)}s`, stroke: t.key ? `var(--zm-g${t.group})` : undefined } as CSSProperties}
                />
              ))}
            </svg>
          </div>
        </div>

        {/* rings: parts of the file, one tick per sentence */}
        {layout.rings.map((ring, i) => (
          <div className="zm-layer" key={`ring-${model.key}-${i}`} style={{ transform: zt(ringZ(i)) }}>
            <div className="zm-rot">
              <svg viewBox="0 0 1000 1000" className="zm-svg" aria-hidden="true">
                <circle
                  cx={C}
                  cy={C}
                  r={ring.r}
                  pathLength={1}
                  className={`zm-ring zm-draw${i === currentPart ? " is-reading" : ""}`}
                  style={{ "--d": `${(T.ring + i * T.ringStep).toFixed(2)}s` } as CSSProperties}
                />
                {ring.ticks.map((t, j) => (
                  <line
                    key={j}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                    className={`zm-tick${t.key ? " is-key" : ""}${keySentence >= t.first && keySentence < t.first + ring.bucket ? " is-current" : ""}`}
                    style={{ "--d": `${(T.tick + i * 0.08 + (t.angle / 360) * T.tickSpan).toFixed(3)}s`, stroke: t.key ? `var(--zm-g${t.group})` : undefined } as CSSProperties}
                  />
                ))}
              </svg>
            </div>
          </div>
        ))}

        {/* the phrase network */}
        <div className="zm-layer" key={`net-${model.key}`}>
          <div className="zm-rot">
            <svg viewBox="0 0 1000 1000" className="zm-svg zm-net" role="group" aria-label={`Key phrases on the dial, ${model.phrases.length}. Use the arrow keys to move between linked phrases.`}>
              <g aria-hidden="true">
                {layout.chords.map((c, i) => {
                  const on = selected != null && (c.a === selected || c.b === selected);
                  const dim = selected != null && !on;
                  return (
                    <path
                      key={i}
                      d={c.d}
                      pathLength={1}
                      className={`zm-chord zm-draw${on ? " is-on" : ""}${dim ? " is-dim" : ""}`}
                      style={{
                        "--d": `${(T.chord + i * T.chordStep).toFixed(3)}s`,
                        strokeWidth: 1.2 + Math.min(4, c.w) * 0.9,
                        stroke: on ? `var(--zm-g${model.phrases[selected!].group})` : undefined,
                      } as CSSProperties}
                    />
                  );
                })}
              </g>
              {[...model.phrases]
                .sort((a, b) => b.score - a.score)
                .map((p, rank) => {
                  const d = layout.dots[p.id];
                  const isSel = selected === p.id;
                  const isLinked = selectedLinks.has(p.id);
                  return (
                    <g
                      key={p.id}
                      data-dot={p.id}
                      role="button"
                      tabIndex={tabId === p.id ? 0 : -1}
                      aria-pressed={isSel}
                      aria-label={`${p.text}: ${p.count} mentions, group ${groupLabel(p.group)}`}
                      className={`zm-dot${isSel ? " is-selected" : ""}${isLinked ? " is-linked" : ""}${selected != null && !isSel && !isLinked ? " is-dim" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onInteract();
                        onSelect(isSel ? null : p.id);
                      }}
                      onKeyDown={(e) => onDotKey(e, p.id)}
                      onFocus={() => {
                        setFocusId(p.id);
                        onInteract();
                      }}
                    >
                      <circle cx={d.x} cy={d.y} r={30} className="zm-hit" />
                      <g className="zm-pop" style={{ "--d": `${(T.dot + rank * T.dotStep).toFixed(3)}s` } as CSSProperties}>
                        {isSel ? <circle cx={d.x} cy={d.y} r={d.r + 12} className="zm-sel-ring" /> : null}
                        <path d={markerPath(p.group, d.x, d.y, d.r)} style={{ fill: `var(--zm-g${p.group})` }} className="zm-mark" />
                      </g>
                    </g>
                  );
                })}
            </svg>
          </div>
        </div>

        {/* arc band: concept groups (turns slowly the other way; labels stay upright) */}
        <div className="zm-layer" style={{ transform: zt(36) }} key={`band-${model.key}`}>
          <div className="zm-band-in">
            <div className="zm-spin-ccw">
              <svg viewBox="0 0 1000 1000" className="zm-svg" aria-hidden="true">
                {layout.arcs.map((a) => (
                  <g key={a.group}>
                    <path d={a.d} pathLength={1} className="zm-arc zm-draw" style={{ stroke: `var(--zm-g${a.group})`, "--d": `${(T.band + a.group * 0.12).toFixed(2)}s` } as CSSProperties} />
                    <path d={markerPath(a.group, a.mx, a.my, 7)} className="zm-arc-mark zm-pop" style={{ fill: "var(--zm-bg)", stroke: `var(--zm-g${a.group})`, "--d": `${(T.band + 0.3 + a.group * 0.12).toFixed(2)}s` } as CSSProperties} />
                  </g>
                ))}
              </svg>
              {size >= 420 &&
                layout.arcs.map((a) => (
                  <span
                    key={a.group}
                    className="zm-arc-label"
                    aria-hidden="true"
                    style={{ "--x": (a.lx / 10).toFixed(2), "--y": (a.ly / 10).toFixed(2), "--a0": `${((Math.atan2(a.ly - C, a.lx - C) * 180) / Math.PI).toFixed(1)}deg`, "--d": `${(2.9 + a.group * 0.1).toFixed(2)}s` } as CSSProperties}
                  >
                    <span className="zm-spin-cw-counter">
                      <span className="zm-arc-label-text" dir="auto">
                        <span className="zm-arc-name">{model.groups[a.group]?.name}</span> · {model.groups[a.group]?.phrases.length}
                      </span>
                    </span>
                  </span>
                ))}
            </div>
          </div>
        </div>

        {/* labels, needle and centre readout: upright, follow the dial */}
        <div className="zm-layer zm-overlay" aria-hidden="true" style={{ transform: zt(64) }}>
          <div className="zm-needle" />
          <div className="zm-center zm-pop-html" style={{ "--d": `${T.label}s` } as CSSProperties}>
            <span>{model.phrases.length} phrases</span>
            <span>{model.sentences.length} sentences</span>
            <span>
              {model.parts.length} {model.parts.length === 1 ? "part" : "parts"}
            </span>
          </div>
          {model.phrases.map((p) => {
            const d = layout.dots[p.id];
            const pt = rotatePoint(d.x, d.y, settledRot);
            const show = visible.has(p.id);
            return (
              <span
                key={`${model.key}-${p.id}`}
                data-label={p.id}
                data-side={pt.x >= C ? "end" : "start"}
                className={`zm-label${show ? "" : " is-hidden"}${selected === p.id ? " is-selected" : ""}`}
                style={{ "--x": (pt.x / 10).toFixed(2), "--y": (pt.y / 10).toFixed(2), "--d": `${(T.label + 0.05 * p.id).toFixed(2)}s` } as CSSProperties}
                onClick={() => {
                  onInteract();
                  onSelect(selected === p.id ? null : p.id);
                }}
              >
                <span data-label-inner={p.id} className="zm-label-inner">
                  <span className="zm-label-text" dir="auto" lang={model.lang === "ar" ? "ar" : undefined}>
                    {p.text}
                  </span>
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
