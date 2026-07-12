"use client";

import { useState, useRef, useEffect } from "react";
import type { User } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { Anton } from "next/font/google";
import { gsap } from "gsap";
import { LogOut, Settings, UserIcon, ChevronDown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import MapSearch from "@/components/map/MapSearch";
import NotificationBell from "@/components/NotificationBell";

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

function Avatar({ src, initials, size = 28 }: { src?: string | null; initials: string; size?: number }) {
  const [errored, setErrored] = useState(false);
  const showImg = src && !errored;

  if (showImg) {
    return (
      <img
        src={src}
        alt={initials}
        onError={() => setErrored(true)}
        style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", border: "1px solid rgba(139,92,246,.3)" }}
      />
    );
  }

  return (
    <div
      className="rounded-full flex items-center justify-center font-semibold"
      style={{ width: size, height: size, background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118", fontSize: size * 0.4 }}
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
  const menuRef = useRef<HTMLDivElement>(null);
  const menuPanel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  useEffect(() => {
    if (menuOpen && menuPanel.current)
      gsap.fromTo(menuPanel.current, { opacity: 0, y: -8, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "power2.out" });
  }, [menuOpen]);

  const menuPanelStyle: React.CSSProperties = {
    position: "absolute", right: 0, top: "calc(100% + 10px)", width: 220,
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
        <MapSearch />

        <NotificationBell />

        <div ref={menuRef} style={{ position: "relative" }}>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2 rounded-full pl-1 pr-2 py-1 transition-colors"
            style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(139,92,246,.12)" }}
          >
            <Avatar src={avatarUrl} initials={initials} size={28} />
            <span className="text-sm hidden sm:block" style={{ color: "rgba(196,181,253,.6)" }}>{name}</span>
            <ChevronDown className="w-3.5 h-3.5" style={{ color: "rgba(167,139,250,.5)" }} />
          </button>

          {menuOpen && (
            <div ref={menuPanel} style={menuPanelStyle}>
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