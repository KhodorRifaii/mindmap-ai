/**
 * On-device key-phrase extraction for the /preview/zoom demo.
 * Plain TypeScript, no network, no model: sentences, word groups that repeat,
 * links between phrases that share a sentence (or sit in neighbouring sentences),
 * and up to four concept groups. The real app uses Gemini; this is a quick preview.
 */

export const MAX_CHARS = 200_000;
export const MAX_GROUPS = 4;
export const MAX_TICKS_PER_RING = 96;

export type Lang = "en" | "ar" | "other";

export type Sentence = { text: string; part: number; index: number };
export type Part = { label: string; first: number; count: number };
export type Phrase = {
  id: number;
  text: string;
  score: number;
  count: number;
  sentences: number[];
  part: number;
  group: number;
};
export type Link = { a: number; b: number; w: number };
export type Group = { id: number; name: string; mentions: number; phrases: number[] };

export type TextModel = {
  key: string;
  title: string;
  kind: "sample" | "file" | "paste";
  lang: Lang;
  dir: "ltr" | "rtl";
  sentences: Sentence[];
  parts: Part[];
  phrases: Phrase[];
  links: Link[];
  groups: Group[];
  notes: string[];
};

export type Source = {
  key: string;
  title: string;
  kind: TextModel["kind"];
  /** One string per page (PDF) or the whole text as one string. */
  pages: string[];
  pageOffset?: number;
  notes?: string[];
};

const EN_STOP = new Set(
  (
    "a about above after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how however i if in into is it its itself just let me more most much must my myself no nor not now of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through thus to too under until up upon very was we were what when where which while who whom why will with within without would you your yours yourself yourselves one two three four first second third new many may might use used uses using called call like can also e g eg i e ie etc per via each every since still yet even back way well often usually always never something someone part parts make makes made get gets take takes see seen show shows example examples figure fig chapter section lecture page"
  ).split(" "),
);

const AR_STOP = new Set(
  (
    "في من إلى الى على عن مع هذا هذه ذلك تلك التي الذي الذين اللتي هو هي هم هن أن إن ان كان كانت يكون تكون ما لا لم لن قد كل بعض أو او ثم حتى إذا اذا عند بين بها به لها له فيه فيها منه منها عليه عليها هنا هناك كما أي اي أيضا ايضا لكن بل غير بعد قبل حيث التى وهو وهي وفي ومن إلا الا نحو دون خلال ضد عبر وذلك ذات يتم تتم يمكن تحت فوق جدا أكثر اكثر أقل اقل وقد فقد لقد ولا"
  ).split(" "),
);

const AR_STOP_N = new Set([...AR_STOP].map((w) => normalizeAr(w)));
const EN_EXTRA = new Set("higher lower less rise rises fall falls side sides kind kinds number lot lots plain simply straight whole thing things way ways".split(" "));

/** Light English plural folding so "cell" and "cells" count together. */
function foldEn(w: string) {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) return w.slice(0, -1);
  return w;
}

const AR_RE = /[؀-ۿ]/g;
const LATIN_RE = /[A-Za-z]/g;

export function detectLang(text: string): Lang {
  const sample = text.slice(0, 20_000);
  const ar = sample.match(AR_RE)?.length ?? 0;
  const la = sample.match(LATIN_RE)?.length ?? 0;
  if (ar > la) return "ar";
  if (la > 0) return "en";
  return "other";
}

/** Joins PDF line breaks, repairs end-of-line hyphens, collapses spaces. */
export function cleanText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/([A-Za-z])-\n([a-z])/g, "$1$2")
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();
}

function splitSentences(text: string, lang: Lang): string[] {
  const flat = text.replace(/\n{2,}/g, "\n\n");
  const out: string[] = [];
  const paragraphs = flat.split(/\n\n/);
  const Seg = typeof Intl !== "undefined" ? (Intl as typeof Intl & { Segmenter?: typeof Intl.Segmenter }).Segmenter : undefined;
  for (const para of paragraphs) {
    const p = para.replace(/\n/g, " ").trim();
    if (!p) continue;
    if (Seg) {
      const seg = new Seg(lang === "ar" ? "ar" : "en", { granularity: "sentence" });
      for (const s of seg.segment(p)) {
        const t = s.segment.trim();
        if (t) out.push(t);
      }
    } else {
      for (const t of p.split(/(?<=[.!?؟۔])\s+/)) if (t.trim()) out.push(t.trim());
    }
  }
  // A "sentence" needs at least two words.
  return out.filter((s) => s.split(/\s+/).length >= 2);
}

