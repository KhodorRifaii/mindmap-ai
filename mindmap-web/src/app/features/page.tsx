"use client";

import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import PaperFooter from "@/components/paper3d/PaperFooter";
import { paperFontVariables } from "@/components/paper3d/fonts";

interface CorePillar {
  index: string;
  title: string;
  summary: string;
  capabilities: readonly string[];
  tag: string;
  diagram: "ingest" | "graph" | "tutor" | "recall";
}

const CORE_PILLARS: readonly CorePillar[] = [
  {
    index: "01 / Ingestion",
    title: "Multi-source document capture",
    summary:
      "Bring dense academic PDFs, Word (.docx) manuscripts, plain-text or Markdown study notes, and YouTube lecture transcripts into one workspace without building a folder hierarchy first.",
    capabilities: [
      "PDF, DOCX, TXT, Markdown, and YouTube transcript ingestion",
      "Paragraph & sentence provenance preserved down to page level",
      "Instant client-side PDF/TXT preview directly on the home stage",
    ],
    tag: "PDF · DOCX · TXT · YouTube",
    diagram: "ingest",
  },
  {
    index: "02 / Spatial Graph",
    title: "Interactive 3D & 2D mind maps",
    summary:
      "Concepts arrange into navigable spatial constellations shaped by semantic proximity and co-occurrence, making cross-chapter bridges and isolated assumptions visible at a glance.",
    capabilities: [
      "Inspectable nodes with linked source excerpts and custom notes",
      "Cross-section bridge detection across uploaded study material",
      "Static architectural SVG fallback whenever reduced motion is active",
    ],
    tag: "Spatial topology & node editing",
    diagram: "graph",
  },
  {
    index: "03 / Grounded Tutor",
    title: "Page-cited AI study tutor",
    summary:
      "Ask questions inside the context of any node or map. The tutor grounds every explanation in your uploaded pages and cites the supporting passage so you can verify claims immediately.",
    capabilities: [
      "Node-scoped Q&A tethered to extracted source passages",
      "Refuses to fabricate links outside your uploaded material",
      "Persistent conversation threads attached to map concepts",
    ],
    tag: "Passage-cited explanations",
    diagram: "tutor",
  },
  {
    index: "04 / Active Recall",
    title: "Flashcards & quiz sessions",
    summary:
      "Turn map nodes and untraversed bridges into structured flashcard decks and interactive quiz sessions — moving straight from reading into retrieval practice without manual card entry.",
    capabilities: [
      "Auto-generated flashcards and cloze prompts from map nodes",
      "Tracked quiz sessions to revisit weak conceptual links",
      "Immediate answer verification against the cited source line",
    ],
    tag: "Flashcards & quiz decks",
    diagram: "recall",
  },
] as const;

const WORKSPACE_SPECS = [
  {
    code: "SPEC · A",
    title: "Collaboration, comments & shared maps",
    detail:
      "Invite study partners or teammates as collaborators, leave threaded comments on individual nodes, and share maps without exporting static screenshots.",
    meta: "Collaborators · Node comments · Shared access",
  },
  {
    code: "SPEC · B",
    title: "Native Arabic & English (RTL / BiDi)",
    detail:
      "Built for bilingual study: automatic text-direction detection, Noto Naskh Arabic typography, and full Arabic tashkeel/diacritic preservation across nodes, citations, and flashcards.",
    meta: "العربية + English · dir=\"auto\" · NFKC normalization",
  },
  {
    code: "SPEC · C",
    title: "Persistent workspace & session continuity",
    detail:
      "Every generated map, node note, flashcard deck, and quiz session is saved to your personal dashboard so multi-week courses and research reviews stay connected.",
    meta: "Dashboard library · Saved sessions · Searchable maps",
  },
  {
    code: "SPEC · D",
    title: "Private account scoping & accessible controls",
    detail:
      "Your uploaded documents belong to your workspace. Every public and study view supports full keyboard navigation, high-contrast warm paper typography, and reduced-motion modes.",
    meta: "Account-scoped storage · WCAG AA · Keyboard navigable",
  },
] as const;

