"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, Lock, Bell, Trash2, Palette } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/settings",              label: "Profile",       icon: User    },
  { href: "/settings/security",     label: "Security",      icon: Lock    },
  { href: "/settings/notifications",label: "Notifications", icon: Bell    },
  { href: "/settings/appearance",   label: "Appearance",    icon: Palette },
  { href: "/settings/danger",       label: "Danger zone",   icon: Trash2  },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage your account and preferences</p>
      </div>

      <div className="flex gap-8">
        <nav className="w-44 shrink-0 space-y-0.5">
          {tabs.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
                pathname === href
                  ? "bg-accent text-accent-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              )}>
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}