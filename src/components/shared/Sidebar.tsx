// Sidebar.tsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Map, BookOpen, Globe, BarChart2, Settings, Sparkles } from "lucide-react";

const links = [
  { href: "/dashboard",  label: "Dashboard",  icon: LayoutDashboard },
  { href: "/maps",       label: "My Maps",    icon: Map },
  { href: "/study",      label: "Study",      icon: BookOpen },
  { href: "/discover",   label: "Discover",   icon: Globe },
  { href: "/analytics",  label: "Analytics",  icon: BarChart2 },
  { href: "/settings",   label: "Settings",   icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="hidden md:flex flex-col w-56 shrink-0"
      style={{
        background: "rgba(5,4,16,0.7)",
        borderRight: "1px solid rgba(139,92,246,0.14)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div
        className="flex items-center gap-2 px-5 py-4"
        style={{ borderBottom: "1px solid rgba(139,92,246,0.14)" }}
      >
        <Sparkles className="w-5 h-5" style={{ color: "#a78bfa" }} />
        <span
          className="font-semibold text-sm"
          style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}
        >
          MindMap AI
        </span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all"
              style={
                active
                  ? { background: "rgba(139,92,246,.14)", color: "#e9e3ff", fontWeight: 500, border: "1px solid rgba(139,92,246,.2)" }
                  : { color: "rgba(196,181,253,.45)", border: "1px solid transparent" }
              }
              onMouseEnter={e => { if (!active) { e.currentTarget.style.background = "rgba(139,92,246,.06)"; e.currentTarget.style.color = "#c4b5fd"; } }}
              onMouseLeave={e => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.45)"; } }}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-5 py-4" style={{ borderTop: "1px solid rgba(139,92,246,0.14)" }}>
        <p className="text-xs" style={{ color: "rgba(167,139,250,.4)" }}>Powered by Claude AI</p>
      </div>
    </aside>
  );
}