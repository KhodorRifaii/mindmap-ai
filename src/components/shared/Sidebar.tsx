"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Map, BookOpen, Globe, BarChart2, Settings, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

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
    <aside className="hidden md:flex flex-col w-56 border-r border-border bg-background shrink-0">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
        <Sparkles className="w-5 h-5 text-primary" />
        <span className="font-semibold text-sm">MindMap AI</span>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
              pathname.startsWith(href) && href !== "/dashboard"
                ? "bg-accent text-accent-foreground font-medium"
                : pathname === href
                ? "bg-accent text-accent-foreground font-medium"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            )}>
            <Icon className="w-4 h-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="px-5 py-4 border-t border-border">
        <p className="text-xs text-muted-foreground">Powered by Claude AI</p>
      </div>
    </aside>
  );
}