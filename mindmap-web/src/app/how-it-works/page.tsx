"use client";

import { useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import SiteNav from "@/components/SiteNav";
import PaperFooter from "@/components/paper3d/PaperFooter";
import { paperFontVariables } from "@/components/paper3d/fonts";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface WalkthroughStage {
  id: string;
  index: string;
  name: string;
  headline: string;
  summary: string;
  inputLabel: string;
  mechanismLabel: string;
  outputLabel: string;
  notes: readonly string[];
}

const STAGES: readonly WalkthroughStage[] = [
  {
    id: "stage-capture",
    index: "01 · Capture",
    name: "Capture",
    headline: "Pages fan open. Atomic claims lift off the sheet.",
    summary:
      "Drop a research PDF, Word document, plain-text notes, or a YouTube lecture transcript. MindMap AI strips layout clutter, segments paragraphs into atomic assertions, and records the exact page and sentence behind every claim.",
    inputLabel: "PDF, DOCX, TXT/MD, or YouTube URL",
    mechanismLabel: "Paragraph & sentence segmentation with provenance",
    outputLabel: "Source-anchored concept candidates",
    notes: [
      "Preserves English and Arabic (RTL) script with diacritics intact",
      "No folders, manual tags, or pre-formatting required",
    ],
  },
  {
    id: "stage-connect",
    index: "02 · Connect",
    name: "Connect",
    headline: "Lifted ink threads pull taut into 3D constellations.",
    summary:
      "Extracted concepts are weighted by sentence co-occurrence and semantic proximity. Ideas that share evidence draw together into spatial clusters, while cross-chapter bridges remain visible across the perimeter.",
    inputLabel: "Anchored concept candidates",
    mechanismLabel: "Co-occurrence weighting & spatial clustering",
    outputLabel: "Interactive 3D knowledge graph",
    notes: [
      "Inspect clusters at macro scale or select any node for local neighbors",
      "Exposes structural bridges between separate sections of a document",
    ],
  },
  {
    id: "stage-learn",
    index: "03 · Learn",
    name: "Learn",
    headline: "Every tutor explanation tethers straight to your passage.",
    summary:
      "Select any node or cluster to ask how ideas connect. Instead of answering from unverified generalities, the AI tutor responds strictly from your uploaded text and highlights the supporting sentence on the sheet.",
    inputLabel: "Node-scoped question",
    mechanismLabel: "Passage-grounded retrieval & inline citation",
    outputLabel: "Verified answer with page & paragraph highlight",
    notes: [
      "Direct vertical citation tether back to the exact source sentence",
      "Threaded node comments keep study notes attached to the right concept",
    ],
  },
  {
    id: "stage-master",
    index: "04 · Master",
    name: "Master",
    headline: "Untraversed bridges flip into active-recall decks.",
    summary:
      "Nodes and connections you have not reviewed yet turn into flashcards and structured quiz sessions. Each prompt tests a real relationship from your graph and verifies your answer against the cited passage.",
    inputLabel: "Graph topology & unvisited bridges",
    mechanismLabel: "Cloze & relational prompt generation",
    outputLabel: "Flashcard decks & tracked quiz sessions",
    notes: [
      "Flip any card to verify your recall against the original wording",
      "Zero hand-typed flashcard busywork before studying begins",
    ],
  },
] as const;

function CapturePlateSVG() {
  return (
    <svg
      viewBox="0 0 640 400"
      style={{ direction: "ltr" }}
      className="h-auto w-full"
      role="img"
      aria-label="Architectural diagram of Stage 01 Capture: five stacked cotton paper sheets fanning open as two highlighted claims lift upward with page citations"
    >
      <defs>
        <filter id="hiw-shadow-1" x="-12%" y="-12%" width="124%" height="130%">
          <feDropShadow
            dx="0"
            dy="10"
            stdDeviation="10"
            floodColor="#2C261D"
            floodOpacity="0.11"
          />
        </filter>
      </defs>

      {/* Drafting grid */}
      <g stroke="#E3DDD2" strokeWidth="1">
        {[64, 128, 192, 256, 320, 384, 448, 512, 576].map((x) => (
          <line key={`v-${x}`} x1={x} y1={24} x2={x} y2={376} />
        ))}
        {[64, 128, 192, 256, 320].map((y) => (
          <line key={`h-${y}`} x1={32} y1={y} x2={608} y2={y} />
        ))}
      </g>

      {/* Plate index metadata */}
      <text
        x="44"
        y="46"
        fill="#5E5A52"
        fontSize="11"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        PLATE 01 / SHEET SEGMENTATION
      </text>
      <text
        x="596"
        y="46"
        textAnchor="end"
        fill="#B8321D"
        fontSize="11"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        INPUT → ATOMIC CLAIMS
      </text>

      {/* 5 stacked cotton sheets */}
      <g filter="url(#hiw-shadow-1)">
        {[4, 3, 2, 1, 0].map((layer) => {
          const dy = layer * 6;
          const dx = layer * -3;
          return (
            <path
              key={`cap-sheet-${layer}`}
              d={`M ${132 + dx} ${252 + dy} Q ${310 + dx} ${226 + dy} ${482 + dx} ${214 + dy} L ${536 + dx} ${312 + dy} Q ${356 + dx} ${332 + dy} ${182 + dx} ${352 + dy} Z`}
              fill={layer === 0 ? "#FCFBF7" : "#F4EFE6"}
              stroke="#D6CFC2"
              strokeWidth="1.15"
            />
          );
        })}
      </g>

      {/* Vermilion scan rule across top sheet */}
      <line
        x1="154"
        y1="274"
        x2="508"
        y2="246"
        stroke="#D9432B"
        strokeWidth="1.5"
        strokeDasharray="5 4"
      />

      {/* Two-column printed text bars on top sheet */}
      {[0, 1, 2, 3, 4, 5].map((row) => {
        const yL = 258 + row * 12;
        const xL = 166 + row * 7;
        const yR = 242 + row * 12;
        const xR = 340 + row * 7;
        const hiLeft = row === 1;
        const hiRight = row === 3;
        return (
          <g key={`cap-row-${row}`}>
            {hiLeft ? (
              <line
                x1={xL - 3}
                y1={yL}
                x2={xL + 124}
                y2={yL - 8}
                stroke="#D9432B"
                strokeOpacity="0.22"
                strokeWidth="8"
                strokeLinecap="round"
              />
            ) : null}
            <line
              x1={xL}
              y1={yL}
              x2={xL + 120}
              y2={yL - 8}
              stroke={hiLeft ? "#141413" : "#8A8479"}
              strokeOpacity={hiLeft ? "0.85" : "0.45"}
              strokeWidth={hiLeft ? "2.1" : "1.4"}
              strokeDasharray="22 5 34 6 24 5"
              strokeLinecap="round"
            />

            {hiRight ? (
              <line
                x1={xR - 3}
                y1={yR}
                x2={xR + 126}
                y2={yR - 8}
                stroke="#D9432B"
                strokeOpacity="0.22"
                strokeWidth="8"
                strokeLinecap="round"
              />
            ) : null}
            <line
              x1={xR}
              y1={yR}
              x2={xR + 122}
              y2={yR - 8}
              stroke={hiRight ? "#141413" : "#8A8479"}
              strokeOpacity={hiRight ? "0.85" : "0.45"}
              strokeWidth={hiRight ? "2.1" : "1.4"}
              strokeDasharray="28 6 20 5 30 5"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Lifted claim callout tethers */}
      <g>
        <line
          x1="232"
          y1="266"
          x2="232"
          y2="136"
          stroke="#D9432B"
          strokeWidth="1.75"
        />
        <circle cx="232" cy="266" r="4" fill="#D9432B" />

        <line
          x1="422"
          y1="274"
          x2="422"
          y2="164"
          stroke="#5E5A52"
          strokeWidth="1.4"
          strokeDasharray="3 3"
        />
        <circle cx="422" cy="274" r="3.5" fill="#5E5A52" />
      </g>

      {/* Lifted vellum claim pills */}
      <g filter="url(#hiw-shadow-1)">
        <rect
          x="130"
          y="92"
          width="204"
          height="46"
          rx="12"
          fill="#FCFBF8"
          stroke="#B8321D"
          strokeWidth="1.4"
        />
        <text
          x="146"
          y="111"
          fill="#B8321D"
          fontSize="10.5"
          fontFamily="var(--font-p3d-mono), monospace"
        >
          CLAIM 01 · PAGE 02, §1
        </text>
        <text
          x="146"
          y="128"
          fill="#141413"
          fontSize="12.5"
          fontWeight="600"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          Synaptic consolidation
        </text>

        <rect
          x="356"
          y="120"
          width="206"
          height="46"
          rx="12"
          fill="#FCFBF8"
          stroke="#D6CFC2"
          strokeWidth="1.25"
        />
        <text
          x="372"
          y="139"
          fill="#5E5A52"
          fontSize="10.5"
          fontFamily="var(--font-p3d-mono), monospace"
        >
          CLAIM 02 · PAGE 02, §4
        </text>
        <text
          x="372"
          y="156"
          fill="#141413"
          fontSize="12.5"
          fontWeight="600"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          Hippocampal replay
        </text>
      </g>
    </svg>
  );
}

function ConnectPlateSVG() {
  const nodes = [
    { id: "thesis", x: 210, y: 166, r: 23, label: "Core thesis", active: true, labelBelow: false },
    { id: "ev1", x: 132, y: 238, r: 16, label: "Primary evidence", active: false, labelBelow: true },
    { id: "ev2", x: 266, y: 254, r: 17, label: "Method", active: false, labelBelow: true },
    { id: "bridge", x: 432, y: 150, r: 21, label: "Cross-chapter bridge", active: true, labelBelow: false },
    { id: "counter", x: 506, y: 240, r: 16, label: "Counter-claim", active: false, labelBelow: true },
  ] as const;

  return (
    <svg
      viewBox="0 0 640 400"
      style={{ direction: "ltr" }}
      className="h-auto w-full"
      role="img"
      aria-label="Architectural diagram of Stage 02 Connect: two spatial concept clusters linked by taut graphite and vermilion bezier threads above a drafting plane"
    >
      <defs>
        <radialGradient id="hiw-pearl" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#F5F1E8" />
          <stop offset="100%" stopColor="#E1DACB" />
        </radialGradient>
        <radialGradient id="hiw-pearl-active" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFDFB" />
          <stop offset="60%" stopColor="#FCEAE4" />
          <stop offset="100%" stopColor="#E7BDB1" />
        </radialGradient>
      </defs>

      {/* Perspective floor grid */}
      <g stroke="#E3DDD2" strokeWidth="1">
        <polygon
          points="72,336 220,282 580,282 478,354"
          fill="#EFEAE0"
          fillOpacity="0.45"
          stroke="#D6CFC2"
        />
        <line x1="146" y1="309" x2="528" y2="318" />
        <line x1="230" y1="342" x2="324" y2="282" />
        <line x1="356" y1="348" x2="444" y2="282" />
      </g>

      <text
        x="44"
        y="46"
        fill="#5E5A52"
        fontSize="11"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        PLATE 02 / SEMANTIC CONSTELLATIONS
      </text>
      <text
        x="596"
        y="46"
        textAnchor="end"
        fill="#B8321D"
        fontSize="11"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        2 CLUSTERS · 5 LINKS
      </text>

      {/* Cluster orbital halos */}
      <circle
        cx="204"
        cy="218"
        r="104"
        fill="none"
        stroke="#D6CFC2"
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      <circle
        cx="464"
        cy="198"
        r="86"
        fill="none"
        stroke="#D6CFC2"
        strokeWidth="1"
        strokeDasharray="4 4"
      />

      {/* Bezier threads */}
      <path
        d="M 132 238 Q 160 190 210 166"
        fill="none"
        stroke="#6E6A63"
        strokeWidth="1.4"
      />
      <path
        d="M 210 166 Q 252 208 266 254"
        fill="none"
        stroke="#6E6A63"
        strokeWidth="1.4"
      />
      <path
        d="M 132 238 Q 198 264 266 254"
        fill="none"
        stroke="#6E6A63"
        strokeWidth="1.15"
        strokeOpacity="0.65"
      />
      <path
        d="M 432 150 Q 484 186 506 240"
        fill="none"
        stroke="#6E6A63"
        strokeWidth="1.4"
      />
      {/* Active cross-cluster vermilion bridge */}
      <path
        d="M 210 166 C 284 112, 358 108, 432 150"
        fill="none"
        stroke="#D9432B"
        strokeWidth="2.3"
      />

      {/* Vertical plumb drops to floor plane */}
      <line
        x1="210"
        y1="189"
        x2="210"
        y2="318"
        stroke="#B8321D"
        strokeWidth="1"
        strokeDasharray="2 3"
        strokeOpacity="0.6"
      />
      <line
        x1="432"
        y1="171"
        x2="432"
        y2="312"
        stroke="#B8321D"
        strokeWidth="1"
        strokeDasharray="2 3"
        strokeOpacity="0.6"
      />

      {/* Frosted pearl nodes + labels */}
      {nodes.map((n) => (
        <g key={n.id}>
          <circle
            cx={n.x}
            cy={n.y}
            r={n.r}
            fill={n.active ? "url(#hiw-pearl-active)" : "url(#hiw-pearl)"}
            stroke={n.active ? "#D9432B" : "#C8C0B1"}
            strokeWidth={n.active ? "2" : "1.25"}
          />
          <text
            x={n.x}
            y={n.labelBelow ? n.y + n.r + 16 : n.y - n.r - 10}
            textAnchor="middle"
            fill="#141413"
            fontSize="12"
            fontWeight={n.active ? "600" : "500"}
            fontFamily="var(--font-p3d-sans), sans-serif"
          >
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function LearnPlateSVG() {
  return (
    <svg
      viewBox="0 0 640 400"
      style={{ direction: "ltr" }}
      className="h-auto w-full"
      role="img"
      aria-label="Architectural diagram of Stage 03 Learn: an AI tutor answer card tethered vertically by a vermilion plumb line to the exact highlighted sentence on Page 7"
    >
      <defs>
        <filter id="hiw-shadow-3" x="-12%" y="-12%" width="124%" height="130%">
          <feDropShadow
            dx="0"
            dy="10"
            stdDeviation="10"
            floodColor="#2C261D"
            floodOpacity="0.1"
          />
        </filter>
      </defs>

      {/* Drafting grid */}
      <g stroke="#E3DDD2" strokeWidth="1">
        {[80, 160, 240, 320, 400, 480, 560].map((x) => (
          <line key={`lv-${x}`} x1={x} y1={24} x2={x} y2={376} />
        ))}
        {[80, 160, 240, 320].map((y) => (
          <line key={`lh-${y}`} x1={32} y1={y} x2={608} y2={y} />
        ))}
      </g>

      <text
        x="44"
        y="46"
        fill="#5E5A52"
        fontSize="11"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        PLATE 03 / GROUNDED CITATION TETHER
      </text>
      <text
        x="596"
        y="46"
        textAnchor="end"
        fill="#B8321D"
        fontSize="11"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        CITED PASSAGE ONLY
      </text>

      {/* Upper Tutor Q&A Card */}
      <g filter="url(#hiw-shadow-3)">
        <rect
          x="104"
          y="70"
          width="432"
          height="128"
          rx="16"
          fill="#FCFBF8"
          stroke="#D6CFC2"
          strokeWidth="1.25"
        />
        <text
          x="128"
          y="98"
          fill="#B8321D"
          fontSize="10.5"
          fontFamily="var(--font-p3d-mono), monospace"
        >
          GROUNDED TUTOR · NODE: HIPPOCAMPAL REPLAY
        </text>
        <text
          x="128"
          y="122"
          fill="#141413"
          fontSize="13.5"
          fontWeight="600"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          Why does slow-wave sleep strengthen cortical memory traces?
        </text>
        <text
          x="128"
          y="148"
          fill="#4A4741"
          fontSize="12.5"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          Sharp-wave ripples reactivate compressed sequences, driving
        </text>
        <text
          x="128"
          y="168"
          fill="#4A4741"
          fontSize="12.5"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          neocortical plasticity strictly as reported in{" "}
          <tspan fill="#B8321D" fontWeight="600">
            [Page 07, Para 2]
          </tspan>
          .
        </text>
      </g>

      {/* Vertical Vermilion Plumb Line connecting Tutor Card -> Source Sheet */}
      <line
        x1="320"
        y1="198"
        x2="320"
        y2="294"
        stroke="#D9432B"
        strokeWidth="2.2"
      />
      <circle cx="320" cy="198" r="4" fill="#D9432B" />

      {/* Lower Source Sheet with exact sentence highlight */}
      <g filter="url(#hiw-shadow-3)">
        <rect
          x="124"
          y="258"
          width="392"
          height="104"
          rx="12"
          fill="#FAF8F3"
          stroke="#D6CFC2"
          strokeWidth="1.2"
        />
        <text
          x="146"
          y="281"
          fill="#5E5A52"
          fontSize="10.5"
          fontFamily="var(--font-p3d-mono), monospace"
        >
          SOURCE SHEET · PAGE 07, PARAGRAPH 02
        </text>

        <rect
          x="144"
          y="292"
          width="352"
          height="24"
          rx="6"
          fill="#D9432B"
          fillOpacity="0.16"
        />
        <circle cx="320" cy="294" r="4.5" fill="#D9432B" />
        <text
          x="154"
          y="308"
          fill="#141413"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          “Sharp-wave ripples replay waking firing sequences…”
        </text>

        <line
          x1="146"
          y1="332"
          x2="466"
          y2="332"
          stroke="#8A8479"
          strokeOpacity="0.4"
          strokeWidth="1.5"
          strokeDasharray="36 6 24 6 44 6"
          strokeLinecap="round"
        />
        <line
          x1="146"
          y1="346"
          x2="418"
          y2="346"
          stroke="#8A8479"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeDasharray="28 6 42 6 22 6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function MasterPlateSVG() {
  return (
    <svg
      viewBox="0 0 640 400"
      style={{ direction: "ltr" }}
      className="h-auto w-full"
      role="img"
      aria-label="Architectural diagram of Stage 04 Master: an unvisited graph bridge generating an active-recall prompt card alongside its flipped cited verification state"
    >
      <defs>
        <filter id="hiw-shadow-4" x="-12%" y="-12%" width="124%" height="130%">
          <feDropShadow
            dx="0"
            dy="10"
            stdDeviation="10"
            floodColor="#2C261D"
            floodOpacity="0.1"
          />
        </filter>
      </defs>

      <g stroke="#E3DDD2" strokeWidth="1">
        {[80, 160, 240, 320, 400, 480, 560].map((x) => (
          <line key={`mv-${x}`} x1={x} y1={24} x2={x} y2={376} />
        ))}
        {[80, 160, 240, 320].map((y) => (
          <line key={`mh-${y}`} x1={32} y1={y} x2={608} y2={y} />
        ))}
      </g>

      <text
        x="44"
        y="46"
        fill="#5E5A52"
        fontSize="11"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        PLATE 04 / TOPOLOGICAL ACTIVE RECALL
      </text>
      <text
        x="596"
        y="46"
        textAnchor="end"
        fill="#B8321D"
        fontSize="11"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        UNTRAVERSED BRIDGE → QUIZ
      </text>

      {/* Top mini bridge diagram */}
      <line
        x1="210"
        y1="96"
        x2="430"
        y2="96"
        stroke="#D9432B"
        strokeWidth="2"
        strokeDasharray="6 4"
      />
      <circle cx="210" cy="96" r="11" fill="#FCFBF8" stroke="#141413" strokeWidth="1.4" />
      <circle cx="430" cy="96" r="11" fill="#FCFBF8" stroke="#D9432B" strokeWidth="1.8" />
      <text
        x="320"
        y="84"
        textAnchor="middle"
        fill="#B8321D"
        fontSize="10.5"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        UNVISITED EDGE DETECTED
      </text>

      {/* Front prompt card (Left) */}
      <g filter="url(#hiw-shadow-4)">
        <rect
          x="56"
          y="144"
          width="250"
          height="196"
          rx="16"
          fill="#FCFBF8"
          stroke="#D6CFC2"
          strokeWidth="1.25"
        />
        <text
          x="78"
          y="174"
          fill="#5E5A52"
          fontSize="10.5"
          fontFamily="var(--font-p3d-mono), monospace"
        >
          FRONT · PROMPT CARD
        </text>
        <text
          x="78"
          y="204"
          fill="#141413"
          fontSize="13"
          fontWeight="500"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          During slow-wave sleep,
        </text>

        {/* Cloze dashed gap */}
        <rect
          x="78"
          y="216"
          width="148"
          height="26"
          rx="6"
          fill="#D9432B"
          fillOpacity="0.1"
          stroke="#B8321D"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <text
          x="152"
          y="233"
          textAnchor="middle"
          fill="#B8321D"
          fontSize="11.5"
          fontWeight="600"
          fontFamily="var(--font-p3d-mono), monospace"
        >
          [ recall mechanism ]
        </text>

        <text
          x="78"
          y="264"
          fill="#141413"
          fontSize="13"
          fontWeight="500"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          coordinate transfer to cortex.
        </text>

        <rect
          x="78"
          y="294"
          width="104"
          height="28"
          rx="14"
          fill="#F2EEE6"
          stroke="#D6CFC2"
        />
        <text
          x="130"
          y="312"
          textAnchor="middle"
          fill="#141413"
          fontSize="11"
          fontWeight="500"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          Flip to verify
        </text>
      </g>

      {/* Flip arrow */}
      <path
        d="M 314 242 L 328 242"
        stroke="#B8321D"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Back verified card (Right) */}
      <g filter="url(#hiw-shadow-4)">
        <rect
          x="334"
          y="144"
          width="250"
          height="196"
          rx="16"
          fill="#FAF8F3"
          stroke="#B8321D"
          strokeWidth="1.4"
        />
        <text
          x="356"
          y="174"
          fill="#B8321D"
          fontSize="10.5"
          fontWeight="600"
          fontFamily="var(--font-p3d-mono), monospace"
        >
          BACK · VERIFIED PASSAGE ✓
        </text>
        <rect
          x="356"
          y="192"
          width="166"
          height="26"
          rx="6"
          fill="#D9432B"
          fillOpacity="0.18"
        />
        <text
          x="366"
          y="209"
          fill="#141413"
          fontSize="12.5"
          fontWeight="600"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          ✓ Sharp-wave ripples
        </text>
        <text
          x="356"
          y="242"
          fill="#4A4741"
          fontSize="12.5"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          Confirmed directly against
        </text>
        <text
          x="356"
          y="262"
          fill="#4A4741"
          fontSize="12.5"
          fontFamily="var(--font-p3d-sans), sans-serif"
        >
          uploaded PDF · Page 07, Para 02.
        </text>
        <text
          x="356"
          y="312"
          fill="#5E5A52"
          fontSize="11"
          fontFamily="var(--font-p3d-mono), monospace"
        >
          SESSION LOGGED · BRIDGE MARKED
        </text>
      </g>
    </svg>
  );
}

const STAGE_PLATES = [
  CapturePlateSVG,
  ConnectPlateSVG,
  LearnPlateSVG,
  MasterPlateSVG,
] as const;

export default function HowItWorksPage() {
  const rootRef = useRef<HTMLDivElement>(null);

  // Subtle diagram plate entrance below the fold only; above-the-fold text stays 100% opaque from SSR frame 0
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".hiw-plate").forEach((plate) => {
          if (plate.getBoundingClientRect().top < window.innerHeight * 0.92) {
            return;
          }
          gsap.from(plate, {
            y: 18,
            duration: 0.65,
            ease: "power2.out",
            scrollTrigger: {
              trigger: plate,
              start: "top 86%",
              toggleActions: "play none none none",
            },
          });
        });
      });
      return () => mm.revert();
    },
    { scope: rootRef }
  );

  return (
    <div
      ref={rootRef}
      className={`p3d-page ${paperFontVariables} min-h-dvh w-full`}
    >
      <a href="#main-content" className="p3d-skip">
        Skip to main content
      </a>

      <SiteNav />

      <main id="main-content" className="pt-16 sm:pt-[68px]">
        {/* ── ARCHITECTURAL HERO HEADER ── */}
        <section
          aria-labelledby="hiw-hero-heading"
          className="mx-auto max-w-[1360px] border-b border-[#E3DDD2] px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20"
        >
          <div className="grid items-end gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              <h1
                id="hiw-hero-heading"
                className="p3d-serif text-[clamp(2.5rem,6vw,4.6rem)] font-normal leading-[1.03] tracking-[-0.02em] text-[#141413] text-balance"
              >
                From static pages to spatial recall.
              </h1>

              <p className="mt-5 max-w-[54ch] text-[16px] leading-[1.62] text-[#4A4741] sm:text-[17px]">
                Four connected stages turn raw PDFs, Word documents, lecture
                notes, and transcripts into a 3D knowledge graph where every
                node, tutor answer, and flashcard traces back to its source
                sentence.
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
                  href="/"
                  className="p3d-pill-outline min-h-[46px] px-6 text-[14.5px]"
                >
                  Try live on home
                </Link>
              </div>
            </div>

            {/* Right 4-Stage Architectural Jump Ledger */}
            <div className="min-w-0 lg:col-span-5">
              <nav
                aria-label="Walkthrough stages"
                className="p3d-vellum-card rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-center justify-between border-b border-[#E3DDD2] pb-3">
                  <span className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
                    Process Sequence
                  </span>
                  <span className="p3d-mono text-[11.5px] font-medium text-[#B8321D]">
                    01 → 04
                  </span>
                </div>
                <ol className="mt-2 divide-y divide-[#E3DDD2]">
                  {STAGES.map((stage) => (
                    <li key={stage.id}>
                      <a
                        href={`#${stage.id}`}
                        className="flex min-h-[46px] min-w-0 items-center justify-between gap-3 py-2 text-[14px] text-[#141413] no-underline transition-colors hover:text-[#B8321D]"
                      >
                        <span className="flex shrink-0 items-baseline gap-3">
                          <span className="p3d-mono text-[12px] font-medium text-[#B8321D]">
                            {stage.index.slice(0, 2)}
                          </span>
                          <span className="font-semibold">{stage.name}</span>
                        </span>
                        <span className="p3d-mono min-w-0 truncate text-[11.5px] text-[#5E5A52]">
                          {stage.outputLabel}
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </div>
          </div>
        </section>

        {/* ── 4-STAGE EDITORIAL WALKTHROUGH ── */}
        <div className="mx-auto max-w-[1360px] divide-y divide-[#E3DDD2] border-b border-[#E3DDD2]">
          {STAGES.map((stage, idx) => {
            const PlateSVG = STAGE_PLATES[idx];
            const reverseDesktop = idx % 2 === 1;

            return (
              <section
                key={stage.id}
                id={stage.id}
                aria-labelledby={`${stage.id}-heading`}
                style={{ scrollMarginTop: "88px" }}
                className="px-4 py-14 sm:px-8 sm:py-20 lg:px-12 lg:py-24"
              >
                <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
                  {/* Narrative & Specification Column */}
                  <div
                    className={`lg:col-span-5 ${
                      reverseDesktop ? "lg:order-2" : "lg:order-1"
                    }`}
                  >
                    <div className="p3d-mono flex items-center gap-2.5 text-[12px] font-medium text-[#B8321D]">
                      <span>{stage.index}</span>
                      <span
                        aria-hidden="true"
                        className="h-px w-8 bg-[#D6CFC2]"
                      />
                      <span className="text-[#5E5A52]">{stage.outputLabel}</span>
                    </div>

                    <h2
                      id={`${stage.id}-heading`}
                      className="p3d-serif mt-3 text-[clamp(2rem,3.8vw,3rem)] font-normal leading-[1.08] tracking-[-0.015em] text-[#141413] text-balance"
                    >
                      {stage.headline}
                    </h2>

                    <p className="mt-4 max-w-[48ch] text-[15.5px] leading-[1.64] text-[#4A4741]">
                      {stage.summary}
                    </p>

                    {/* Structured Stage I/O Spec Card */}
                    <dl className="p3d-vellum-card mt-6 divide-y divide-[#E3DDD2] rounded-2xl px-4 py-1 text-[13.5px]">
                      <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                        <dt className="p3d-mono shrink-0 text-[11.5px] text-[#5E5A52]">
                          Input
                        </dt>
                        <dd className="font-medium text-[#141413] sm:text-end">
                          {stage.inputLabel}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:justify-between sm:gap-4">
                        <dt className="p3d-mono shrink-0 text-[11.5px] text-[#5E5A52]">
                          Method
                        </dt>
                        <dd className="font-medium text-[#141413] sm:text-end">
                          {stage.mechanismLabel}
                        </dd>
                      </div>
                    </dl>

                    <ul className="mt-5 space-y-2 text-[14px] leading-[1.55] text-[#4A4741]">
                      {stage.notes.map((note) => (
                        <li key={note} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9432B]"
                          />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Bespoke Architectural SVG Plate Column */}
                  <div
                    className={`hiw-plate lg:col-span-7 ${
                      reverseDesktop ? "lg:order-1" : "lg:order-2"
                    }`}
                  >
                    <div className="p3d-vellum-card overflow-hidden rounded-3xl p-3 sm:p-5">
                      <div className="overflow-hidden rounded-2xl border border-[#E3DDD2] bg-[#FAF8F3]">
                        <PlateSVG />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {/* ── CLOSING EDITORIAL CTA ── */}
        <section
          aria-labelledby="hiw-closing-heading"
          className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-24 lg:px-12"
        >
          <div className="p3d-vellum-card rounded-3xl px-6 py-10 text-center sm:px-12 sm:py-14">
            <h2
              id="hiw-closing-heading"
              className="p3d-serif mx-auto max-w-[20ch] text-[clamp(2.15rem,4.8vw,3.75rem)] font-normal leading-[1.05] tracking-[-0.02em] text-[#141413] text-balance"
            >
              Test it on your own PDF before creating an account.
            </h2>
            <p className="mx-auto mt-4 max-w-[50ch] text-[15.5px] leading-[1.6] text-[#4A4741]">
              Drop a PDF or plain-text excerpt directly onto the live stage on
              the home page, or open a full workspace to save multi-source maps,
              tutor threads, and quiz sessions.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className="p3d-pill-outline min-h-[48px] px-7 text-[15px]"
              >
                Try live on home
              </Link>
              <Link
                href="/register"
                className="p3d-pill-solid min-h-[48px] px-7 text-[15px]"
              >
                <span>Get started</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PaperFooter />
    </div>
  );
}
