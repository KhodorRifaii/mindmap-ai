"use client";

import { useState, useEffect } from "react";
import { gsap } from "gsap";
import { Check } from "lucide-react";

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

function setAccentVar(accent: string) {
  const accentHex = accents.find((a) => a.id === accent)?.color ?? "#a78bfa";
  document.documentElement.style.setProperty("--user-accent", accentHex);
}
function setDensityAttr(density: string) {
  document.documentElement.setAttribute("data-density", density);
}

const border = "rgba(139,92,246,.18)";
const cardStyle: React.CSSProperties = {
  background: "linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.025))",
  border: `1px solid ${border}`,
  borderRadius: 20,
  padding: "1.6rem",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)",
  position: "relative",
  overflow: "hidden",
  transition: "border-color .25s, box-shadow .25s",
  opacity: 0,
  transform: "translateY(16px)",
};
const cardHover = {
  onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) =>
    gsap.to(e.currentTarget, { borderColor: "var(--user-accent, #a78bfa)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), 0 24px 55px -28px rgba(124,58,237,.5)", duration: .25 }),
  onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) =>
    gsap.to(e.currentTarget, { borderColor: border, boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)", duration: .3 }),
};

export default function AppearanceSettingsPage() {
  const [accent,  setAccent]  = useState("violet");
  const [density, setDensity] = useState("default");
  const [saved,   setSaved]   = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const p = JSON.parse(stored);
        if (p.accent) setAccent(p.accent);
        if (p.density) setDensity(p.density);
      }
    } catch {}
  }, []);

  useEffect(() => {
    gsap.to(["#app-0", "#app-1"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", delay: .05 });
  }, []);

  // Live preview: apply the moment accent or density changes
  useEffect(() => { setAccentVar(accent); }, [accent]);
  useEffect(() => { setDensityAttr(density); }, [density]);

  const save = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ accent, density })); } catch {}
    setAccentVar(accent);
    setDensityAttr(density);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <style>{`
        @keyframes mm-sheen {
          0%   { transform: translateX(-140%) skewX(-18deg); }
          100% { transform: translateX(260%)  skewX(-18deg); }
        }
        .mm-save {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          gap: 9px;
          border: none;
          cursor: pointer;
          border-radius: 13px;
          padding: .72rem 1.4rem;
          font-size: .82rem;
          font-weight: 700;
          letter-spacing: .01em;
          color: #05010f;
          background: linear-gradient(120deg, var(--user-accent, #a78bfa) 0%, #22d3ee 100%);
          box-shadow:
            0 1px 0 rgba(255,255,255,.55) inset,
            0 -8px 20px -10px rgba(0,0,0,.45) inset,
            0 10px 24px -10px color-mix(in oklab, var(--user-accent, #a78bfa) 70%, transparent),
            0 4px 10px -4px rgba(34,211,238,.5);
          transition: transform .18s cubic-bezier(.2,.8,.2,1), box-shadow .25s ease, filter .25s ease;
        }
        .mm-save::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(180deg, rgba(255,255,255,.7), rgba(255,255,255,0) 55%);
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
          z-index: 2;
        }
        .mm-save::after {
          content: "";
          position: absolute;
          top: 0; bottom: 0; left: 0;
          width: 42%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.55), transparent);
          transform: translateX(-140%) skewX(-18deg);
          z-index: 1;
          pointer-events: none;
        }
        .mm-save:hover {
          transform: translateY(-1.5px);
          filter: saturate(1.08) brightness(1.04);
          box-shadow:
            0 1px 0 rgba(255,255,255,.6) inset,
            0 -8px 20px -10px rgba(0,0,0,.45) inset,
            0 16px 34px -12px color-mix(in oklab, var(--user-accent, #a78bfa) 80%, transparent),
            0 6px 14px -4px rgba(34,211,238,.6);
        }
        .mm-save:hover::after { animation: mm-sheen .85s cubic-bezier(.3,.7,.3,1); }
        .mm-save:active { transform: translateY(0) scale(.985); }
        .mm-save > span { position: relative; z-index: 3; display: inline-flex; align-items: center; gap: 9px; }
      `}</style>

      <div id="app-0" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Accent color</h2>
        <div style={{ display: "flex", gap: 14, marginTop: ".85rem", flexWrap: "wrap" }}>
          {accents.map(({ id, label, color }) => {
            const active = accent === id;
            return (
              <button key={id} onClick={() => setAccent(id)} title={label} aria-label={label}
                style={{ position: "relative", width: 34, height: 34, borderRadius: "50%", border: "none", cursor: "pointer", background: color, transition: "transform .2s, box-shadow .2s", boxShadow: active ? `0 0 0 2px #040308, 0 0 0 4px ${color}, 0 0 16px -2px ${color}` : "none" }}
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

      <div id="app-1" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Interface density</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: ".85rem" }}>
          {densities.map(({ id, label, desc }) => {
            const active = density === id;
            return (
              <button key={id} onClick={() => setDensity(id)}
                style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", borderRadius: 12, padding: ".8rem 1rem", fontSize: ".85rem", textAlign: "left", cursor: "pointer", transition: "all .2s", border: active ? "1px solid var(--user-accent, #a78bfa)" : `1px solid ${border}`, background: active ? "color-mix(in oklab, var(--user-accent, #a78bfa) 14%, transparent)" : "rgba(255,255,255,.02)" }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.borderColor = "var(--user-accent, #a78bfa)"; }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.borderColor = border; }}>
                <div>
                  <p style={{ fontWeight: 600, color: active ? "var(--user-accent, #c4b5fd)" : "#f0ebff" }}>{label}</p>
                  <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".15rem" }}>{desc}</p>
                </div>
                {active && <Check className="w-4 h-4 shrink-0" style={{ color: "var(--user-accent, #a78bfa)" }} />}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={save} className="mm-save">
          <span>Save appearance</span>
        </button>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: ".78rem",
            fontWeight: 600,
            color: "#4ade80",
            padding: ".4rem .75rem",
            borderRadius: 999,
            border: "1px solid rgba(74,222,128,.28)",
            background: "rgba(74,222,128,.1)",
            opacity: saved ? 1 : 0,
            transform: saved ? "translateX(0)" : "translateX(-6px)",
            transition: "opacity .3s ease, transform .3s ease",
            pointerEvents: "none",
          }}
        >
          <Check className="w-3.5 h-3.5" style={{ color: "#4ade80" }} />
          Saved
        </span>
      </div>
    </div>
  );
}