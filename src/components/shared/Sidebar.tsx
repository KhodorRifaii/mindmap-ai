"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Map, BookOpen, Globe, BarChart2, Settings, Sparkles } from "lucide-react";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/maps",      label: "My Maps",   icon: Map },
  { href: "/study",     label: "Study",     icon: BookOpen },
  { href: "/discover",  label: "Discover",  icon: Globe },
  { href: "/analytics", label: "Analytics", icon: BarChart2 },
  { href: "/settings",  label: "Settings",  icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="hidden md:flex flex-col w-56 shrink-0"
      style={{
        background: "rgba(5,4,16,0.55)",
        borderRight: "1px solid rgba(139,92,246,0.14)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        position: "relative",
        zIndex: 20,
      }}
    >
      {/* brand */}
      <div
        className="flex items-center gap-2 px-5 py-4"
        style={{ borderBottom: "1px solid rgba(139,92,246,0.14)" }}
      >
        <Sparkles className="w-5 h-5" style={{ color: "#a78bfa" }} />
        <span
          className="font-semibold text-sm"
          style={{
            background: "linear-gradient(120deg,#a78bfa,#22d3ee)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            letterSpacing: "-.01em",
          }}
        >
          MindMap AI
        </span>
      </div>

      {/* nav */}
      <nav className="flex-1 px-3 py-4" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all"
              style={{
                position: "relative",
                ...(active
                  ? { background: "rgba(139,92,246,.14)", color: "#f0ebff", fontWeight: 500, border: "1px solid rgba(139,92,246,.2)" }
                  : { color: "rgba(196,181,253,.45)", border: "1px solid transparent" }),
              }}
              onMouseEnter={(e) => { if (!active) { e.currentTarget.style.background = "rgba(139,92,246,.06)"; e.currentTarget.style.color = "#c4b5fd"; } }}
              onMouseLeave={(e) => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.45)"; } }}
            >
              {/* active accent bar */}
              {active && (
                <span
                  style={{
                    position: "absolute", left: -1, top: "50%", transform: "translateY(-50%)",
                    width: 3, height: 18, borderRadius: 2,
                    background: "linear-gradient(180deg,#a78bfa,#22d3ee)",
                    boxShadow: "0 0 8px rgba(167,139,250,.6)",
                  }}
                />
              )}
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* footer */}
      <div className="px-5 py-4" style={{ borderTop: "1px solid rgba(139,92,246,0.14)" }}>
        <p className="text-xs" style={{ color: "rgba(167,139,250,.4)" }}>Powered by Claude AI</p>
      </div>
    </aside>
  );
}