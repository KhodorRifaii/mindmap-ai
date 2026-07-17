import {
  LayoutDashboard, Map, BookOpen, History, Globe, BarChart2, Settings,
} from "lucide-react";

export const navSections = [
  {
    title: null as string | null,
    links: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/maps", label: "My Maps", icon: Map },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: "/study", label: "Study", icon: BookOpen },
      { href: "/quiz/history", label: "Quiz History", icon: History },
      { href: "/explore", label: "Explore", icon: Globe },
    ],
  },
  {
    title: "Insights",
    links: [
      { href: "/analytics", label: "Analytics", icon: BarChart2 },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}