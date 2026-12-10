import {
  buildModel,
  linkedTo,
  normalizeAr,
  type Lang,
  type Source,
  type TextModel,
} from "@/components/zoom/extract";

export type HighlightSegment = {
  text: string;
  highlight: boolean;
};

export type PaperNode = {
  id: number;
  label: string;
  group: number;
  groupName: string;
  score: number;
  mentions: number;
  shape: "sphere" | "capsule";
  radius: number;
  isPrimary: boolean;
  /** Local (x, z) coordinates on the top paper page [-1.7..1.7, -1.15..1.15] */
  pageAnchorXZ: [number, number];
  /** Line index (0..13) on the rendered top paper texture */
  pageLineIndex: number;
  /** Sculptural 3D position in Hero / Capture / Learn / Master */
  heroPos: [number, number, number];
  /** Clustered 3D constellation position in Chapter 02 (Connect) */
  clusterPos: [number, number, number];
  neighbors: number[];
  citation: {
    pageNumber: number;
    paraNumber: number;
    pageLabel: string;
    sentenceIndex: number;
    sentence: string;
    segments: HighlightSegment[];
  };
  tutor: {
    question: string;
    answer: string;
    citedLabel: string;
  };
  quiz: {
    promptSegments: HighlightSegment[];
    answer: string;
    detail: string;
  };
};

export type PaperEdge = {
  id: string;
  from: number;
  to: number;
  weight: number;
  isPrimary: boolean;
};

export type PaperSample = {
  id: string;
  label: string;
  shortLabel: string;
  lang: "en" | "ar";
  source: Source;
};

export type PaperGraph = {
  key: string;
  title: string;
  kind: TextModel["kind"];
  lang: Lang;
  dir: "ltr" | "rtl";
  pageCount: number;
  sentenceCount: number;
  nodes: PaperNode[];
  edges: PaperEdge[];
  groups: { id: number; name: string; nodeIds: number[] }[];
  /** Clean text lines rendered onto the 3D top paper sheet */
  pageLines: { text: string; sentenceIndex: number }[];
  notes: string[];
};

const memStore = new Map<string, string>();

export function safeSessionGet(key: string): string | null {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
  } catch {
    // Safari private mode or blocked storage
  }
  return memStore.get(key) ?? null;
}

export function safeSessionSet(key: string, value: string): void {
  memStore.set(key, value);
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      window.sessionStorage.setItem(key, value);
    }
  } catch {
    // Ignore blocked sessionStorage; memStore holds fallback value
  }
}

/** Middle-truncates very long unbroken filenames while preserving extension. */
export function formatFileName(name: string, maxChars = 36): string {
  const trimmed = name.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const dot = trimmed.lastIndexOf(".");
  const ext = dot > 0 && trimmed.length - dot <= 8 ? trimmed.slice(dot) : "";
  const keepStart = Math.max(12, maxChars - ext.length - 10);
  const keepEnd = Math.max(6, maxChars - keepStart - ext.length - 1);
  return `${trimmed.slice(0, keepStart)}…${trimmed.slice(trimmed.length - ext.length - keepEnd)}`;
}

/**
 * Shared height function for the curved sheets of the 3D paper stack.
 * Matches preview-1-paper-thought.jpg: subtle organic center belly bow,
 * gentle front-left edge lift, and a pronounced sweeping upward breeze curl
 * toward the right & back-right corners.
 */
export function paperCurveY(
  localX: number,
  localZ: number,
  curlScale = 1.0
): number {
  const u = Math.min(1, Math.max(0, (localX + 1.9) / 3.8));
  const v = Math.min(1, Math.max(0, (1.5 - localZ) / 3.0));
  // Gentle, graceful upward lift toward the right edge & back-right corner (never folded)
  const rightCurl = Math.pow(u, 2.6) * (0.17 + 0.13 * v) * curlScale;
  // Barely-there belly bow so the sheet reads as supple paper, not a flat card
  const centerDip = -Math.sin(u * Math.PI) * 0.03 * (0.35 + 0.65 * curlScale);
  const depthArc = Math.sin(v * Math.PI) * 0.02 * curlScale;
  // Whisper of lift on the front-left edge
  const leftEdgeCurl = Math.pow(1 - u, 3) * 0.05 * curlScale;
  return rightCurl + centerDip + depthArc + leftEdgeCurl;
}

const AR_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/u;

