"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import MoleculeLogo from "@/components/MoleculeLogo";

const LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/features", label: "Features" },
];

export default function SiteNav({ animateIn = false }: { animateIn?: boolean }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (animateIn) {
        gsap.set(".nav-item", { opacity: 0, y: -12 });
        gsap.to(".nav-item", {
          opacity: 1, y: 0, duration: 0.8, stagger: 0.07,
          delay: 0.2, ease: "power3.out",
        });
      }
    }, navRef);

    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const down = y > last && y > 120;
      gsap.to(navRef.current, {
        yPercent: down ? -130 : 0,
        duration: 0.5,
        ease: "power3.out",
        overwrite: "auto",
      });
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      ctx.revert();
    };
  }, [animateIn]);

  return (
    <header
      ref={navRef}
      className="fixed left-0 right-0 top-0 z-40 flex items-center justify-between px-7 pt-7 sm:px-12"
    >
      <Link
        href="/"
        className="nav-item flex items-center gap-2.5 text-[15px] font-extrabold tracking-[-0.04em] text-[#ede9fe]"
      >
        <MoleculeLogo size={32} spin />
        MINDMAP<span className="text-violet-400">·AI</span>
      </Link>

      <nav className="flex items-center gap-6 sm:gap-7">
        {LINKS.map((l) => {
          const active = pathname === l.href;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`nav-item group relative hidden text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors sm:block ${
                active ? "text-violet-100" : "text-violet-300/50 hover:text-violet-100"
              }`}
            >
              {l.label}
              <span
                className={`absolute -bottom-1.5 left-0 h-px w-full origin-left bg-gradient-to-r from-violet-400 to-cyan-300 transition-transform duration-300 ${
                  active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                }`}
              />
            </Link>
          );
        })}

        <Link
          href="/login"
          className="nav-item mm-btn rounded-full border border-violet-500/25 bg-violet-500/5 px-5 py-2 text-[12px] font-semibold tracking-[0.04em] text-violet-200/70 backdrop-blur-md transition-colors hover:border-violet-400/50 hover:text-violet-100"
        >
          Sign in
        </Link>
      </nav>
    </header>
  );
}