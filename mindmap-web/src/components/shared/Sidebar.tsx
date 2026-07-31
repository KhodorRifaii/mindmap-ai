"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anton } from "next/font/google";
import MoleculeLogo from "@/components/MoleculeLogo";
import { navSections, isNavActive } from "@/lib/navSections";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const ACCENT = "var(--user-accent, #a78bfa)";

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="hidden md:flex flex-col w-56 shrink-0"
      style={{
        background: "linear-gradient(180deg, rgba(8,5,16,0.72), rgba(4,3,8,0.6))",
        borderRight: "1px solid rgba(139,92,246,0.14)",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        position: "relative",
        zIndex: 20,
      }}
    >
      <div className="pointer-events-none" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(139,92,246,0.05), transparent 30%)" }} />

      <div
        className="flex items-center gap-2.5 px-5 py-3.5"
        style={{ borderBottom: "1px solid rgba(139,92,246,0.14)", position: "relative" }}
      >
        <MoleculeLogo size={30} spin />
        <span
          className={anton.className}
          style={{ fontSize: "1rem", letterSpacing: "0.01em", textTransform: "uppercase", color: "#f0ebff" }}
        >
          MINDMAP<span style={{ color: ACCENT }}>·AI</span>
        </span>
      </div>

      <nav className="flex-1 px-3 py-4" style={{ display: "flex", flexDirection: "column", gap: 6, overflowY: "auto", position: "relative" }}>
        {navSections.map((section, si) => (
          <div key={si} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {section.title && (
              <p style={{ fontSize: ".62rem", fontWeight: 600, letterSpacing: ".12em", textTransform: "uppercase", color: "rgba(167,139,250,.38)", padding: "12px 12px 5px" }}>
                {section.title}
              </p>
            )}
            {section.links.map(({ href, label, icon: Icon }) => {
              const active = isNavActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all"
                  style={{
                    position: "relative",
                    ...(active
                      ? { background: "color-mix(in oklab, var(--user-accent, #a78bfa) 16%, transparent)", color: "#f0ebff", fontWeight: 500, border: "1px solid color-mix(in oklab, var(--user-accent, #a78bfa) 24%, transparent)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.05), 0 8px 20px -12px rgba(124,58,237,.6)" }
                      : { color: "rgba(196,181,253,.45)", border: "1px solid transparent" }),
                  }}
                  onMouseEnter={(e) => { if (!active) { e.currentTarget.style.background = "color-mix(in oklab, var(--user-accent, #a78bfa) 7%, transparent)"; e.currentTarget.style.color = "#c4b5fd"; } }}
                  onMouseLeave={(e) => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.45)"; } }}
                >
                  {active && (
                    <span style={{ position: "absolute", left: -1, top: "50%", transform: "translateY(-50%)", width: 3, height: 18, borderRadius: 2, background: `linear-gradient(180deg, ${ACCENT}, #22d3ee)`, boxShadow: "0 0 8px rgba(167,139,250,.6)" }} />
                  )}
                  <Icon className="w-4 h-4 shrink-0" style={active ? { color: ACCENT } : undefined} />
                  {label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="px-5 py-3" style={{ borderTop: "1px solid rgba(139,92,246,0.1)", fontSize: ".62rem", color: "rgba(139,92,246,.3)", letterSpacing: ".05em", position: "relative" }}>
        v1.0.0 · MindMap AI
      </div>
    </aside>
  );
}