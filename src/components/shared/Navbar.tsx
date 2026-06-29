"use client";

import { useState, useRef, useEffect } from "react";
import type { User } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import { LogOut, Bell, Search, Settings, UserIcon, ChevronDown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const ROUTE_TITLES: Record<string, string> = {
  dashboard: "Dashboard",
  maps: "My Maps",
  study: "Study",
  quiz: "Quiz",
  explore: "Explore",
  analytics: "Analytics",
  settings: "Settings",
};

const NOTES = [
  { id: 1, text: "Your photosynthesis quiz is ready", time: "2m ago", unread: true },
  { id: 2, text: "Map “Software Engineer notes” generated", time: "1h ago", unread: true },
  { id: 3, text: "Weekly study summary available", time: "1d ago", unread: false },
];

function Avatar({ src, initials, size = 28 }: { src?: string | null; initials: string; size?: number }) {
  const [errored, setErrored] = useState(false);
  const showImg = src && !errored;

  if (showImg) {
    return (
      <img
        src={src}
        alt={initials}
        onError={() => setErrored(true)}
        style={{
          width: size, height: size, borderRadius: "50%", objectFit: "cover",
          border: "1px solid rgba(139,92,246,.3)",
        }}
      />
    );
  }

  return (
    <div
      className="rounded-full flex items-center justify-center font-semibold"
      style={{
        width: size, height: size,
        background: "linear-gradient(120deg,#a78bfa,#22d3ee)",
        color: "#0a0118",
        fontSize: size * 0.4,
      }}
    >
      {initials}
    </div>
  );
}

export default function Navbar({ user }: { user: User }) {
  const { signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const name = user.user_metadata?.full_name ?? user.email ?? "User";
  const avatarUrl = user.user_metadata?.avatar_url ?? user.user_metadata?.picture ?? null;
  const initials = name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  const seg = pathname.split("/").filter(Boolean)[0] ?? "dashboard";
  const title = ROUTE_TITLES[seg] ?? "MindMap AI";

  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [query, setQuery] = useState("");
  const unread = NOTES.filter((n) => n.unread).length;

  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const menuPanel = useRef<HTMLDivElement>(null);
  const notifPanel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  useEffect(() => {
    if (menuOpen && menuPanel.current)
      gsap.fromTo(menuPanel.current, { opacity: 0, y: -8, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "power2.out" });
  }, [menuOpen]);
  useEffect(() => {
    if (notifOpen && notifPanel.current)
      gsap.fromTo(notifPanel.current, { opacity: 0, y: -8, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "power2.out" });
  }, [notifOpen]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) router.push(`/maps?q=${encodeURIComponent(q)}`);
  };

  const panelStyle: React.CSSProperties = {
    position: "absolute", right: 0, top: "calc(100% + 10px)", width: 260,
    background: "rgba(8,4,18,0.97)", border: "1px solid rgba(139,92,246,.2)",
    borderRadius: 14, boxShadow: "0 24px 50px -20px rgba(124,58,237,.4)",
    overflow: "hidden", zIndex: 50, backdropFilter: "blur(16px)",
  };

  return (
    <header
      className="h-14 flex items-center justify-between px-6 shrink-0"
      style={{
        background: "rgba(4,3,8,0.6)",
        borderBottom: "1px solid rgba(139,92,246,0.14)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        position: "relative",
        zIndex: 20,
      }}
    >
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(180deg, rgba(255,255,255,0.03), transparent 60%)" }} />

      <div className="flex items-center gap-2" style={{ position: "relative" }}>
        <span
          className={anton.className}
          style={{ fontSize: "1.05rem", textTransform: "uppercase", letterSpacing: "0.01em", color: "#f0ebff" }}
        >
          {title}
        </span>
      </div>

      <div className="flex items-center gap-3" style={{ position: "relative" }}>
        <form onSubmit={onSearch} className="hidden md:flex items-center gap-2 rounded-lg px-3 py-1.5"
          style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.12)" }}>
          <Search className="w-3.5 h-3.5" style={{ color: "rgba(167,139,250,.5)" }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search maps…"
            className="bg-transparent text-sm outline-none"
            style={{ color: "#f0ebff", width: 150 }}
          />
        </form>

        <div ref={notifRef} style={{ position: "relative" }}>
          <button
            onClick={() => { setNotifOpen((o) => !o); setMenuOpen(false); }}
            className="relative w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
            style={{ color: "rgba(167,139,250,.6)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.1)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unread > 0 && (
              <span style={{ position: "absolute", top: 6, right: 7, width: 6, height: 6, borderRadius: "50%", background: "linear-gradient(120deg,#a78bfa,#22d3ee)", boxShadow: "0 0 6px rgba(167,139,250,.8)" }} />
            )}
          </button>

          {notifOpen && (
            <div ref={notifPanel} style={panelStyle}>
              <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: "1px solid rgba(139,92,246,.14)" }}>
                <span className="text-sm font-semibold" style={{ color: "#f0ebff" }}>Notifications</span>
                {unread > 0 && <span className="text-xs" style={{ color: "#a78bfa" }}>{unread} new</span>}
              </div>
              <div style={{ maxHeight: 280, overflowY: "auto" }}>
                {NOTES.map((n) => (
                  <div key={n.id} className="px-4 py-3 flex items-start gap-2.5" style={{ borderBottom: "1px solid rgba(139,92,246,.08)" }}>
                    <span style={{ marginTop: 5, width: 6, height: 6, borderRadius: "50%", flexShrink: 0, background: n.unread ? "linear-gradient(120deg,#a78bfa,#22d3ee)" : "rgba(196,181,253,.25)" }} />
                    <div>
                      <p className="text-xs leading-snug" style={{ color: n.unread ? "#f0ebff" : "rgba(196,181,253,.55)" }}>{n.text}</p>
                      <p className="text-[10px] mt-1" style={{ color: "rgba(196,181,253,.4)" }}>{n.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div ref={menuRef} style={{ position: "relative" }}>
          <button
            onClick={() => { setMenuOpen((o) => !o); setNotifOpen(false); }}
            className="flex items-center gap-2 rounded-full pl-1 pr-2 py-1 transition-colors"
            style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.12)" }}
          >
            <Avatar src={avatarUrl} initials={initials} size={28} />
            <span className="text-sm hidden sm:block" style={{ color: "rgba(196,181,253,.6)" }}>{name}</span>
            <ChevronDown className="w-3.5 h-3.5" style={{ color: "rgba(167,139,250,.5)" }} />
          </button>

          {menuOpen && (
            <div ref={menuPanel} style={{ ...panelStyle, width: 220 }}>
              <div className="px-4 py-3 flex items-center gap-3" style={{ borderBottom: "1px solid rgba(139,92,246,.14)" }}>
                <Avatar src={avatarUrl} initials={initials} size={36} />
                <div style={{ minWidth: 0 }}>
                  <p className="text-sm font-semibold truncate" style={{ color: "#f0ebff" }}>{name}</p>
                  <p className="text-xs truncate" style={{ color: "rgba(196,181,253,.45)" }}>{user.email}</p>
                </div>
              </div>
              <div className="py-1">
                <MenuItem icon={UserIcon} label="Profile" onClick={() => { setMenuOpen(false); router.push("/settings"); }} />
                <MenuItem icon={Settings} label="Settings" onClick={() => { setMenuOpen(false); router.push("/settings"); }} />
              </div>
              <div className="py-1" style={{ borderTop: "1px solid rgba(139,92,246,.14)" }}>
                <MenuItem icon={LogOut} label="Sign out" danger onClick={() => { setMenuOpen(false); signOut(); }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function MenuItem({ icon: Icon, label, onClick, danger = false }: {
  icon: React.ElementType; label: string; onClick: () => void; danger?: boolean;
}) {
  const base = danger ? "#f87171" : "rgba(196,181,253,.7)";
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm transition-colors"
      style={{ color: base, background: "transparent" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = danger ? "rgba(248,113,113,.1)" : "rgba(139,92,246,.1)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <Icon className="w-4 h-4" /> {label}
    </button>
  );
}