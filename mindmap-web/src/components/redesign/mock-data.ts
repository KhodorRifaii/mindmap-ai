// Static sample data for the redesign preview routes (/preview/*).
// Illustrative only: no API, auth or env is used.

export type Mastery = "mastered" | "learning" | "review" | "new";

export type MapSummary = {
  id: string;
  title: string;
  source: string;
  concepts: number;
  mastery: number; // percent
  updated: string;
  collaborators: string[];
};

export const studentName = "Lina";

export const maps: MapSummary[] = [
  { id: "membrane-transport", title: "Cell membrane transport", source: "BIO 201 · Lecture 7.pdf", concepts: 34, mastery: 72, updated: "2 hours ago", collaborators: ["SH", "RN"] },
  { id: "monetary-policy", title: "Monetary policy and inflation", source: "ECON 210 · Chapter 14.pdf", concepts: 28, mastery: 41, updated: "Yesterday", collaborators: ["SH"] },
  { id: "graphs-trees", title: "Graphs and trees", source: "CSC 245 · Week 9 notes", concepts: 37, mastery: 88, updated: "3 days ago", collaborators: [] },
  { id: "reaction-mechanisms", title: "Reaction mechanisms: SN1 and SN2", source: "CHEM 230 · Lab handout.docx", concepts: 52, mastery: 18, updated: "Last week", collaborators: ["RM", "RN", "JB"] },
  { id: "ottoman-reforms", title: "Ottoman reforms, 1839 to 1876", source: "YouTube · Lecture recording", concepts: 41, mastery: 63, updated: "Last week", collaborators: [] },
];

export const dueForReview = [
  { concept: "Facilitated diffusion", map: "Cell membrane transport", reason: "Missed in last quiz" },
  { concept: "Open market operations", map: "Monetary policy and inflation", reason: "Not seen for 6 days" },
  { concept: "Carbocation stability", map: "Reaction mechanisms: SN1 and SN2", reason: "Never quizzed" },
];

export const activity = [
  { who: "You", what: "scored 8 of 10 on the Cell membrane transport quiz", when: "2 hours ago" },
  { who: "Sara Haddad", what: "added 3 concepts to Monetary policy and inflation", when: "Yesterday" },
  { who: "You", what: "asked the tutor why osmosis needs no ATP", when: "Yesterday" },
  { who: "Rami Nassar", what: "commented on Sodium-potassium pump", when: "2 days ago" },
];

export const week = [
  { day: "Mon", minutes: 35 },
  { day: "Tue", minutes: 0 },
  { day: "Wed", minutes: 50 },
  { day: "Thu", minutes: 20 },
  { day: "Fri", minutes: 45 },
  { day: "Sat", minutes: 15 },
  { day: "Sun", minutes: 0 },
];

export type GraphNode = { id: string; label: string; x: number; y: number; mastery: Mastery; r?: number };

// Hand-placed layout in a 800 x 520 viewBox.
export const graphNodes: GraphNode[] = [
  { id: "membrane", label: "Cell membrane", x: 400, y: 260, mastery: "mastered", r: 30 },
  { id: "bilayer", label: "Phospholipid bilayer", x: 400, y: 90, mastery: "mastered" },
  { id: "passive", label: "Passive transport", x: 210, y: 200, mastery: "learning", r: 22 },
  { id: "active", label: "Active transport", x: 600, y: 200, mastery: "learning", r: 22 },
  { id: "diffusion", label: "Diffusion", x: 90, y: 110, mastery: "mastered" },
  { id: "facilitated", label: "Facilitated diffusion", x: 120, y: 330, mastery: "review" },
  { id: "osmosis", label: "Osmosis", x: 250, y: 400, mastery: "learning" },
  { id: "gradient", label: "Concentration gradient", x: 230, y: 60, mastery: "mastered" },
  { id: "pump", label: "Sodium-potassium pump", x: 690, y: 330, mastery: "review" },
  { id: "atp", label: "ATP", x: 720, y: 110, mastery: "mastered" },
  { id: "channel", label: "Channel proteins", x: 400, y: 440, mastery: "new" },
  { id: "endo", label: "Endocytosis", x: 560, y: 430, mastery: "new" },
];

export const graphEdges: [string, string][] = [
  ["membrane", "bilayer"], ["membrane", "passive"], ["membrane", "active"], ["passive", "diffusion"],
  ["passive", "facilitated"], ["passive", "osmosis"], ["diffusion", "gradient"], ["active", "pump"],
  ["active", "atp"], ["facilitated", "channel"], ["membrane", "channel"], ["active", "endo"], ["gradient", "bilayer"],
];

export const selectedNode = {
  id: "facilitated",
  label: "Facilitated diffusion",
  mastery: "review" as Mastery,
  summary:
    "Movement of molecules across the membrane through channel or carrier proteins, down their concentration gradient. No ATP is used.",
  source: "Lecture 7.pdf, page 12",
  links: ["Passive transport", "Channel proteins"],
};

export const tutorThread = [
  { from: "you" as const, text: "Why doesn't facilitated diffusion need ATP if it uses proteins?" },
  {
    from: "tutor" as const,
    text: "Because the molecules still move down their concentration gradient. The protein only gives them a path through the bilayer; the gradient supplies the energy. Your notes make the same point on page 12.",
    cites: ["Concentration gradient", "Channel proteins"],
  },
];

export const presence = [
  { initials: "SH", name: "Sara Haddad", hue: "cobalt" },
  { initials: "RN", name: "Rami Nassar", hue: "ok" },
];

export const masteryLabel: Record<Mastery, string> = {
  mastered: "Mastered",
  learning: "Learning",
  review: "Needs review",
  new: "Not studied",
};

export const nodeSummaries: Record<string, { summary: string; page: number }> = {
  membrane: { summary: "The boundary of the cell. It controls what enters and leaves using its lipid bilayer and embedded proteins.", page: 3 },
  bilayer: { summary: "Two layers of phospholipids with water-loving heads outside and water-fearing tails inside.", page: 4 },
  passive: { summary: "Movement across the membrane that needs no energy from the cell, always down a concentration gradient.", page: 9 },
  active: { summary: "Movement against a concentration gradient, paid for with energy, usually from ATP.", page: 14 },
  diffusion: { summary: "Net movement of particles from where they are more concentrated to where they are less concentrated.", page: 9 },
  facilitated: { summary: "Movement of molecules across the membrane through channel or carrier proteins, down their concentration gradient. No ATP is used.", page: 12 },
  osmosis: { summary: "Diffusion of water across a selectively permeable membrane toward the side with more dissolved solute.", page: 11 },
  gradient: { summary: "A difference in concentration between two regions. Passive transport runs down it; active transport works against it.", page: 8 },
  pump: { summary: "Moves 3 sodium ions out and 2 potassium ions in for each ATP used, keeping the cell's resting potential.", page: 15 },
  atp: { summary: "The cell's energy currency. Splitting it releases the energy that powers pumps and other active transport.", page: 14 },
  channel: { summary: "Proteins that form pores so specific ions or water can cross the bilayer.", page: 12 },
  endo: { summary: "The cell folds its membrane around material outside and brings it in as a vesicle.", page: 17 },
};
