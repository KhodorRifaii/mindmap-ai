import type { Mastery } from "./mock-data";

/**
 * Demo content for the landing hero ("Erasure"). Everything here is example data:
 * one page of a sample lecture, the six phrases the app would keep, and how they link.
 * Khodor may change the headline later, so it lives in one constant.
 */
export const HERO_HEADLINE = "Every lecture has a map inside.";
export const HERO_SUBLINE =
  "Upload a lecture PDF, a Word file or a YouTube talk. MindMap AI finds the concepts, links them into a map you can explore, and quizzes you on the parts you haven't learned yet.";
export const HERO_CAPTION = "Demo page. The app finds key phrases, then links them.";

export const DEMO_PAGE = { lecture: "Lecture 7", page: 12, title: "Moving across the membrane" };

export type ConceptId = "passive" | "osmosis" | "facilitated" | "channel" | "gradient" | "active";
export type Concept = { id: ConceptId; label: string; mastery: Mastery };

export const CONCEPTS: Concept[] = [
  { id: "passive", label: "Passive transport", mastery: "learning" },
  { id: "osmosis", label: "Osmosis", mastery: "mastered" },
  { id: "facilitated", label: "Facilitated diffusion", mastery: "review" },
  { id: "channel", label: "Channel proteins", mastery: "new" },
  { id: "gradient", label: "Concentration gradient", mastery: "mastered" },
  { id: "active", label: "Active transport", mastery: "learning" },
];

export const LINKS: [ConceptId, ConceptId][] = [
  ["passive", "osmosis"],
  ["passive", "facilitated"],
  ["facilitated", "channel"],
  ["facilitated", "gradient"],
  ["passive", "gradient"],
  ["osmosis", "gradient"],
  ["gradient", "active"],
];

/** A sentence is plain text runs and kept phrases ({ c, text }). Text runs are covered word by word. */
export type Segment = string | { c: ConceptId; text: string };
export const SENTENCES: Segment[][] = [
  ["Most small molecules cross the membrane by", { c: "passive", text: "passive transport" }, ", with no energy from the cell."],
  ["Water crosses by", { c: "osmosis", text: "osmosis" }, "toward the side with more solute."],
  ["Ions use", { c: "facilitated", text: "facilitated diffusion" }, ", passing through", { c: "channel", text: "channel proteins" }, "in the bilayer."],
  ["Each of these runs down a", { c: "gradient", text: "concentration gradient" }, ", from high to low."],
  ["Pushing a molecule against it is", { c: "active", text: "active transport" }, ", and it costs the cell ATP."],
];

export const STEPS = ["Find the key phrases", "Set the rest aside", "Link the concepts", "Open any source"];

const byId = Object.fromEntries(CONCEPTS.map((c) => [c.id, c])) as Record<ConceptId, Concept>;
export const conceptById = (id: ConceptId) => byId[id];

export const neighbours = (id: ConceptId): ConceptId[] =>
  LINKS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));

/** Dot radius in px: each extra link adds 1.5 px, so a step is always visible. */
export const discRadius = (id: ConceptId) => 3 + 1.5 * neighbours(id).length;

/** Which sentence each kept phrase sits in (for showing its source sentence). */
export const sentenceOf = Object.fromEntries(
  SENTENCES.flatMap((s, i) => s.flatMap((seg) => (typeof seg === "string" ? [] : [[seg.c, i] as const]))),
) as Record<ConceptId, number>;
