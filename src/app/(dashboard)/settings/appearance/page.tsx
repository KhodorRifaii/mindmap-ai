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
  root.setAttribute("data-theme", resolvedTheme);
  root.style.colorScheme = resolvedTheme;

  const accentHex = accents.find((a) => a.id === accent)?.color ?? "#a78bfa";
  root.style.setProperty("--accent", accentHex);

  root.setAttribute("data-density", density);
}

const border = "rgba(139,92,246,.16)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";
const cardStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.05)", border: `1px solid ${border}`, borderRadius: 18,
  padding: "1.5rem", backdropFilter: "blur(16px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.06)", position: "relative", overflow: "hidden",
  transition: "border-color .2s", opacity: 0, transform: "translateY(16px)",
};
const cardHover = {
  onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => gsap.to(e.currentTarget, { borderColor: "rgba(139,92,246,.34)", duration: .25 }),
  onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => gsap.to(e.currentTarget, { borderColor: border, duration: .3 }),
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
    gsap.to(["#app-0", "#app-1", "#app-2"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", delay: .05 });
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
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Theme</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginTop: ".75rem" }}>
          {themes.map(({ id, label, icon: Icon }) => {
            const active = theme === id;
            return (
              <button key={id} onClick={() => setTheme(id)}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, borderRadius: 12, padding: "1rem", fontSize: ".82rem", cursor: "pointer", transition: "all .2s", border: active ? "1px solid rgba(139,92,246,.5)" : `1px solid ${border}`, background: active ? "rgba(139,92,246,.1)" : "transparent", color: active ? "#a78bfa" : "rgba(196,181,253,.38)" }}>
                <Icon className="w-5 h-5" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div id="app-1" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Accent color</h2>
        <div style={{ display: "flex", gap: 12, marginTop: ".75rem" }}>
          {accents.map(({ id, label, color }) => (
            <button key={id} onClick={() => setAccent(id)} title={label}
              style={{ position: "relative", width: 32, height: 32, borderRadius: "50%", border: "none", cursor: "pointer", background: color, transition: "transform .2s" }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.12)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}>
              {accent === id && (
                <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Check className="w-4 h-4" style={{ color: "#0a0118" }} />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div id="app-2" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Interface density</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: ".75rem" }}>
          {densities.map(({ id, label, desc }) => {
            const active = density === id;
            return (
              <button key={id} onClick={() => setDensity(id)}
                style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", borderRadius: 10, padding: ".75rem 1rem", fontSize: ".85rem", textAlign: "left", cursor: "pointer", transition: "all .2s", border: active ? "1px solid rgba(139,92,246,.5)" : `1px solid ${border}`, background: active ? "rgba(139,92,246,.1)" : "transparent" }}>
                <div>
                  <p style={{ fontWeight: 600, color: active ? "#a78bfa" : "#f0ebff" }}>{label}</p>
                  <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.38)", marginTop: ".15rem" }}>{desc}</p>
                </div>
                {active && <Check className="w-4 h-4 shrink-0" style={{ color: "#a78bfa" }} />}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={save}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 10, padding: ".55rem 1rem", fontSize: ".82rem", fontWeight: 600, color: "#0a0118", background: gradient, border: "none", cursor: "pointer" }}>
          Save appearance
        </button>
        {saved && <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".8rem", color: "#4ade80" }}>Saved</span>}
      </div>
    </div>
  );
}