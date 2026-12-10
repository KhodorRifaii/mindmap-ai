import { MAX_TICKS_PER_RING, type TextModel } from "./extract";

/**
 * Pure layout of the reading dial in a 1000 x 1000 viewBox. Runs on the server too,
 * so the no-JS frame is the real instrument.
 *   back ring  = the whole file, one tick per sentence (bucketed above 360)
 *   rings      = parts of the file (inner = start), one tick per sentence
 *   dots       = key phrases, on the ring where they occur most, at their first sentence there
 *   chords     = phrases that share a sentence (or neighbouring sentences)
 *   arc band   = concept groups, arc length = share of mentions
 */

export const C = 500;
const R_IN = 150;
const R_OUT = 392;
export const R_BAND = 452;
export const R_BACK = 482;
const BACK_MAX = 360;

export type Tick = { x1: number; y1: number; x2: number; y2: number; key: boolean; group: number; angle: number; first: number };
export type Ring = { r: number; label: string; ticks: Tick[]; bucket: number; part: number };
export type Dot = { id: number; x: number; y: number; r: number; angle: number; ring: number; group: number };
export type Chord = { a: number; b: number; d: string; w: number };
export type Arc = { group: number; d: string; mid: number; lx: number; ly: number; mx: number; my: number; mentions: number; a0: number; a1: number };
export type Layout = {
  dir: 1 | -1;
  rings: Ring[];
  back: Tick[];
  dots: Dot[];
  chords: Chord[];
  arcs: Arc[];
  /** angle (deg) of every sentence on its own ring */
  sentenceAngle: number[];
};

export function point(r: number, angleDeg: number, dir: 1 | -1) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: C + dir * r * Math.sin(a), y: C - r * Math.cos(a) };
}

const round = (n: number) => Math.round(n * 10) / 10;

export function layoutModel(m: TextModel): Layout {
  const dir: 1 | -1 = m.dir === "rtl" ? -1 : 1;
  const k = m.parts.length;
  // highest-scoring phrase per sentence decides the tick's group
  const groupOfSentence = new Map<number, number>();
  [...m.phrases].sort((a, b) => a.score - b.score).forEach((p) => p.sentences.forEach((s) => groupOfSentence.set(s, p.group)));

  const sentenceAngle = new Array<number>(m.sentences.length).fill(0);
  const rings: Ring[] = m.parts.map((part, pi) => {
    const r = k === 1 ? 300 : R_IN + ((R_OUT - R_IN) * pi) / (k - 1);
    const bucket = Math.ceil(part.count / MAX_TICKS_PER_RING);
    const n = Math.ceil(part.count / bucket);
    const ticks: Tick[] = [];
    for (let j = 0; j < n; j++) {
      const first = part.first + j * bucket;
      let group = -1;
      for (let s = first; s < Math.min(first + bucket, part.first + part.count); s++) {
        sentenceAngle[s] = (360 * j) / n;
        if (group < 0 && groupOfSentence.has(s)) group = groupOfSentence.get(s)!;
      }
      const angle = (360 * j) / n;
      const len = group >= 0 ? 24 : 11;
      const p1 = point(r + 3, angle, dir);
      const p2 = point(r + 3 + len, angle, dir);
      ticks.push({ x1: round(p1.x), y1: round(p1.y), x2: round(p2.x), y2: round(p2.y), key: group >= 0, group, angle, first });
    }
    return { r, label: part.label, ticks, bucket, part: pi };
  });

  const nS = m.sentences.length;
  const backBucket = Math.max(1, Math.ceil(nS / BACK_MAX));
  const back: Tick[] = [];
  for (let j = 0; j * backBucket < nS; j++) {
    const first = j * backBucket;
    let key = false;
    let group = -1;
    for (let s = first; s < Math.min(nS, first + backBucket); s++) {
      if (groupOfSentence.has(s)) {
        key = true;
        group = groupOfSentence.get(s)!;
        break;
      }
    }
    const angle = (360 * j) / Math.ceil(nS / backBucket);
    const p1 = point(R_BACK - (key ? 16 : 8), angle, dir);
    const p2 = point(R_BACK, angle, dir);
    back.push({ x1: round(p1.x), y1: round(p1.y), x2: round(p2.x), y2: round(p2.y), key, group, angle, first });
  }

  // dots, with alternating radial offsets for phrases that share a ring and an angle
  const taken = new Map<string, number>();
  const dots: Dot[] = m.phrases.map((p) => {
    const ring = rings[p.part];
    const firstHere = p.sentences.find((s) => m.sentences[s].part === p.part) ?? p.sentences[0];
    const angle = sentenceAngle[firstHere];
    const slot = `${p.part}:${angle.toFixed(2)}`;
    const nth = taken.get(slot) ?? 0;
    taken.set(slot, nth + 1);
    const off = nth === 0 ? 0 : (nth % 2 ? -1 : 1) * 18 * Math.ceil(nth / 2);
    const pt = point(ring.r + off, angle, dir);
    return { id: p.id, x: round(pt.x), y: round(pt.y), r: round(9 + 9 * p.score), angle, ring: p.part, group: p.group };
  });

  // Draw only phrases that share a sentence, strongest first, at most 2.2 per phrase (all links stay in the list).
  const drawn = m.links
    .filter((l) => l.w >= 1)
    .sort((x, y) => y.w - x.w || x.a - y.a || x.b - y.b)
    .slice(0, Math.ceil(m.phrases.length * 2.2));
  const chords: Chord[] = drawn.map((l) => {
    const a = dots[l.a];
    const b = dots[l.b];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const cx = mx + (C - mx) * 0.3;
    const cy = my + (C - my) * 0.3;
    return { a: l.a, b: l.b, w: l.w, d: `M${a.x} ${a.y}Q${round(cx)} ${round(cy)} ${b.x} ${b.y}` };
  });

  const total = m.groups.reduce((s, g) => s + g.mentions, 0) || 1;
  const gap = m.groups.length > 1 ? 4 : 0;
  let start = 0;
  const arcs: Arc[] = m.groups.map((g) => {
    const span = (360 - gap * m.groups.length) * (g.mentions / total);
    const a0 = start + gap / 2;
    const a1 = Math.min(a0 + span, a0 + 359.9);
    start += span + gap;
    const p0 = point(R_BAND, a0, dir);
    const p1 = point(R_BAND, a1, dir);
    const large = a1 - a0 > 180 ? 1 : 0;
    const sweep = dir === 1 ? 1 : 0;
    const mid = (a0 + a1) / 2;
    const lp = point(R_BAND + 14, mid, dir);
    const mk = point(R_BAND, a0 + Math.min(6, (a1 - a0) / 2), dir);
    return {
      group: g.id,
      d: `M${round(p0.x)} ${round(p0.y)}A${R_BAND} ${R_BAND} 0 ${large} ${sweep} ${round(p1.x)} ${round(p1.y)}`,
      mid,
      lx: round(lp.x),
      ly: round(lp.y),
      mx: round(mk.x),
      my: round(mk.y),
      mentions: g.mentions,
      a0,
      a1,
    };
  });

  return { dir, rings, back, dots, chords, arcs, sentenceAngle };
}