function normCharForMatch(ch: string, lang: Lang): string {
  const nfkc = ch.normalize("NFKC");
  if (lang === "ar") {
    let out = "";
    for (const c of nfkc) {
      if (AR_DIACRITICS_RE.test(c)) continue;
      out += normalizeAr(c);
    }
    return out;
  }
  return nfkc.toLowerCase();
}

/**
 * Index-mapped sentence highlighter (Rami's Arabic tashkeel & case-folding guard).
 * Builds a normalized search string alongside exact UTF-16 start/end index maps
 * back into the original sentence so diacritics never shift highlight boundaries.
 */
export function highlightSentence(
  sentence: string,
  phrase: string,
  lang: Lang
): HighlightSegment[] {
  if (!sentence || !phrase.trim()) {
    return [{ text: sentence, highlight: false }];
  }

  let normHay = "";
  const mapStart: number[] = [];
  const mapEnd: number[] = [];

  let offset = 0;
  for (const cp of sentence) {
    const start = offset;
    const end = offset + cp.length;
    offset = end;

    const mapped = normCharForMatch(cp, lang);
    if (!mapped) {
      // Diacritic attached to previous base character: extend previous mapped char's end
      if (mapEnd.length > 0) {
        mapEnd[mapEnd.length - 1] = end;
      }
      continue;
    }
    for (let k = 0; k < mapped.length; k++) {
      normHay += mapped[k];
      mapStart.push(start);
      mapEnd.push(end);
    }
  }

  let normNeedle = "";
  for (const cp of phrase.trim()) {
    normNeedle += normCharForMatch(cp, lang);
  }
  normNeedle = normNeedle.replace(/\s+/g, " ").trim();

  if (!normNeedle || !normHay) {
    return [{ text: sentence, highlight: false }];
  }

  // Allow light English plural stem match on the last character
  const stemNeedle =
    lang === "en" && normNeedle.length > 5 && normNeedle.endsWith("s")
      ? normNeedle.slice(0, -1)
      : normNeedle;

  const at = normHay.indexOf(stemNeedle);
  if (at < 0) {
    return [{ text: sentence, highlight: false }];
  }

  let endNorm = Math.min(normHay.length, at + stemNeedle.length);
  while (endNorm < normHay.length && /[\p{L}-]/u.test(normHay[endNorm])) {
    endNorm++;
  }

  const origStart = mapStart[at] ?? 0;
  const origEnd = mapEnd[Math.max(at, endNorm - 1)] ?? sentence.length;

  const segments: HighlightSegment[] = [];
  if (origStart > 0) {
    segments.push({ text: sentence.slice(0, origStart), highlight: false });
  }
  segments.push({ text: sentence.slice(origStart, origEnd), highlight: true });
  if (origEnd < sentence.length) {
    segments.push({ text: sentence.slice(origEnd), highlight: false });
  }
  return segments;
}

// ── 3 Rich Multi-Page Built-In Samples ─────────────────────────────────────────

const COGNITIVE_P1 = `Linear reading forces working memory to hold dozens of claims in a flat vertical scroll, increasing cognitive load before comprehension begins. When dense chapters stay locked in static paragraphs, cognitive load rises and readers re-read passive lines without seeing the core thesis. Spatial mapping relieves cognitive load by lifting each core thesis off the page into a connected three-dimensional space. Instead of memorizing isolated bullet lists, spatial mapping turns structural relationships into visible paths that working memory can scan at a glance.`;

const COGNITIVE_P2 = `Every concept in a knowledge graph remains tethered to cited evidence on the original page so abstraction never drifts away from source truth. Cited evidence anchors each synthesized insight directly to its exact paragraph and page number. When two sections share cited evidence, semantic links pull those ideas together into a synthesized insight across chapters. Grounded tutoring uses that cited evidence to answer questions from your own material rather than unverified external guesses.`;

const COGNITIVE_P3 = `Long-term retention requires active recall across the unvisited bridges of your knowledge graph. Passive highlighting creates an illusion of fluency, whereas active recall tests whether working memory can reconstruct a synthesized insight from scratch. By detecting unvisited nodes in spatial mapping, active recall turns structural gaps into targeted study prompts anchored to the core thesis.`;

const BIOLOGY_P1 = `Every living cell is enclosed by a plasma membrane, a selective lipid bilayer that regulates what enters and exits the cell. The lipid bilayer consists of amphipathic phospholipids with hydrophilic heads facing water and hydrophobic tails tucked inside. Small uncharged gases cross the lipid bilayer directly down a concentration gradient without cellular energy. That energy-free movement down a concentration gradient is passive transport.`;

