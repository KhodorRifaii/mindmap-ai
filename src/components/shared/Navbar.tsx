"use client";

import type { User } from "@supabase/supabase-js";
import { LogOut, Bell } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function Navbar({ user }: { user: User }) {
  const { signOut } = useAuth();
  const name = user.user_metadata?.full_name ?? user.email ?? "User";
  const initials = name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="h-14 border-b border-border flex items-center justify-between px-6 bg-background shrink-0">
      <div />
      <div className="flex items-center gap-3">
        <button className="relative w-8 h-8 flex items-center justify-center rounded-md hover:bg-accent transition-colors">
          <Bell className="w-4 h-4 text-muted-foreground" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-medium">
            {initials}
          </div>
          <span className="text-sm text-muted-foreground hidden sm:block">{name}</span>
        </div>
        <button
          onClick={signOut}
          className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-accent transition-colors"
          title="Sign out"
        >
          <LogOut className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>
    </header>
  );
}