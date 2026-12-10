"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";
const KEY = "rd-theme";

function currentTheme(): Theme {
  const el = document.querySelector<HTMLElement>(".rd");
  const set = el?.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", onChange);
  window.addEventListener(KEY, onChange);
  return () => {
    mq.removeEventListener("change", onChange);
    window.removeEventListener(KEY, onChange);
  };
}

/** Light/dark switch for the preview. Defaults to the OS setting. */
export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, currentTheme, () => null);

  useEffect(() => {
    const stored = localStorage.getItem(KEY);
    const el = document.querySelector<HTMLElement>(".rd");
    if (el && !el.dataset.theme && (stored === "light" || stored === "dark")) {
      el.dataset.theme = stored;
      window.dispatchEvent(new Event(KEY));
    }
  }, []);

  function toggle() {
    const next: Theme = currentTheme() === "dark" ? "light" : "dark";
    const el = document.querySelector<HTMLElement>(".rd");
    if (el) el.dataset.theme = next;
    localStorage.setItem(KEY, next);
    window.dispatchEvent(new Event(KEY));
  }

  const label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="inline-flex size-11 items-center justify-center rounded-full text-rd-soft transition-colors hover:bg-rd-sunk hover:text-rd-ink"
    >
      {theme === "dark" ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
    </button>
  );
}