const BIOLOGY_P2 = `Osmosis is passive transport of water across the selectively permeable plasma membrane toward higher solute concentration. Polar sugars and charged ions cannot cross the lipid bilayer unaided, so they rely on membrane proteins during facilitated diffusion. Channel proteins open selective pores for ions, while carrier proteins change conformation to shuttle glucose down its concentration gradient during facilitated diffusion.`;

const BIOLOGY_P3 = `Cells frequently move ions uphill against a concentration gradient through active transport powered by ATP hydrolysis. The sodium-potassium pump is the primary engine of active transport in nerve cells, using ATP to export three sodium ions and import two potassium ions. Together, passive transport, facilitated diffusion, and active transport let the plasma membrane maintain electrochemical balance.`;

const ARABIC_P1 = `يُحِيطُ بِكُلِّ خَلِيَّةٍ حَيَّةٍ غِشَاءٌ بْلَازْمِيٌّ رَقِيقٌ يُنَظِّمُ دُخُولَ المَوَادِّ وَخُرُوجَهَا بِدِقَّةٍ. يَتَكَوَّنُ الغِشَاءُ البْلَازْمِيُّ مِنْ طَبَقَةٍ دُهْنِيَّةٍ مُزْدَوِجَةٍ تَتَخَلَّلُهَا بُرُوتِينَاتٌ نَاقِلَةٌ متخصصة. تَعْبُرُ الجُزَيْئَاتُ الصَّغِيرَةُ مِثْلُ الأُكْسِجِينِ الطَّبَقَةَ الدُّهْنِيَّةَ المُزْدَوِجَةَ مُبَاشَرَةً مَعَ فَرْقِ التَّرْكِيزِ.`;

const ARABIC_P2 = `يُسَمَّى انْتِقَالُ الجُزَيْئَاتِ مَعَ فَرْقِ التَّرْكِيزِ النَّقْلَ السَّلْبِيَّ لِأَنَّهُ لَا يَسْتَهْلِكُ طَاقَةً خَلَوِيَّةً. الخَاصِّيَّةُ الأُسْمُوزِيَّةُ صُورَةٌ مِنَ النَّقْلِ السَّلْبِيِّ يَنْتَقِلُ فِيهَا المَاءُ عَبْرَ الغِشَاءِ البْلَازْمِيِّ نَحْوَ المُحْلُولِ الأَعْلَى تَرْكِيزًا. أَمَّا الأَيُونَاتُ فَتَسْتَخْدِمُ البُرُوتِينَاتِ النَّاقِلَةَ فِي الانْتِشَارِ المُسَهَّلِ لِعُبُورِ الطَّبَقَةِ الدُّهْنِيَّةِ المُزْدَوِجَةِ.`;

const ARABIC_P3 = `عِنْدَمَا تَدْفَعُ الخَلِيَّةُ الأَيُونَاتِ عَكْسَ فَرْقِ التَّرْكِيزِ فَإِنَّهَا تَعْتَمِدُ عَلَى النَّقْلِ النَّشِطِ المَدْعُومِ بِجُزَيْئَاتِ ATP. تُعَدُّ مِضَخَّةُ الصُّودْيُومِ وَالبُوتَاسْيُومِ أَهَمَّ مِثَالٍ عَلَى النَّقْلِ النَّشِطِ فِي الخَلَايَا العَصَبِيَّةِ. بِتَكَامُلِ النَّقْلِ السَّلْبِيِّ وَالنَّقْلِ النَّشِطِ يَحْفَظُ الغِشَاءُ البْلَازْمِيُّ تَوَازُنَ الخَلِيَّةِ الحَيَوِيَّ.`;

