import Link from "next/link";
import { BarChart2, BookOpen, Globe, History, LayoutDashboard, Map, Plus, Settings } from "lucide-react";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

// Same sections as src/lib/navSections.ts; preview screens link to /preview/*.
const nav = [
  { href: "/preview/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/preview/map", label: "My maps", icon: Map },
  { href: "/study", label: "Study", icon: BookOpen },
  { href: "/quiz/history", label: "Quiz history", icon: History },
  { href: "/explore", label: "Explore", icon: Globe },
  { href: "/analytics", label: "Analytics", icon: BarChart2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

const mobileNav = [nav[0], nav[1], nav[2], nav[5]];

export function AppShell({ active, mobileAction, children }: { active: string; mobileAction?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="hidden border-e border-rd-line bg-rd-surface lg:block">
        <div className="sticky top-0 flex h-dvh flex-col px-4 py-5">
        <div className="px-2">
          <Logo href="/preview" />
        </div>
        <nav aria-label="App" className="mt-8 flex flex-col gap-0.5">
          {nav.map(({ href, label, icon: Icon }) => {
            const on = href === active;
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex h-10 items-center gap-3 rounded-lg px-3 text-[0.95rem] transition-colors ${
                  on ? "bg-rd-cobalt-tint font-bold text-rd-ink" : "text-rd-soft hover:bg-rd-sunk hover:text-rd-ink"
                }`}
              >
                <Icon className="size-[18px]" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-rd-line px-2 pt-4">
          <span className="flex items-center gap-2 text-sm">
            <span className="flex size-8 items-center justify-center rounded-full bg-rd-mark text-xs font-bold text-rd-on-mark" aria-hidden="true">LM</span>
            Lina Mansour
          </span>
          <ThemeToggle />
        </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-rd-line bg-rd-paper/95 px-4 py-2 backdrop-blur lg:hidden">
          <Logo href="/preview" />
          <ThemeToggle />
        </header>
        <main id="main" className="flex-1">{children}</main>
        {/* Phones: the screen's primary action sits right above the tab bar, within thumb reach. */}
        <div className="sticky bottom-0 z-30 lg:hidden">
        {mobileAction ? <section aria-label="Next step" className="border-t border-rd-line bg-rd-paper/95 px-4 py-3 backdrop-blur">{mobileAction}</section> : null}
        <nav
          aria-label="App"
          className="grid grid-cols-5 border-t border-rd-line bg-rd-surface pb-[env(safe-area-inset-bottom)]"
        >
          {mobileNav.slice(0, 2).map((item) => <MobileItem key={item.href} {...item} active={active} />)}
          <Link href="/preview/dashboard#new-map" className="flex flex-col items-center justify-center gap-0.5 py-2 text-xs font-bold text-rd-ink">
            <span className="flex size-9 items-center justify-center rounded-full bg-rd-cobalt text-rd-on-cobalt"><Plus className="size-5" aria-hidden="true" /></span>
            New map
          </Link>
          {mobileNav.slice(2).map((item) => <MobileItem key={item.href} {...item} active={active} />)}
        </nav>
        </div>
      </div>
    </div>
  );
}

function MobileItem({ href, label, icon: Icon, active }: (typeof nav)[number] & { active: string }) {
  const on = href === active;
  return (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs ${on ? "font-bold text-rd-cobalt" : "text-rd-soft"}`}
    >
      <Icon className="size-5" aria-hidden="true" />
      {label}
    </Link>
  );
}