type Tok = { key: string; surface: string } | null; // null = run break (punctuation or stop word)

export function normalizeAr(w: string) {
  return w
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي");
}

function tokenize(sentence: string, lang: Lang): Tok[] {
  const toks: Tok[] = [];
  const Seg = (Intl as typeof Intl & { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  const pushWord = (w: string) => {
    const lower = lang === "ar" ? normalizeAr(w) : w.toLowerCase();
    const bare = lang === "ar" ? lower.replace(/^و(?=ال)/, "") : foldEn(lower);
    const minLen = lang === "ar" ? 2 : 3;
    const isStop = lang === "ar" ? AR_STOP_N.has(bare) : EN_STOP.has(lower) || EN_STOP.has(bare) || EN_EXTRA.has(lower);
    if (isStop || bare.length < minLen || /^\d+$/.test(bare)) toks.push(null);
    else toks.push({ key: bare, surface: lang === "ar" ? w.replace(/^و(?=ال)/, "") : w });
  };
  if (Seg) {
    const seg = new Seg(lang === "ar" ? "ar" : "en", { granularity: "word" });
    for (const s of seg.segment(sentence)) {
      if (s.isWordLike) pushWord(s.segment);
      else if (s.segment.trim() && s.segment !== "-") toks.push(null); // "sodium-potassium" stays one run
    }
  } else {
    for (const part of sentence.split(/(\s+|[^\p{L}\p{N}'-]+)/u)) {
      if (!part || !part.trim()) continue;
      if (/[\p{L}\p{N}]/u.test(part)) pushWord(part);
      else toks.push(null);
    }
  }
  return toks;
}

type Cand = { key: string; n: number; count: number; sentences: Set<number>; parts: Set<number>; surfaces: Map<string, number>; tokens: string[] };

function partsFor(nSentences: number, pageOfSentence: number[], nPages: number, pageOffset: number): { parts: Part[]; partOf: number[] } {
  const partOf = new Array<number>(nSentences).fill(0);
  const parts: Part[] = [];
  if (nSentences === 0) return { parts, partOf };
  if (nPages > 1) {
    const k = Math.min(5, nPages);
    const per = Math.ceil(nPages / k);
    for (let p = 0; p < k; p++) {
      const from = p * per;
      const to = Math.min(nPages, from + per) - 1;
      if (from > to) break;
      parts.push({ label: from === to ? `P. ${from + 1 + pageOffset}` : `P. ${from + 1 + pageOffset}–${to + 1 + pageOffset}`, first: 0, count: 0 });
    }
    for (let i = 0; i < nSentences; i++) partOf[i] = Math.min(parts.length - 1, Math.floor(pageOfSentence[i] / per));
  } else {
    // Plain text: aim for about 8 sentences per ring, never invent rings for short text.
    const k = Math.max(1, Math.min(5, Math.round(nSentences / 8)));
    const per = nSentences / k;
    for (let p = 0; p < k; p++) parts.push({ label: `PART ${p + 1}`, first: 0, count: 0 });
    for (let i = 0; i < nSentences; i++) partOf[i] = Math.min(k - 1, Math.floor(i / per));
  }
  // first/count per part; drop empty parts (a page group with no sentences)
  const counts = parts.map(() => 0);
  partOf.forEach((p) => counts[p]++);
  const remap = new Map<number, number>();
  const kept: Part[] = [];
  parts.forEach((pt, i) => {
    if (counts[i] > 0) {
      remap.set(i, kept.length);
      kept.push({ ...pt, count: counts[i] });
    }
  });
  for (let i = 0; i < nSentences; i++) partOf[i] = remap.get(partOf[i]) ?? 0;
  let acc = 0;
  for (const pt of kept) {
    pt.first = acc;
    acc += pt.count;
  }
  return { parts: kept, partOf };
}

export function buildModel(src: Source): TextModel {
  const notes = [...(src.notes ?? [])];
  let total = 0;
  const pages: string[] = [];
  for (const raw of src.pages) {
    if (total >= MAX_CHARS) break;
    let t = cleanText(raw);
    if (total + t.length > MAX_CHARS) {
      t = t.slice(0, MAX_CHARS - total);
      notes.push(`Long text: read the first ${MAX_CHARS.toLocaleString("en")} characters.`);
    }
    total += t.length;
    pages.push(t);
  }
  const all = pages.join("\n\n");
  const lang = detectLang(all);
  if (lang === "other") notes.push("No stop-word list for this language, so results are rougher.");

  const texts: string[] = [];
  const pageOfSentence: number[] = [];
  pages.forEach((p, pi) => {
    for (const s of splitSentences(p, lang)) {
      texts.push(s);
      pageOfSentence.push(pi);
    }
  });
  const { parts, partOf } = partsFor(texts.length, pageOfSentence, pages.length, src.pageOffset ?? 0);
  const sentences: Sentence[] = texts.map((text, index) => ({ text, part: partOf[index], index }));

  // Candidates: 1 to 3-word runs without stop words or punctuation.
  const cands = new Map<string, Cand>();
  sentences.forEach((s) => {
    const toks = tokenize(s.text, lang);
    let run: { key: string; surface: string }[] = [];
    const flush = () => {
      for (let i = 0; i < run.length; i++) {
        for (let n = 1; n <= 3 && i + n <= run.length; n++) {
          const slice = run.slice(i, i + n);
          const key = slice.map((t) => t.key).join(" ");
          const surface = slice.map((t) => t.surface).join(" ");
          let c = cands.get(key);
          if (!c) {
            c = { key, n, count: 0, sentences: new Set(), parts: new Set(), surfaces: new Map(), tokens: slice.map((t) => t.key) };
            cands.set(key, c);
          }
          c.count++;
          c.sentences.add(s.index);
          c.parts.add(s.part);
          c.surfaces.set(surface, (c.surfaces.get(surface) ?? 0) + 1);
        }
      }
      run = [];
    };
    for (const t of toks) {
      if (t) run.push(t);
      else flush();
    }
    flush();
  });

  // A repeated longer phrase absorbs the shorter word groups inside it
  // ("passive transport" and "active transport" absorb "transport").
  const absorbed = new Set<string>();
  for (const c of cands.values()) {
    if (c.n < 2 || c.count < 2) continue;
    for (let n = 1; n < c.n; n++) {
      for (let i = 0; i + n <= c.n; i++) {
        const sub = cands.get(c.tokens.slice(i, i + n).join(" "));
        if (sub && c.count / sub.count >= 0.35) absorbed.add(sub.key);
      }
    }
  }
  for (const k of absorbed) cands.delete(k);

  const short = all.length < 1500;
  const target = short ? 8 : 12;
  const scored = [...cands.values()]
    .map((c) => ({ c, score: c.count * (1 + 0.6 * (c.n - 1)) + 0.5 * (c.parts.size - 1) }))
    .filter(({ c }) => c.count >= 2 || (short && c.n >= 2))
    .sort((x, y) => y.score - x.score || y.c.n - x.c.n || x.c.key.localeCompare(y.c.key));

  const picked: { c: Cand; score: number }[] = [];
  const contains = (a: string[], b: string[]) => {
    if (b.length > a.length) return false;
    for (let i = 0; i + b.length <= a.length; i++) if (b.every((t, j) => a[i + j] === t)) return true;
    return false;
  };
  for (const s of scored) {
    if (picked.length >= target) break;
    const overlaps = picked.some(({ c }) => contains(c.tokens, s.c.tokens) || contains(s.c.tokens, c.tokens));
    if (!overlaps) picked.push(s);
  }
  if (picked.length > 0 && picked.length < 5) notes.push(`Short text: only ${picked.length} key phrases.`);

  const maxScore = picked[0]?.score ?? 1;
  const phrases: Phrase[] = picked.map(({ c, score }, id) => {
    const sentencesOf = [...c.sentences].sort((a, b) => a - b);
    const perPart = new Map<number, number>();
    sentencesOf.forEach((si) => perPart.set(sentences[si].part, (perPart.get(sentences[si].part) ?? 0) + 1));
    let part = sentences[sentencesOf[0]].part;
    let best = -1;
    perPart.forEach((v, p) => {
      if (v > best || (v === best && p < part)) {
        best = v;
        part = p;
      }
    });
    const surface = [...c.surfaces.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
    const text = lang === "en" && surface === surface.toLowerCase() ? surface.charAt(0).toUpperCase() + surface.slice(1) : surface;
    return { id, text, score: score / maxScore, count: c.count, sentences: sentencesOf, part, group: 0 };
  });

  // Links: shared sentence = 1, neighbouring sentence = 0.5.
  const links: Link[] = [];
  for (let a = 0; a < phrases.length; a++) {
    for (let b = a + 1; b < phrases.length; b++) {
      const sa = new Set(phrases[a].sentences);
      let w = 0;
      for (const s of phrases[b].sentences) {
        if (sa.has(s)) w += 1;
        else if (sa.has(s - 1) || sa.has(s + 1)) w += 0.5;
      }
      if (w > 0) links.push({ a, b, w });
    }
  }

  const groups = groupPhrases(phrases);
  return {
    key: src.key,
    title: src.title,
    kind: src.kind,
    lang,
    dir: lang === "ar" ? "rtl" : "ltr",
    sentences,
    parts,
    phrases,
    links,
    groups,
    notes,
  };
}

/**
 * Deterministic grouping: average-linkage clustering on how often two phrases share a
 * sentence (normalised by how common each phrase is), merged down to at most MAX_GROUPS.
 */
function groupPhrases(phrases: Phrase[]): Group[] {
  const n = phrases.length;
  if (n === 0) return [];
  const sets = phrases.map((p) => new Set(p.sentences));
  const assoc = (a: number, b: number) => {
    let shared = 0;
    for (const s of phrases[b].sentences) if (sets[a].has(s)) shared++;
    return shared / Math.sqrt(phrases[a].sentences.length * phrases[b].sentences.length);
  };
  const A = phrases.map((_, a) => phrases.map((_, b) => (a === b ? 0 : assoc(a, b))));
  let clusters: number[][] = phrases.map((p) => [p.id]);
  const mentions = (members: number[]) => members.reduce((s, i) => s + phrases[i].count, 0);
  const link = (x: number[], y: number[]) => {
    let t = 0;
    for (const i of x) for (const j of y) t += A[i][j];
    return t / (x.length * y.length);
  };
  while (clusters.length > MAX_GROUPS) {
    let bx = -1;
    let by = -1;
    let best = -1;
    for (let x = 0; x < clusters.length; x++) {
      for (let y = x + 1; y < clusters.length; y++) {
        // small penalty on size keeps groups balanced
        const v = link(clusters[x], clusters[y]) / Math.sqrt(clusters[x].length + clusters[y].length);
        if (v > best) {
          best = v;
          bx = x;
          by = y;
        }
      }
    }
    if (best <= 0) {
      // nothing shares a sentence: fold the smallest group into the largest
      const order = clusters.map((c, i) => [mentions(c), i] as const).sort((a, b) => a[0] - b[0] || b[1] - a[1]);
      bx = order[order.length - 1][1];
      by = order[0][1];
    }
    const merged = [...clusters[bx], ...clusters[by]];
    clusters = clusters.filter((_, i) => i !== bx && i !== by);
    clusters.push(merged);
  }
  const ordered = clusters.sort((a, b) => mentions(b) - mentions(a) || Math.min(...a) - Math.min(...b));
  return ordered.map((members, id) => {
    members.sort((a, b) => phrases[b].score - phrases[a].score || a - b);
    members.forEach((i) => (phrases[i].group = id));
    return { id, name: phrases[members[0]].text, mentions: mentions(members), phrases: members };
  });
}

/** Neighbours of a phrase, strongest link first. */
export function linkedTo(model: TextModel, id: number): number[] {
  return model.links
    .filter((l) => l.a === id || l.b === id)
    .sort((x, y) => y.w - x.w)
    .map((l) => (l.a === id ? l.b : l.a));
}

/** Sentences that contain at least one key phrase, in reading order. */
export function keySentences(model: TextModel): number[] {
  const set = new Set<number>();
  model.phrases.forEach((p) => p.sentences.forEach((s) => set.add(s)));
  return [...set].sort((a, b) => a - b);
}
