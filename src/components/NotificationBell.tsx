"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { Bell, GitFork, MessageSquare, Users, Sparkles, Check } from "lucide-react";

interface Notification {
  id: string;
  type: "comment" | "fork" | "invite" | "ai_ready";
  message: string;
  link?: string | null;
  read: boolean;
  createdAt: string;
}

const ICONS = {
  comment: MessageSquare,
  fork: GitFork,
  invite: Users,
  ai_ready: Sparkles,
} as const;

function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.notifications ?? []);
      setUnread(data.unread ?? 0);
    } catch {}
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  useEffect(() => {
    if (open && panelRef.current)
      gsap.fromTo(panelRef.current, { opacity: 0, y: -8, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "power2.out" });
  }, [open]);

  const markAllRead = async () => {
    setUnread(0);
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    try { await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) }); } catch {}
  };

  const openItem = async (n: Notification) => {
    setOpen(false);
    if (!n.read) {
      setItems((prev) => prev.map((x) => x.id === n.id ? { ...x, read: true } : x));
      setUnread((u) => Math.max(0, u - 1));
      try { await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: n.id }) }); } catch {}
    }
    if (n.link) router.push(n.link);
  };

  const panelStyle: React.CSSProperties = {
    position: "absolute", right: 0, top: "calc(100% + 10px)", width: 300,
    background: "rgba(8,4,18,0.97)", border: "1px solid rgba(139,92,246,.2)",
    borderRadius: 14, boxShadow: "0 24px 50px -20px rgba(124,58,237,.4)",
    overflow: "hidden", zIndex: 50, backdropFilter: "blur(16px)",
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
        style={{ color: "rgba(167,139,250,.6)" }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.1)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span style={{ position: "absolute", top: 5, right: 6, minWidth: 14, height: 14, padding: "0 3px", borderRadius: 99, background: "linear-gradient(120deg,#a78bfa,#22d3ee)", boxShadow: "0 0 6px rgba(167,139,250,.8)", fontSize: 9, fontWeight: 700, color: "#0a0118", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div ref={panelRef} style={panelStyle}>
          <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: "1px solid rgba(139,92,246,.14)" }}>
            <span className="text-sm font-semibold" style={{ color: "#f0ebff" }}>Notifications</span>
            {unread > 0 && (
              <button onClick={markAllRead} className="flex items-center gap-1 text-xs" style={{ color: "#a78bfa", background: "none", border: "none", cursor: "pointer" }}>
                <Check className="w-3 h-3" /> Mark all read
              </button>
            )}
          </div>

          <div style={{ maxHeight: 340, overflowY: "auto" }}>
            {items.length === 0 ? (
              <div style={{ padding: "2.5rem 1rem", textAlign: "center" }}>
                <Bell className="w-7 h-7 mx-auto mb-2" style={{ color: "rgba(167,139,250,.25)" }} />
                <p className="text-xs" style={{ color: "rgba(196,181,253,.4)" }}>No notifications yet</p>
              </div>
            ) : (
              items.map((n) => {
                const Icon = ICONS[n.type] ?? Bell;
                return (
                  <button
                    key={n.id}
                    onClick={() => openItem(n)}
                    className="w-full px-4 py-3 flex items-start gap-3 text-left transition-colors"
                    style={{ borderBottom: "1px solid rgba(139,92,246,.08)", background: n.read ? "transparent" : "rgba(139,92,246,.05)", border: "none", cursor: "pointer" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(139,92,246,.1)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = n.read ? "transparent" : "rgba(139,92,246,.05)")}
                  >
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 30, height: 30, borderRadius: 8, background: "rgba(139,92,246,.14)", flexShrink: 0 }}>
                      <Icon className="w-3.5 h-3.5" style={{ color: "#a78bfa" }} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p className="text-xs leading-snug" style={{ color: n.read ? "rgba(196,181,253,.6)" : "#f0ebff" }}>{n.message}</p>
                      <p className="text-[10px] mt-1" style={{ color: "rgba(196,181,253,.4)" }}>{timeAgo(n.createdAt)}</p>
                    </div>
                    {!n.read && <span style={{ marginTop: 5, width: 6, height: 6, borderRadius: "50%", flexShrink: 0, background: "linear-gradient(120deg,#a78bfa,#22d3ee)" }} />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}