const CONTRAST_ROWS = [
  {
    before: "Folders and sub-folders renamed at midnight",
    after: "Semantic clusters formed directly from your pages",
  },
  {
    before: "Keyword search that only returns a filename",
    after: "Visible paths connecting claims across chapters",
  },
  {
    before: "Highlighted sentences you never reopen",
    after: "Untraversed graph bridges turned into quiz prompts",
  },
  {
    before: "A generic chat window that guesses without proof",
    after: "A node-scoped tutor tethered to cited passages",
  },
] as const;

function PillarDiagram({ kind }: { kind: CorePillar["diagram"] }) {
  if (kind === "ingest") {
    return (
      <svg
        viewBox="0 0 360 88"
        style={{ direction: "ltr" }}
        className="h-20 w-full"
        aria-hidden="true"
      >
        <rect x="14" y="18" width="94" height="54" rx="8" fill="#FAF8F3" stroke="#D6CFC2" />
        <line x1="28" y1="34" x2="92" y2="34" stroke="#8A8479" strokeWidth="1.6" />
        <line x1="28" y1="45" x2="86" y2="45" stroke="#D9432B" strokeWidth="3.5" strokeOpacity="0.35" />
        <line x1="28" y1="45" x2="86" y2="45" stroke="#141413" strokeWidth="1.6" />
        <line x1="28" y1="56" x2="78" y2="56" stroke="#8A8479" strokeWidth="1.6" />
        <path d="M 118 45 L 182 45" stroke="#D9432B" strokeWidth="1.6" strokeDasharray="4 3" />
        <rect x="192" y="16" width="150" height="24" rx="7" fill="#FCFBF8" stroke="#B8321D" strokeWidth="1.2" />
        <text x="204" y="32" fill="#141413" fontSize="10.5" fontFamily="var(--font-p3d-mono), monospace">
          Claim §1 · Page 04
        </text>
        <rect x="192" y="48" width="150" height="24" rx="7" fill="#FCFBF8" stroke="#D6CFC2" strokeWidth="1.2" />
        <text x="204" y="64" fill="#4A4741" fontSize="10.5" fontFamily="var(--font-p3d-mono), monospace">
          Claim §2 · Page 04
        </text>
      </svg>
    );
  }
  if (kind === "graph") {
    return (
      <svg
        viewBox="0 0 360 88"
        style={{ direction: "ltr" }}
        className="h-20 w-full"
        aria-hidden="true"
      >
        <path d="M 48 56 Q 112 18 176 42" fill="none" stroke="#6E6A63" strokeWidth="1.4" />
        <path d="M 176 42 Q 244 20 310 48" fill="none" stroke="#D9432B" strokeWidth="2" />
        <path d="M 48 56 Q 178 78 310 48" fill="none" stroke="#6E6A63" strokeWidth="1.15" strokeDasharray="3 3" />
        <circle cx="48" cy="56" r="11" fill="#FAF8F3" stroke="#C8C0B1" strokeWidth="1.3" />
        <circle cx="176" cy="42" r="15" fill="#FCEAE4" stroke="#D9432B" strokeWidth="1.8" />
        <circle cx="310" cy="48" r="12" fill="#FAF8F3" stroke="#141413" strokeWidth="1.3" />
      </svg>
    );
  }
  if (kind === "tutor") {
    return (
      <svg
        viewBox="0 0 360 88"
        style={{ direction: "ltr" }}
        className="h-20 w-full"
        aria-hidden="true"
      >
        <rect x="16" y="12" width="328" height="30" rx="8" fill="#FCFBF8" stroke="#D6CFC2" />
        <text x="30" y="31" fill="#141413" fontSize="11" fontWeight="600" fontFamily="var(--font-p3d-sans), sans-serif">
          Tutor answer → Cited source [Page 12, Para 3]
        </text>
        <line x1="180" y1="42" x2="180" y2="58" stroke="#D9432B" strokeWidth="2" />
        <rect x="44" y="58" width="272" height="20" rx="5" fill="#D9432B" fillOpacity="0.16" />
        <circle cx="180" cy="58" r="3.5" fill="#D9432B" />
        <line x1="62" y1="68" x2="298" y2="68" stroke="#141413" strokeWidth="1.8" strokeDasharray="28 6 42 6 34 6" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 360 88"
      style={{ direction: "ltr" }}
      className="h-20 w-full"
      aria-hidden="true"
    >
      <rect x="16" y="16" width="152" height="56" rx="10" fill="#FCFBF8" stroke="#D6CFC2" />
      <rect
        x="30"
        y="34"
        width="96"
        height="20"
        rx="5"
        fill="#D9432B"
        fillOpacity="0.1"
        stroke="#B8321D"
        strokeDasharray="3 2"
      />
      <text x="78" y="48" textAnchor="middle" fill="#B8321D" fontSize="10" fontFamily="var(--font-p3d-mono), monospace">
        [ recall ]
      </text>
      <line x1="176" y1="44" x2="192" y2="44" stroke="#B8321D" strokeWidth="1.6" />
      <rect x="200" y="16" width="144" height="56" rx="10" fill="#FAF8F3" stroke="#B8321D" strokeWidth="1.3" />
      <text x="216" y="48" fill="#141413" fontSize="11" fontWeight="600" fontFamily="var(--font-p3d-sans), sans-serif">
        ✓ Passage verified
      </text>
    </svg>
  );
}

export default function FeaturesPage() {
  return (
    <div className={`p3d-page ${paperFontVariables} min-h-dvh w-full`}>
      <a href="#main-content" className="p3d-skip">
        Skip to main content
      </a>

      <SiteNav />

      <main id="main-content" className="pt-16 sm:pt-[68px]">
        {/* ── EDITORIAL HERO ── */}
        <section
          aria-labelledby="feat-hero-heading"
          className="mx-auto max-w-[1360px] border-b border-[#E3DDD2] px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20"
        >
          <div className="grid items-end gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <h1
                id="feat-hero-heading"
                className="p3d-serif text-[clamp(2.45rem,5.8vw,4.55rem)] font-normal leading-[1.03] tracking-[-0.02em] text-[#141413] text-balance"
              >
                Instruments for reading what refuses to fit in a folder.
              </h1>

              <p className="mt-5 max-w-[54ch] text-[16px] leading-[1.62] text-[#4A4741] sm:text-[17px]">
                MindMap AI combines multi-format document ingestion, spatial 3D
                knowledge graphs, a passage-cited AI tutor, and active-recall
                study sessions in one calm editorial workspace.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="p3d-pill-solid min-h-[46px] px-6 text-[14.5px]"
                >
                  <span>Get started</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/how-it-works"
                  className="p3d-pill-outline min-h-[46px] px-6 text-[14.5px]"
                >
                  See how it works
                </Link>
              </div>
            </div>

            {/* Right Supported Formats & Scope Ledger */}
            <div className="lg:col-span-5">
              <div className="p3d-vellum-card rounded-2xl p-5">
                <div className="flex items-center justify-between border-b border-[#E3DDD2] pb-3">
                  <span className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
                    Supported Inputs &amp; Scripts
                  </span>
                  <span className="p3d-mono text-[11.5px] font-medium text-[#B8321D]">
                    Workspace Spec
                  </span>
                </div>
                <dl className="mt-3 space-y-2.5 text-[13.5px]">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[#5E5A52]">Documents</dt>
                    <dd className="p3d-mono font-medium text-[#141413]">
                      PDF · DOCX · TXT · MD
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[#5E5A52]">Media transcripts</dt>
                    <dd className="p3d-mono font-medium text-[#141413]">
                      YouTube lecture URLs
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[#5E5A52]">Languages &amp; script</dt>
                    <dd className="font-medium text-[#141413]">
                      English &amp; <span lang="ar">العربية</span> (RTL)
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-[#5E5A52]">Study outputs</dt>
                    <dd className="font-medium text-[#141413]">
                      3D Map · Cited Q&amp;A · Flashcards · Quizzes
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4 CORE PILLARS (ARCHITECTURAL 2x2 HAIRLINE MATRIX) ── */}
        <section
          aria-labelledby="feat-pillars-heading"
          className="mx-auto max-w-[1360px] border-b border-[#E3DDD2]"
        >
          <div className="border-b border-[#E3DDD2] px-4 py-10 sm:px-8 lg:px-12">
            <h2
              id="feat-pillars-heading"
              className="p3d-serif text-[clamp(2rem,4vw,3.2rem)] font-normal leading-[1.07] tracking-[-0.015em] text-[#141413] text-balance"
            >
              Four core instruments, wired to the same source text.
            </h2>
          </div>

          <div className="grid divide-y divide-[#E3DDD2] lg:grid-cols-2 lg:divide-y-0">
            {CORE_PILLARS.map((pillar, idx) => (
              <article
                key={pillar.index}
                className={`flex flex-col justify-between px-4 py-10 sm:px-8 sm:py-12 lg:px-12 ${
                  idx % 2 === 0 ? "lg:border-e lg:border-[#E3DDD2]" : ""
                } ${idx < 2 ? "lg:border-b lg:border-[#E3DDD2]" : ""}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="p3d-mono text-[12px] font-medium text-[#B8321D]">
                      {pillar.index}
                    </span>
                    <span className="p3d-mono rounded-full border border-[#D6CFC2] bg-[#FAF8F3] px-3 py-1 text-[11px] font-medium text-[#4A4741]">
                      {pillar.tag}
                    </span>
                  </div>

                  <h3 className="p3d-serif mt-4 text-[clamp(1.75rem,2.8vw,2.4rem)] font-normal leading-[1.1] tracking-[-0.015em] text-[#141413]">
                    {pillar.title}
                  </h3>

                  <p className="mt-3 max-w-[52ch] text-[15px] leading-[1.62] text-[#4A4741]">
                    {pillar.summary}
                  </p>

                  {/* Bespoke architectural specimen bar */}
                  <div className="mt-6 overflow-hidden rounded-2xl border border-[#E3DDD2] bg-[#EFEAE0]/55 px-3 py-2">
                    <PillarDiagram kind={pillar.diagram} />
                  </div>
                </div>

                <ul className="mt-6 space-y-2 border-t border-[#E3DDD2] pt-5 text-[14px] leading-[1.52] text-[#141413]">
                  {pillar.capabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8321D]"
                      />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* ── WORKSPACE CAPABILITIES SPECIFICATION LEDGER ── */}
        <section
          aria-labelledby="feat-ledger-heading"
          className="mx-auto max-w-[1360px] border-b border-[#E3DDD2] px-4 py-14 sm:px-8 sm:py-20 lg:px-12"
        >
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <h2
                id="feat-ledger-heading"
                className="p3d-serif text-[clamp(1.95rem,3.6vw,2.9rem)] font-normal leading-[1.08] tracking-[-0.015em] text-[#141413] text-balance"
              >
                Built for shared study and multilingual reading.
              </h2>
              <p className="mt-3.5 max-w-[40ch] text-[15px] leading-[1.6] text-[#4A4741]">
                Beyond single-file mind maps, the workspace supports live
                collaboration, bidirectional Arabic/English script, and
                persistent review history.
              </p>
            </div>

            <div className="divide-y divide-[#E3DDD2] border-t border-[#E3DDD2] lg:col-span-8 lg:border-t-0">
              {WORKSPACE_SPECS.map((spec) => (
                <article
                  key={spec.code}
                  className="grid gap-3 py-6 first:pt-6 lg:grid-cols-12 lg:gap-6 lg:first:pt-0"
                >
                  <div className="lg:col-span-3">
                    <span className="p3d-mono text-[11.5px] font-medium text-[#B8321D]">
                      {spec.code}
                    </span>
                  </div>
                  <div className="lg:col-span-9">
                    <h3 className="text-[17px] font-semibold leading-[1.35] text-[#141413]">
                      {spec.title}
                    </h3>
                    <p className="mt-2 max-w-[58ch] text-[14.5px] leading-[1.62] text-[#4A4741]">
                      {spec.detail}
                    </p>
                    <p className="p3d-mono mt-3 text-[11.5px] text-[#5E5A52]">
                      {spec.meta}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── WHAT YOU LEAVE BEHIND (TWO-COLUMN EDITORIAL COMPARISON) ── */}
        <section
          aria-labelledby="feat-contrast-heading"
          className="mx-auto max-w-[1360px] border-b border-[#E3DDD2] px-4 py-14 sm:px-8 sm:py-20 lg:px-12"
        >
          <div className="max-w-2xl">
            <h2
              id="feat-contrast-heading"
              className="p3d-serif text-[clamp(1.95rem,3.6vw,2.95rem)] font-normal leading-[1.08] tracking-[-0.015em] text-[#141413]"
            >
              What you leave behind.
            </h2>
            <p className="mt-3 text-[15px] leading-[1.6] text-[#4A4741]">
              Replacing manual filing habits with topology grounded in your own
              documents.
            </p>
          </div>

          <div className="p3d-vellum-card mt-8 overflow-hidden rounded-2xl">
            <div className="hidden grid-cols-2 border-b border-[#E3DDD2] bg-[#EFEAE0]/70 px-6 py-3 sm:grid">
              <span className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
                Linear note-taking
              </span>
              <span className="p3d-mono text-[11.5px] font-medium text-[#B8321D]">
                Spatial knowledge graph
              </span>
            </div>
            <div className="divide-y divide-[#E3DDD2]">
              {CONTRAST_ROWS.map((row) => (
                <div
                  key={row.before}
                  className="grid gap-2.5 px-5 py-4.5 sm:grid-cols-2 sm:gap-8 sm:px-6"
                >
                  <div className="flex items-baseline gap-2.5 text-[14.5px] text-[#5E5A52]">
                    <span aria-hidden="true" className="p3d-mono text-[12px]">
                      —
                    </span>
                    <span className="line-through decoration-[#857E72]/70">
                      {row.before}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5 text-[14.5px] font-medium text-[#141413]">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 translate-y-[-1px] rounded-full bg-[#D9432B]"
                    />
                    <span>{row.after}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CLOSING CTA ── */}
        <section
          aria-labelledby="feat-cta-heading"
          className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-24 lg:px-12"
        >
          <div className="p3d-vellum-card rounded-3xl px-6 py-10 text-center sm:px-12 sm:py-14">
            <h2
              id="feat-cta-heading"
              className="p3d-serif mx-auto max-w-[18ch] text-[clamp(2.2rem,5vw,3.85rem)] font-normal leading-[1.04] tracking-[-0.02em] text-[#141413] text-balance"
            >
              Stop filing. Start mapping what you read.
            </h2>
            <p className="mx-auto mt-4 max-w-[48ch] text-[15.5px] leading-[1.6] text-[#4A4741]">
              Create your account to upload full PDFs, Word documents, and
              lecture transcripts, or test the live client-side 3D stage on the
              home page first.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/register"
                className="p3d-pill-solid min-h-[48px] px-7 text-[15px]"
              >
                <span>Get started</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/how-it-works"
                className="p3d-pill-outline min-h-[48px] px-7 text-[15px]"
              >
                How it works
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PaperFooter />
    </div>
  );
}
