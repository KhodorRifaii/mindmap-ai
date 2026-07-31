"use client";

import { useState, useEffect } from "react";
import { gsap } from "gsap";
import { Monitor, Sun, Moon, Check } from "lucide-react";

const themes = [
  { id: "system", label: "System", icon: Monitor },
  { id: "light",  label: "Light",  icon: Sun     },
  { id: "dark",   label: "Dark",   icon: Moon    },
];
const accents = [
  { id: "violet", label: "Violet", color: "#a78bfa" },
  { id: "blue",   label: "Blue",   color: "#38bdf8" },
  { id: "green",  label: "Green",  color: "#34d399" },
  { id: "rose",   label: "Rose",   color: "#fb7185" },
  { id: "orange", label: "Orange", color: "#fb923c" },
];
const densities = [
  { id: "compact", label: "Compact", desc: "Less space, more content" },
  { id: "default", label: "Default", desc: "Balanced spacing"         },
  { id: "relaxed", label: "Relaxed", desc: "More whitespace"          },
];

const STORAGE_KEY = "mm-appearance";

function applyAppearance(theme: string, accent: string, density: string) {
  const root = document.documentElement;

  const resolvedTheme =
    theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme;

  if (resolvedTheme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  root.style.colorScheme = resolvedTheme;

  const accentHex = accents.find((a) => a.id === accent)?.color ?? "#a78bfa";
  root.style.setProperty("--user-accent", accentHex);

  root.setAttribute("data-density", density);
}

const cardStyle: React.CSSProperties = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 20,
  padding: "1.6rem",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.05), 0 20px 50px -30px rgba(0,0,0,.6)",
  position: "relative",
  overflow: "hidden",
  transition: "border-color .25s, box-shadow .25s",
  opacity: 0,
  transform: "translateY(16px)",
};
const cardHover = {
  onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) =>
    gsap.to(e.currentTarget, {
      borderColor: "var(--user-accent)",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,.08), 0 24px 55px -28px rgba(0,0,0,.5)",
      duration: .25,
    }),
  onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) =>
    gsap.to(e.currentTarget, {
      borderColor: "var(--border)",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,.05), 0 20px 50px -30px rgba(0,0,0,.6)",
      duration: .3,
    }),
};

export default function AppearanceSettingsPage() {
  const [theme,   setTheme]   = useState("dark");
  const [accent,  setAccent]  = useState("violet");
  const [density, setDensity] = useState("default");
  const [saved,   setSaved]   = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const p = JSON.parse(stored);
        if (p.theme) setTheme(p.theme);
        if (p.accent) setAccent(p.accent);
        if (p.density) setDensity(p.density);
      }
    } catch {}
  }, []);

  useEffect(() => {
    gsap.to(["#app-0", "#app-1", "#app-2"], {
      opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", delay: .05,
    });
  }, []);

  useEffect(() => {
    applyAppearance(theme, accent, density);
  }, [theme, accent, density]);

  const save = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme, accent, density })); } catch {}
    applyAppearance(theme, accent, density);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div id="app-0" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "var(--card-foreground)" }}>Theme</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginTop: ".85rem" }}>
          {themes.map(({ id, label, icon: Icon }) => {
            const active = theme === id;
            return (
              <button key={id} onClick={() => setTheme(id)}
                style={{
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                  borderRadius: 14, padding: "1.1rem", fontSize: ".82rem", cursor: "pointer",
                  transition: "all .2s",
                  border: active ? "1px solid var(--user-accent)" : "1px solid var(--border)",
                  background: active ? "color-mix(in oklab, var(--user-accent) 12%, transparent)" : "var(--secondary)",
                  color: active ? "var(--user-accent)" : "var(--muted-foreground)",
                  boxShadow: active ? "inset 0 0 20px -8px var(--user-accent)" : "none",
                }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.borderColor = "var(--user-accent)"; }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.borderColor = "var(--border)"; }}>
                <Icon className="w-5 h-5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div id="app-1" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "var(--card-foreground)" }}>Accent color</h2>
        <div style={{ display: "flex", gap: 14, marginTop: ".85rem", flexWrap: "wrap" }}>
          {accents.map(({ id, label, color }) => {
            const active = accent === id;
            return (
              <button key={id} onClick={() => setAccent(id)} title={label} aria-label={label}
                style={{
                  position: "relative", width: 34, height: 34, borderRadius: "50%",
                  border: "none", cursor: "pointer", background: color,
                  transition: "transform .2s, box-shadow .2s",
                  boxShadow: active ? `0 0 0 2px var(--background), 0 0 0 4px ${color}, 0 0 16px -2px ${color}` : "none",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.12)")}
                onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}>
                {active && (
                  <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Check className="w-4 h-4" style={{ color: "#0a0118" }} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div id="app-2" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "var(--card-foreground)" }}>Interface density</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: ".85rem" }}>
          {densities.map(({ id, label, desc }) => {
            const active = density === id;
            return (
              <button key={id} onClick={() => setDensity(id)}
                style={{
                  width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
                  borderRadius: 12, padding: ".8rem 1rem", fontSize: ".85rem", textAlign: "left",
                  cursor: "pointer", transition: "all .2s",
                  border: active ? "1px solid var(--user-accent)" : "1px solid var(--border)",
                  background: active ? "color-mix(in oklab, var(--user-accent) 12%, transparent)" : "var(--secondary)",
                }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.borderColor = "var(--user-accent)"; }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.borderColor = "var(--border)"; }}>
                <div>
                  <p style={{ fontWeight: 600, color: active ? "var(--user-accent)" : "var(--card-foreground)" }}>{label}</p>
                  <p style={{ fontSize: ".72rem", color: "var(--muted-foreground)", marginTop: ".15rem" }}>{desc}</p>
                </div>
                {active && <Check className="w-4 h-4 shrink-0" style={{ color: "var(--user-accent)" }} />}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={save}
          style={{
            display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 11,
            padding: ".6rem 1.1rem", fontSize: ".82rem", fontWeight: 700,
            color: "#0a0118",
            background: "linear-gradient(120deg, var(--user-accent), #22d3ee)",
            border: "none", cursor: "pointer",
            boxShadow: "0 0 24px -8px var(--user-accent)",
          }}>
          Save appearance
        </button>
        {saved && <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".8rem", color: "#4ade80" }}>Saved</span>}
      </div>
    </div>
  );
}