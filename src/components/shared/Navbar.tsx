// Navbar.tsx
"use client";
import type { User } from "@supabase/supabase-js";
import { LogOut, Bell } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function Navbar({ user }: { user: User }) {
  const { signOut } = useAuth();
  const name = user.user_metadata?.full_name ?? user.email ?? "User";
  const initials = name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header
      className="h-14 flex items-center justify-between px-6 shrink-0"
      style={{
        background: "rgba(5,4,16,0.7)",
        borderBottom: "1px solid rgba(139,92,246,0.14)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div />
      <div className="flex items-center gap-3">
        <button
          className="relative w-8 h-8 flex items-center justify-center rounded-md transition-colors"
          style={{ color: "rgba(167,139,250,.6)" }}
          onMouseEnter={e => (e.currentTarget.style.background = "rgba(139,92,246,.1)")}
          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
        >
          <Bell className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold"
            style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", color: "#0a0118" }}
          >
            {initials}
          </div>
          <span className="text-sm hidden sm:block" style={{ color: "rgba(196,181,253,.5)" }}>{name}</span>
        </div>
        <button
          onClick={signOut}
          className="w-8 h-8 flex items-center justify-center rounded-md transition-colors"
          style={{ color: "rgba(167,139,250,.6)" }}
          onMouseEnter={e => (e.currentTarget.style.background = "rgba(248,113,113,.12)")}
          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}