export const PAPER_SAMPLES: PaperSample[] = [
  {
    id: "cognitive",
    label: "Cognitive Load & Mapping",
    shortLabel: "Cognitive Science",
    lang: "en",
    source: {
      key: "sample-cognitive",
      title: "Spatial Mapping & Cognitive Load",
      kind: "sample",
      pages: [COGNITIVE_P1, COGNITIVE_P2, COGNITIVE_P3],
    },
  },
  {
    id: "biology",
    label: "Cell Membrane Transport",
    shortLabel: "Biology · Cell",
    lang: "en",
    source: {
      key: "sample-biology",
      title: "Cell Membrane & Transport",
      kind: "sample",
      pages: [BIOLOGY_P1, BIOLOGY_P2, BIOLOGY_P3],
    },
  },
  {
    id: "arabic",
    label: "الغشاء البلازمي والنقل",
    shortLabel: "العربية",
    lang: "ar",
    source: {
      key: "sample-arabic",
      title: "الغشاء البلازمي والنقل الخلوي",
      kind: "sample",
      pages: [ARABIC_P1, ARABIC_P2, ARABIC_P3],
    },
  },
];

function relaxPositions(
  positions: [number, number, number][],
  minDist: number,
  bounds: { x: [number, number]; y: [number, number]; z: [number, number] }
) {
  const out = positions.map((p) => [...p] as [number, number, number]);
  for (let iter = 0; iter < 18; iter++) {
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const dx = out[j][0] - out[i][0];
        const dy = out[j][1] - out[i][1];
        const dz = out[j][2] - out[i][2];
        const dist = Math.hypot(dx, dy, dz) || 0.001;
        if (dist < minDist) {
          const push = ((minDist - dist) / dist) * 0.5;
          out[i][0] -= dx * push;
          out[i][1] -= dy * push * 0.7;
          out[i][2] -= dz * push;
          out[j][0] += dx * push;
          out[j][1] += dy * push * 0.7;
          out[j][2] += dz * push;
        }
      }
    }
    for (let i = 0; i < out.length; i++) {
      out[i][0] = Math.min(bounds.x[1], Math.max(bounds.x[0], out[i][0]));
      out[i][1] = Math.min(bounds.y[1], Math.max(bounds.y[0], out[i][1]));
      out[i][2] = Math.min(bounds.z[1], Math.max(bounds.z[0], out[i][2]));
    }
  }
  return out;
}

