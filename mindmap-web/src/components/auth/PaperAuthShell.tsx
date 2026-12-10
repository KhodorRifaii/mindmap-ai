"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import PaperMark from "@/components/paper3d/PaperMark";
import { paperFontVariables } from "@/components/paper3d/fonts";

interface PaperAuthShellProps {
  title: string;
  subtitle: string;
  specimenHeading: string;
  specimenNote: string;
  children: ReactNode;
}

function PaperAuthSpecimenSVG() {
  return (
    <svg
      viewBox="0 0 540 390"
      style={{ direction: "ltr" }}
      className="h-auto w-full"
      role="img"
      aria-label="Editorial paper-and-ink diagram showing stacked document sheets connected by a vermilion citation thread to three spatial concept nodes"
    >
      <defs>
        <radialGradient id="auth-pearl" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#F5F1E8" />
          <stop offset="100%" stopColor="#E2DBCD" />
        </radialGradient>
        <radialGradient id="auth-pearl-active" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFDFB" />
          <stop offset="60%" stopColor="#FCEAE4" />
          <stop offset="100%" stopColor="#E7BEB2" />
        </radialGradient>
        <filter id="auth-sheet-drop" x="-12%" y="-12%" width="124%" height="132%">
          <feDropShadow
            dx="0"
            dy="12"
            stdDeviation="12"
            floodColor="#2C261D"
            floodOpacity="0.12"
          />
        </filter>
      </defs>

      {/* Subtle architectural drafting ticks */}
      <g stroke="#E3DDD2" strokeWidth="1">
        {[60, 130, 200, 270, 340, 410, 480].map((x) => (
          <line key={`ax-${x}`} x1={x} y1="20" x2={x} y2="370" />
        ))}
        {[65, 135, 205, 275, 345].map((y) => (
          <line key={`ay-${y}`} x1="24" y1={y} x2="516" y2={y} />
        ))}
      </g>

      {/* Stacked curling cotton sheets */}
      <g filter="url(#auth-sheet-drop)">
        {[4, 3, 2, 1, 0].map((layer) => {
          const dy = layer * 5.5;
          const dx = layer * -2.6;
          return (
            <path
              key={`auth-sheet-${layer}`}
              d={`M ${94 + dx} ${252 + dy} Q ${254 + dx} ${228 + dy} ${410 + dx} ${216 + dy} L ${462 + dx} ${308 + dy} Q ${304 + dx} ${328 + dy} ${142 + dx} ${348 + dy} Z`}
              fill={layer === 0 ? "#FCFBF7" : "#F4EFE6"}
              stroke="#D6CFC2"
              strokeWidth="1.1"
            />
          );
        })}
      </g>

      {/* Two-column printed text lines + coral passage highlight */}
      {[0, 1, 2, 3, 4].map((row) => {
        const xL = 128 + row * 7;
        const yL = 258 + row * 12.5;
        const xR = 286 + row * 7;
        const yR = 242 + row * 12.5;
        const highlight = row === 1;
        return (
          <g key={`auth-row-${row}`}>
            {highlight ? (
              <line
                x1={xL - 3}
                y1={yL}
                x2={xL + 114}
                y2={yL - 7}
                stroke="#D9432B"
                strokeOpacity="0.22"
                strokeWidth="8.5"
                strokeLinecap="round"
              />
            ) : null}
            <line
              x1={xL}
              y1={yL}
              x2={xL + 110}
              y2={yL - 7}
              stroke={highlight ? "#141413" : "#8A8479"}
              strokeOpacity={highlight ? "0.84" : "0.44"}
              strokeWidth={highlight ? "2.1" : "1.4"}
              strokeDasharray="22 5 32 6 20 5"
              strokeLinecap="round"
            />
            <line
              x1={xR}
              y1={yR}
              x2={xR + 108}
              y2={yR - 7}
              stroke="#8A8479"
              strokeOpacity="0.42"
              strokeWidth="1.4"
              strokeDasharray="28 5 20 5 28 5"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Connecting ink threads */}
      <path
        d="M 126 154 Q 154 118 194 102"
        fill="none"
        stroke="#6E6A63"
        strokeWidth="1.35"
      />
      <path
        d="M 284 118 Q 344 120 398 158"
        fill="none"
        stroke="#D9432B"
        strokeWidth="1.9"
      />
      <path
        d="M 342 262 C 352 214, 378 192, 398 158"
        fill="none"
        stroke="#6E6A63"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />

      {/* Straight vertical vermilion citation tether */}
      <line
        x1="194"
        y1="266"
        x2="194"
        y2="122"
        stroke="#D9432B"
        strokeWidth="2.1"
      />
      <circle cx="194" cy="266" r="4.2" fill="#D9432B" />

      {/* Node 1: Left neighbor */}
      <circle
        cx="126"
        cy="154"
        r="15"
        fill="url(#auth-pearl)"
        stroke="#C8C0B1"
        strokeWidth="1.25"
      />
      <text
        x="126"
        y="184"
        textAnchor="middle"
        fill="#4A4741"
        fontSize="11.5"
        fontWeight="500"
        fontFamily="var(--font-p3d-sans), sans-serif"
      >
        Source claim
      </text>

      {/* Node 2: Primary cited hub */}
      <circle
        cx="194"
        cy="102"
        r="20"
        fill="url(#auth-pearl-active)"
        stroke="#D9432B"
        strokeWidth="2"
      />
      <path
        d="M 214 104 Q 248 108 284 118"
        fill="none"
        stroke="#D9432B"
        strokeWidth="1.9"
      />
      <text
        x="194"
        y="71"
        textAnchor="middle"
        fill="#141413"
        fontSize="12.5"
        fontWeight="600"
        fontFamily="var(--font-p3d-sans), sans-serif"
      >
        Core thesis
      </text>

      {/* Node 3: Mid bridge */}
      <circle
        cx="284"
        cy="118"
        r="15"
        fill="url(#auth-pearl)"
        stroke="#C8C0B1"
        strokeWidth="1.25"
      />
      <text
        x="284"
        y="93"
        textAnchor="middle"
        fill="#4A4741"
        fontSize="11.5"
        fontWeight="500"
        fontFamily="var(--font-p3d-sans), sans-serif"
      >
        Causal bridge
      </text>

      {/* Node 4: Right recall node */}
      <circle
        cx="398"
        cy="158"
        r="17"
        fill="url(#auth-pearl)"
        stroke="#141413"
        strokeWidth="1.35"
      />
      <text
        x="398"
        y="130"
        textAnchor="middle"
        fill="#141413"
        fontSize="11.5"
        fontWeight="600"
        fontFamily="var(--font-p3d-sans), sans-serif"
      >
        Active recall
      </text>

      {/* Citation badge anchored bottom-right of plate */}
      <rect
        x="294"
        y="334"
        width="212"
        height="32"
        rx="16"
        fill="#FCFBF8"
        stroke="#D6CFC2"
      />
      <circle cx="312" cy="350" r="3.5" fill="#D9432B" />
      <text
        x="324"
        y="354"
        fill="#141413"
        fontSize="11"
        fontFamily="var(--font-p3d-mono), monospace"
      >
        Cited · Page 04, Para 02
      </text>
    </svg>
  );
}

export default function PaperAuthShell({
  title,
  subtitle,
  specimenHeading,
  specimenNote,
  children,
}: PaperAuthShellProps) {
  return (
    <div
      className={`p3d-page ${paperFontVariables} min-h-dvh w-full lg:grid lg:grid-cols-12`}
    >
      <a href="#main-content" className="p3d-skip">
        Skip to main content
      </a>

      {/* ── LEFT / PRIMARY FORM COLUMN ── */}
      <div className="flex min-h-dvh flex-col justify-between px-4 py-5 sm:px-8 sm:py-7 lg:col-span-6 lg:px-12 xl:px-16">
        <header className="flex items-center justify-between gap-3">
          <Link
            href="/"
            translate="no"
            className="inline-flex min-h-[44px] items-center gap-2.5 text-[#141413] no-underline"
          >
            <PaperMark size={25} accentCenter />
            <span className="text-[14.5px] font-bold tracking-[0.04em] text-[#141413]">
              MINDMAP<span className="text-[#B8321D]">·</span>AI
            </span>
          </Link>

          <Link
            href="/how-it-works"
            className="p3d-pill-outline min-h-[40px] px-4 text-[13px]"
          >
            How it works
          </Link>
        </header>

        <main
          id="main-content"
          className="mx-auto my-8 w-full max-w-[440px] sm:my-10"
        >
          <div className="rounded-3xl border border-[#D6CFC2] bg-[#FCFBF8]/95 p-6 shadow-[0_18px_44px_-22px_rgba(20,20,19,0.14)] sm:p-8">
            <h1 className="p3d-serif text-[clamp(2rem,3.6vw,2.65rem)] font-normal leading-[1.06] tracking-[-0.018em] text-[#141413] text-balance">
              {title}
            </h1>
            <p className="mt-2 text-[14.5px] leading-[1.56] text-[#4A4741]">
              {subtitle}
            </p>

            <div className="mt-6">{children}</div>
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#5E5A52]">
          <span translate="no">© 2026 MindMap AI</span>
          <div className="flex items-center gap-4">
            <Link
              href="/privacy"
              className="inline-flex min-h-[36px] items-center text-[#5E5A52] no-underline hover:text-[#141413]"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[36px] items-center text-[#5E5A52] no-underline hover:text-[#141413]"
            >
              Terms
            </Link>
          </div>
        </footer>
      </div>

      {/* ── RIGHT EDITORIAL SPECIMEN PANEL (DESKTOP lg:) ── */}
      <aside
        aria-label="Workspace specimen preview"
        className="p3d-drafting-surface hidden border-s border-[#E3DDD2] lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14"
      >
        <div className="flex items-center justify-between border-b border-[#D6CFC2] pb-3.5">
          <span className="p3d-mono text-[11.5px] font-medium text-[#5E5A52]">
            SPECIMEN · ARCHIVAL WORKSPACE
          </span>
          <span className="p3d-mono text-[11.5px] font-medium text-[#B8321D]">
            PDF · DOCX · TXT · <span lang="ar">العربية</span>
          </span>
        </div>

        <div className="my-auto py-8">
          <div className="overflow-hidden rounded-3xl border border-[#D6CFC2] bg-[#FCFBF8]/94 p-4 shadow-[0_20px_48px_-24px_rgba(20,20,19,0.12)] xl:p-6">
            <div className="overflow-hidden rounded-2xl border border-[#E3DDD2] bg-[#FAF8F3]">
              <PaperAuthSpecimenSVG />
            </div>
          </div>

          <div className="mt-7 max-w-[48ch]">
            <h2 className="p3d-serif text-[clamp(1.65rem,2.4vw,2.15rem)] font-normal leading-[1.1] tracking-[-0.015em] text-[#141413] text-balance">
              {specimenHeading}
            </h2>
            <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[#4A4741]">
              {specimenNote}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#D6CFC2] pt-4">
          <span className="p3d-mono rounded-full border border-[#D6CFC2] bg-[#FAF8F3] px-3 py-1 text-[11px] text-[#4A4741]">
            3D Knowledge Graphs
          </span>
          <span className="p3d-mono rounded-full border border-[#D6CFC2] bg-[#FAF8F3] px-3 py-1 text-[11px] text-[#4A4741]">
            Page-Cited AI Tutor
          </span>
          <span className="p3d-mono rounded-full border border-[#D6CFC2] bg-[#FAF8F3] px-3 py-1 text-[11px] text-[#4A4741]">
            Flashcards &amp; Quiz Decks
          </span>
        </div>
      </aside>
    </div>
  );
}
