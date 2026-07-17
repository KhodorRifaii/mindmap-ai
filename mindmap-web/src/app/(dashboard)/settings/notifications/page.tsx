"use client";

import { useState, useEffect } from "react";
import { gsap } from "gsap";

interface Toggle { id: string; label: string; desc: string; default: boolean; }
const toggles: Toggle[] = [
  { id: "collab_invite",  label: "Collaboration invites", desc: "When someone invites you to edit a map",        default: true  },
  { id: "map_forked",     label: "Map forked",            desc: "When someone forks one of your public maps",    default: true  },
  { id: "study_reminder", label: "Study reminders",       desc: "Daily nudge to review your flashcards",         default: true  },
  { id: "quiz_result",    label: "Quiz results",          desc: "Summary after a collaborator completes a quiz", default: false },
  { id: "ai_complete",    label: "AI map ready",          desc: "When PDF-to-map generation finishes",           default: true  },
  { id: "weekly_report",  label: "Weekly study report",   desc: "Your progress summary every Monday morning",    default: false },
];

const border = "rgba(139,92,246,.18)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";
const cardStyle: React.CSSProperties = {
  background: "linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.025))",
  border: `1px solid ${border}`, borderRadius: 20,
  padding: "1.6rem", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)",
  position: "relative", overflow: "hidden",
  transition: "border-color .25s, box-shadow .25s", opacity: 0, transform: "translateY(16px)",
};

export default function NotificationsSettingsPage() {
  const [prefs, setPrefs] = useState<Record<string, boolean>>(
    Object.fromEntries(toggles.map((t) => [t.id, t.default]))
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    gsap.to("#ntf-0", { opacity: 1, y: 0, duration: .6, ease: "power3.out", delay: .05 });
  }, []);

  const toggle = (id: string) => setPrefs((p) => ({ ...p, [id]: !p[id] }));
  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 2500); };

  return (
    <div id="ntf-0" style={cardStyle}
      onMouseEnter={(e) => gsap.to(e.currentTarget, { borderColor: "rgba(139,92,246,.4)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), 0 24px 55px -28px rgba(124,58,237,.5)", duration: .25 })}
      onMouseLeave={(e) => gsap.to(e.currentTarget, { borderColor: border, boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)", duration: .3 })}>
      <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Email &amp; push notifications</h2>
      <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".25rem", marginBottom: "1.25rem" }}>Choose what you want to be notified about.</p>

      <div>
        {toggles.map((t, i) => {
          const on = prefs[t.id];
          return (
            <div key={t.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: ".9rem 0", borderBottom: i === toggles.length - 1 ? "none" : `1px solid ${border}` }}>
              <div style={{ flex: 1, minWidth: 0, paddingRight: "1rem" }}>
                <p style={{ fontSize: ".85rem", fontWeight: 600, color: "#f0ebff" }}>{t.label}</p>
                <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".15rem" }}>{t.desc}</p>
              </div>
              <button onClick={() => toggle(t.id)} aria-pressed={on} role="switch"
                style={{ position: "relative", width: 42, height: 24, borderRadius: 99, border: "none", cursor: "pointer", flexShrink: 0, background: on ? gradient : "rgba(255,255,255,.1)", transition: "background .25s", boxShadow: on ? "0 0 16px -4px rgba(167,139,250,.7)" : "none" }}>
                <span style={{ position: "absolute", top: 3, left: 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.3)", transform: on ? "translateX(18px)" : "translateX(0)", transition: "transform .25s cubic-bezier(.4,0,.2,1)" }} />
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: "1.25rem" }}>
        <button onClick={save}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 11, padding: ".6rem 1.1rem", fontSize: ".82rem", fontWeight: 700, color: "#0a0118", background: gradient, border: "none", cursor: "pointer", boxShadow: "0 0 24px -8px rgba(167,139,250,.6)" }}>
          Save preferences
        </button>
        {saved && <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".8rem", color: "#4ade80" }}>Saved</span>}
      </div>
    </div>
  );
}