export function buildPaperGraph(rawSource: Source): PaperGraph {
  // Normalize every page with NFKC so presentation-form Arabic PDFs (\uFB50-\uFEFF) convert cleanly
  const normalizedPages = rawSource.pages.map((p) => p.normalize("NFKC"));
  const normalizedSource: Source = {
    ...rawSource,
    pages: normalizedPages,
  };

  const model = buildModel(normalizedSource);
  const pageCount = Math.max(1, normalizedPages.length);

  // Build fallback phrases if the user dropped a very brief 1-2 sentence note with no repeats
  let rawPhrases = model.phrases.slice(0, 8);
  if (rawPhrases.length === 0 && model.sentences.length > 0) {
    const words = model.sentences
      .flatMap((s, si) =>
        s.text
          .split(/\s+/)
          .map((w) => w.replace(/[^\p{L}\p{N}-]/gu, ""))
          .filter((w) => w.length >= (model.lang === "ar" ? 3 : 4))
          .slice(0, 3)
          .map((w) => ({ w, si }))
      )
      .slice(0, 5);
    rawPhrases = words.map((item, idx) => ({
      id: idx,
      text:
        model.lang === "en"
          ? item.w.charAt(0).toUpperCase() + item.w.slice(1)
          : item.w,
      score: Math.max(0.35, 1 - idx * 0.14),
      count: 1,
      sentences: [item.si],
      part: 0,
      group: idx % 2,
    }));
  }

  // Build dense readable lines for the 2-column 3D top sheet texture from the key sentences
  const pageLines: { text: string; sentenceIndex: number }[] = [];
  const maxCharsPerLine = model.lang === "ar" ? 30 : 34;
  for (const s of model.sentences) {
    if (pageLines.length >= 44) break;
    const words = s.text.split(/\s+/);
    let line = "";
    for (const w of words) {
      if (line && line.length + 1 + w.length > maxCharsPerLine) {
        pageLines.push({ text: line, sentenceIndex: s.index });
        line = w;
        if (pageLines.length >= 44) break;
      } else {
        line = line ? `${line} ${w}` : w;
      }
    }
    if (line && pageLines.length < 44) {
      pageLines.push({ text: line, sentenceIndex: s.index });
    }
  }

  // Airy, higher sculptural Hero positions modeled closely on preview-1-paper-thought.jpg
  // Node 0 is the large luminous focal sphere upper-right (directly above the vertical vermilion tether)
  // Compact, well-framed constellation (lowered so nothing crowds the top controls)
  const HERO_PRESETS: [number, number, number][] = [
    [1.0, 1.86, -0.06], // 0: large upper-right focal sphere
    [-1.06, 1.82, -0.18], // 1: upper-left sphere
    [-0.94, 1.16, 0.26], // 2: mid-left sphere
    [-0.06, 2.12, -0.34], // 3: top horizontal capsule
    [-0.3, 1.48, 0.02], // 4: center bridge sphere
    [1.56, 1.2, 0.28], // 5: right-flank horizontal capsule
    [0.5, 0.98, 0.34], // 6: lower-right sphere just above the page
    [-1.56, 1.06, 0.12], // 7: small far-left satellite pearl
  ];

  const CLUSTER_CENTERS: [number, number, number][] = [
    [-1.18, 2.02, -0.18],
    [1.16, 2.08, -0.1],
    [-0.78, 1.26, 0.44],
    [0.92, 1.28, 0.42],
  ];

  const initialHero = rawPhrases.map((_, idx) => {
    const base = HERO_PRESETS[idx % HERO_PRESETS.length];
    return [base[0], base[1], base[2]] as [number, number, number];
  });

  const relaxedHero = relaxPositions(initialHero, 0.72, {
    x: [-1.72, 1.72],
    y: [0.94, 2.16],
    z: [-0.66, 0.66],
  });

  const initialCluster = rawPhrases.map((p, idx) => {
    const c = CLUSTER_CENTERS[p.group % CLUSTER_CENTERS.length];
    const angle = (idx * 2.15) % (Math.PI * 2);
    return [
      c[0] + Math.cos(angle) * 0.56,
      c[1] + ((idx % 3) - 1) * 0.34,
      c[2] + Math.sin(angle) * 0.42,
    ] as [number, number, number];
  });

  const relaxedCluster = relaxPositions(initialCluster, 0.96, {
    x: [-2.02, 2.02],
    y: [1.12, 2.78],
    z: [-0.88, 0.88],
  });

  const keptIds = new Set(rawPhrases.map((p) => p.id));

  const nodes: PaperNode[] = rawPhrases.map((phrase, idx) => {
    const primarySentenceIdx = phrase.sentences[0] ?? 0;
    const sentenceObj = model.sentences[primarySentenceIdx] ?? {
      text: phrase.text,
      part: 0,
      index: 0,
    };

    // Map sentence index to realistic page & paragraph citation
    const totalSentences = Math.max(1, model.sentences.length);
    const pageNumber = Math.min(
      pageCount,
      Math.floor((primarySentenceIdx / totalSentences) * pageCount) + 1
    );
    const sentencesPerPage = Math.max(1, Math.ceil(totalSentences / pageCount));
    const withinPage = primarySentenceIdx % sentencesPerPage;
    const paraNumber = Math.min(4, Math.floor(withinPage / 2) + 1);
    const pageLabel =
      model.lang === "ar"
        ? `صفحة ${pageNumber}، فقرة ${paraNumber}`
        : `Page ${pageNumber}, Para ${paraNumber}`;

    // Find matching line on the rendered top sheet so the thread peels from that exact line!
    let lineIdx = pageLines.findIndex(
      (l) => l.sentenceIndex === primarySentenceIdx
    );
    if (lineIdx < 0) {
      lineIdx = Math.min(
        Math.max(0, pageLines.length - 1),
        Math.round((idx / Math.max(1, rawPhrases.length - 1)) * Math.max(1, pageLines.length - 1))
      );
    }

    // Spread page anchor coordinates across the 2 editorial columns on the 3.8 x 3.0 sheet
    const colLines = 15;
    const isRightCol = idx === 0 || lineIdx >= colLines;
    const rowInCol = isRightCol
      ? Math.max(0, Math.min(colLines - 1, lineIdx - (lineIdx >= colLines ? colLines : 0)))
      : Math.max(0, Math.min(colLines - 1, lineIdx));
    const normRowT = colLines > 1 ? rowInCol / (colLines - 1) : 0.5;
    const anchorZ = -0.96 + normRowT * 1.92;
    const anchorX =
      idx === 0
        ? 0.92 // Align primary node anchor in right column directly beneath upper-right focal sphere
        : isRightCol
          ? 0.38 + ((idx * 0.37) % 1) * 1.05
          : -1.42 + ((idx * 0.41 + 0.15) % 1) * 1.08;

    const neighbors = linkedTo(model, phrase.id).filter((nid) => keptIds.has(nid));
    const firstNeighborPhrase = rawPhrases.find((p) => p.id === neighbors[0]);
    const groupObj = model.groups[phrase.group];
    const groupName = groupObj?.name ?? phrase.text;

    const segments = highlightSentence(sentenceObj.text, phrase.text, model.lang);

    // Build grounded Tutor Q&A from actual document sentences
    const tutorQuestion =
      model.lang === "ar"
        ? firstNeighborPhrase
          ? `كيف يرتبط مفهوم «${phrase.text}» بـ«${firstNeighborPhrase.text}» في النص؟`
          : `ما الدور الأساسي لمفهوم «${phrase.text}» في هذا المستند؟`
        : firstNeighborPhrase
          ? `How does ${phrase.text.toLowerCase()} relate to ${firstNeighborPhrase.text.toLowerCase()}?`
          : `What role does ${phrase.text.toLowerCase()} play in this source?`;

    const tutorAnswer = sentenceObj.text;

    // Build active-recall cloze prompt by masking highlighted span
    const promptSegments = segments.map((seg) =>
      seg.highlight ? { text: "[ ··· ]", highlight: true } : seg
    );

    const isPrimary = idx < 3;
    // Refined jewel-like porcelain pearl & sleek capsule scale matching preview-1-paper-thought.jpg
    const shape: "sphere" | "capsule" = idx === 3 || idx === 5 ? "capsule" : "sphere";
    const radius =
      idx === 0
        ? 0.34
        : idx === 1
          ? 0.21
          : idx === 2
            ? 0.185
            : idx === 3 || idx === 5
              ? 0.16
              : idx === 7
                ? 0.12
                : 0.14 + phrase.score * 0.04;

    return {
      id: phrase.id,
      label: phrase.text,
      group: phrase.group,
      groupName,
      score: phrase.score,
      mentions: phrase.count,
      shape,
      radius,
      isPrimary,
      pageAnchorXZ: [anchorX, anchorZ],
      pageLineIndex: Math.max(0, lineIdx),
      heroPos: relaxedHero[idx],
      clusterPos: relaxedCluster[idx],
      neighbors,
      citation: {
        pageNumber,
        paraNumber,
        pageLabel,
        sentenceIndex: primarySentenceIdx,
        sentence: sentenceObj.text,
        segments,
      },
      tutor: {
        question: tutorQuestion,
        answer: tutorAnswer,
        citedLabel: pageLabel,
      },
      quiz: {
        promptSegments,
        answer: phrase.text,
        detail: pageLabel,
      },
    };
  });

  // Build semantic edges among the visible 3D nodes
  const idToIndex = new Map<number, number>();
  nodes.forEach((n, i) => idToIndex.set(n.id, i));

  const edges: PaperEdge[] = [];
  for (const link of model.links) {
    if (!idToIndex.has(link.a) || !idToIndex.has(link.b)) continue;
    edges.push({
      id: `${link.a}-${link.b}`,
      from: link.a,
      to: link.b,
      weight: link.w,
      isPrimary: link.w >= 1.5,
    });
  }

  // Ensure connected visual graph if sparse note had no shared-sentence links
  if (edges.length === 0 && nodes.length > 1) {
    for (let i = 1; i < nodes.length; i++) {
      edges.push({
        id: `${nodes[0].id}-${nodes[i].id}`,
        from: nodes[0].id,
        to: nodes[i].id,
        weight: 1,
        isPrimary: i <= 2,
      });
    }
  }

  // Keep top 12 strongest semantic links so 3D graph stays clean and sculptural
  edges.sort((a, b) => b.weight - a.weight);
  const trimmedEdges = edges.slice(0, 12);

  const groupsMap = new Map<number, { id: number; name: string; nodeIds: number[] }>();
  for (const node of nodes) {
    const existing = groupsMap.get(node.group);
    if (existing) {
      existing.nodeIds.push(node.id);
    } else {
      groupsMap.set(node.group, {
        id: node.group,
        name: node.groupName,
        nodeIds: [node.id],
      });
    }
  }

  return {
    key: model.key,
    title: model.title,
    kind: model.kind,
    lang: model.lang,
    dir: model.dir,
    pageCount,
    sentenceCount: model.sentences.length,
    nodes,
    edges: trimmedEdges,
    groups: [...groupsMap.values()],
    pageLines,
    notes: model.notes,
  };
}
