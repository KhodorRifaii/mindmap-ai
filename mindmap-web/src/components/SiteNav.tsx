"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import PaperMark from "@/components/paper3d/PaperMark";
import { paperFontVariables } from "@/components/paper3d/fonts";

const LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/features", label: "Features" },
] as const;

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function SiteNav({ animateIn: _animateIn = false }: { animateIn?: boolean }) {
  void _animateIn;
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const drawerId = useId();
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath !== null && drawerPath === pathname;

  const closeDrawer = useCallback(() => {
    setDrawerPath(null);
    requestAnimationFrame(() => {
      toggleBtnRef.current?.focus();
    });
  }, []);

  // Escape, Tab/Shift+Tab focus trap, & body scroll lock while mobile drawer is open (Rami #6)
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDrawer();
        return;
      }
      if (e.key === "Tab") {
        const panel = drawerPanelRef.current;
        if (!panel) return;
        const focusables = Array.from(
          panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !panel.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !panel.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 640) setDrawerPath(null);
    };

    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen, closeDrawer]);

  return (
    <>
      <header
        ref={navRef}
        className={`p3d-nav ${paperFontVariables} fixed inset-x-0 top-0 z-40 border-b border-[#E3DDD2] bg-[#F2EEE6]/95 backdrop-blur-md`}
      >
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-2 px-3 sm:h-[68px] sm:gap-4 sm:px-8 lg:px-12">
          {/* Left: Geometric molecule mark + MINDMAP·AI */}
          <Link
            href="/"
            translate="no"
            className="p3d-nav-anim inline-flex min-h-[44px] min-w-0 shrink items-center gap-2 text-[#141413] no-underline sm:gap-2.5"
          >
            <PaperMark size={24} className="text-[#141413] sm:h-[26px] sm:w-[26px]" />
            <span className="truncate text-[13.5px] font-bold tracking-[0.04em] text-[#141413] sm:text-[15px]">
              MINDMAP<span className="text-[#B8321D]">·</span>AI
            </span>
          </Link>

          {/* Center links (desktop / tablet >= 640px) */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 sm:flex md:gap-9"
          >
            {LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className="p3d-nav-anim p3d-nav-link inline-flex min-h-[44px] items-center"
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right actions (>= 640px) */}
          <div className="hidden items-center gap-2.5 sm:flex">
            <Link
              href="/login"
              className="p3d-nav-anim p3d-pill-outline min-h-[40px] px-4 text-[13.5px]"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="p3d-nav-anim p3d-pill-solid min-h-[40px] px-4.5 text-[13.5px]"
            >
              Get started
            </Link>
          </div>

          {/* Mobile compact CTA + Drawer button (< 640px, verified fit down to 320px) */}
          <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:hidden">
            <Link
              href="/register"
              className="p3d-pill-solid min-h-[44px] px-3 text-[12.5px] whitespace-nowrap"
            >
              Get started
            </Link>
            <button
              ref={toggleBtnRef}
              type="button"
              aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              onClick={() =>
                setDrawerPath((prev) => (prev === pathname ? null : pathname))
              }
              className="p3d-pill-outline inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center p-0"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
              >
                {drawerOpen ? (
                  <path
                    d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M3 5.25H15M3 9H15M3 12.75H15"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer (< 640px) */}
      {drawerOpen ? (
        <div
          id={drawerId}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className={`p3d-drawer ${paperFontVariables} fixed inset-0 z-50 sm:hidden`}
          style={{ overscrollBehavior: "contain" }}
        >
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className="absolute inset-0 bg-[#141413]/35 backdrop-blur-[2px]"
          />
          <div
            ref={drawerPanelRef}
            className="absolute inset-x-0 top-0 border-b border-[#D6CFC2] bg-[#F2EEE6] px-4 pt-3 pb-6 shadow-[0_18px_40px_-16px_rgba(20,20,19,0.22)]"
          >
            <div className="flex h-12 items-center justify-between border-b border-[#E3DDD2] pb-2">
              <Link
                href="/"
                translate="no"
                onClick={() => setDrawerPath(null)}
                className="inline-flex min-h-[44px] items-center gap-2 text-[#141413] no-underline"
              >
                <PaperMark size={22} />
                <span className="text-[13.5px] font-bold tracking-[0.04em]">
                  MINDMAP<span className="text-[#B8321D]">·</span>AI
                </span>
              </Link>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Close navigation menu"
                onClick={closeDrawer}
                className="p3d-pill-outline inline-flex h-[44px] w-[44px] items-center justify-center p-0"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <nav aria-label="Mobile" className="mt-3 flex flex-col gap-1">
              {LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setDrawerPath(null)}
                    className={`flex min-h-[46px] items-center justify-between rounded-xl px-3.5 text-[15px] font-medium no-underline transition-colors ${
                      active
                        ? "bg-[#FAF8F3] text-[#141413] border border-[#D6CFC2]"
                        : "text-[#141413] hover:bg-[#FAF8F3]/70"
                    }`}
                  >
                    <span>{link.label}</span>
                    <span aria-hidden="true" className="text-[#4A4741]">
                      →
                    </span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#E3DDD2] pt-4">
              <Link
                href="/login"
                onClick={() => setDrawerPath(null)}
                className="p3d-pill-outline min-h-[44px] px-3 text-[14px]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                onClick={() => setDrawerPath(null)}
                className="p3d-pill-solid min-h-[44px] px-3 text-[14px]"
              >
                Get started
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
