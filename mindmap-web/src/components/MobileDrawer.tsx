"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anton } from "next/font/google";
import { X } from "lucide-react";
import MoleculeLogo from "@/components/MoleculeLogo";
import { navSections, isNavActive } from "@/lib/navSections";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

export default function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const prevPath = useRef(pathname);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (pathname !== prevPath.current) {
      prevPath.current = pathname;
      if (open) onClose();
    }
  }, [pathname, open, onClose]);

  return (
    <div
      aria-hidden={!open}
      style={{
        position: "fixed", inset: 0, zIndex: 60,
        pointerEvents: open ? "auto" : "none",
      }}
      className="md:hidden"
    >
      <div
        onClick={onClose}
        style={{
          position: "absolute", inset: 0,
          background: "rgba(4,3,8,0.72)",
          opacity: open ? 1 : 0,
          transition: "opacity .28s ease",
        }}
      />
      <aside
        style={{
          position: "absolute", top: 0, left: 0, bottom: 0, width: "min(82vw, 300px)",
          display: "flex", flexDirection: "column",
          background: "linear-gradient(180deg, rgba(12,8,24,1), rgba(6,4,12,1))",
          borderRight: "1px solid rgba(139,92,246,0.2)",
          boxShadow: "0 0 60px -10px rgba(124,58,237,.5)",
          transform: open ? "translateX(0)" : "translateX(-100%)",
          transition: "transform .3s cubic-bezier(.4,0,.2,1)",
          willChange: "transform",
        }}
      >
        <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: "1px solid rgba(139,92,246,0.14)" }}>
          <div className="flex items-center gap-2.5">
            <MoleculeLogo size={28} spin />
            <span className={anton.className} style={{ fontSize: "1rem", textTransform: "uppercase", letterSpacing: "0.01em", color: "#f0ebff" }}>
              MINDMAP<span style={{ color: "#a78bfa" }}>·AI</span>
            </span>
          </div>
          <button onClick={onClose} aria-label="Close menu"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 10, background: "rgba(255,255,255,.04)", border: "1px solid rgba(139,92,246,.16)", color: "rgba(196,181,253,.7)", cursor: "pointer" }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4" style={{ display: "flex", flexDirection: "column", gap: 6, overflowY: "auto" }}>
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
                    onClick={onClose}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all"
                    style={{
                      position: "relative",
                      ...(active
                        ? { background: "rgba(139,92,246,.16)", color: "#f0ebff", fontWeight: 500, border: "1px solid rgba(139,92,246,.24)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.05)" }
                        : { color: "rgba(196,181,253,.55)", border: "1px solid transparent" }),
                    }}
                  >
                    {active && (
                      <span style={{ position: "absolute", left: -1, top: "50%", transform: "translateY(-50%)", width: 3, height: 18, borderRadius: 2, background: "linear-gradient(180deg,#a78bfa,#22d3ee)", boxShadow: "0 0 8px rgba(167,139,250,.6)" }} />
                    )}
                    <Icon className="w-4 h-4 shrink-0" style={active ? { color: "#c4b5fd" } : undefined} />
                    {label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="px-5 py-3" style={{ borderTop: "1px solid rgba(139,92,246,0.1)", fontSize: ".62rem", color: "rgba(139,92,246,.3)", letterSpacing: ".05em" }}>
          v1.0.0 · MindMap AI
        </div>
      </aside>
    </div>
  );
}