/** Marker path per group: circle, diamond, triangle, square (redundant to colour). */
export function markerPath(group: number, x: number, y: number, r: number): string {
  const s = round(r);
  switch (group % 4) {
    case 1:
      return `M${x} ${round(y - s * 1.25)}L${round(x + s * 1.25)} ${y}L${x} ${round(y + s * 1.25)}L${round(x - s * 1.25)} ${y}Z`;
    case 2: {
      const h = s * 1.3;
      return `M${x} ${round(y - h)}L${round(x + h * 0.95)} ${round(y + h * 0.7)}L${round(x - h * 0.95)} ${round(y + h * 0.7)}Z`;
    }
    case 3:
      return `M${round(x - s * 0.95)} ${round(y - s * 0.95)}h${round(s * 1.9)}v${round(s * 1.9)}h${round(-s * 1.9)}Z`;
    default:
      return `M${round(x - s)} ${y}a${s} ${s} 0 1 0 ${round(s * 2)} 0a${s} ${s} 0 1 0 ${round(-s * 2)} 0Z`;
  }
}

export const GROUP_SHAPE_NAMES = ["circle", "diamond", "triangle", "square"];

/** Rotates a viewBox point around the centre by deg (screen clockwise). */
export function rotatePoint(x: number, y: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  const dx = x - C;
  const dy = y - C;
  return { x: C + dx * Math.cos(a) - dy * Math.sin(a), y: C + dx * Math.sin(a) + dy * Math.cos(a) };
}

/** Greedy label placement by score in screen space; hidden labels stay in the list. */
export function visibleLabels(m: TextModel, l: Layout, rot: number, sizePx: number, selected: number | null): Set<number> {
  const scale = sizePx / 1000;
  const max = sizePx < 420 ? 5 : 12;
  const boxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const out = new Set<number>();
  const order = [...m.phrases].sort((a, b) => (a.id === selected ? -1 : b.id === selected ? 1 : b.score - a.score));
  for (const p of order) {
    if (out.size >= max) break;
    const d = l.dots[p.id];
    const pt = rotatePoint(d.x, d.y, rot);
    const x = pt.x * scale;
    const y = pt.y * scale;
    const w = p.text.length * 7.4 + 22;
    const h = 24;
    const right = pt.x >= C;
    const box = right ? { x0: x + 6, y0: y - h / 2, x1: x + 6 + w, y1: y + h / 2 } : { x0: x - 6 - w, y0: y - h / 2, x1: x - 6, y1: y + h / 2 };
    if (box.x0 < 2 || box.x1 > sizePx - 2) continue;
    if (boxes.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) continue;
    boxes.push(box);
    out.add(p.id);
  }
  return out;
}
