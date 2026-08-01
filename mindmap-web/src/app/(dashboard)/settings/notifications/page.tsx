"use client";

import { useState, useEffect } from "react";
import { gsap } from "gsap";
import { Check, Loader2, AlertCircle } from "lucide-react";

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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    gsap.to("#ntf-0", { opacity: 1, y: 0, duration: .6, ease: "power3.out", delay: .05 });
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/notification-prefs");
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (active && data.prefs) setPrefs((p) => ({ ...p, ...data.prefs }));
      } catch {
        // fall back to defaults silently
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const toggle = (id: string) => setPrefs((p) => ({ ...p, [id]: !p[id] }));

  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/notification-prefs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prefs }),
      });
      if (!res.ok) throw new Error("Couldn't save your preferences. Try again.");
      const data = await res.json();
      if (data.prefs) setPrefs((p) => ({ ...p, ...data.prefs }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="ntf-0" style={cardStyle}
      onMouseEnter={(e) => gsap.to(e.currentTarget, { borderColor: "var(--user-accent, #a78bfa)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), 0 24px 55px -28px rgba(124,58,237,.5)", duration: .25 })}
      onMouseLeave={(e) => gsap.to(e.currentTarget, { borderColor: border, boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)", duration: .3 })}>
      <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Email &amp; push notifications</h2>
      <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".25rem", marginBottom: "1.25rem" }}>Choose what you want to be notified about.</p>

      <div style={{ opacity: loading ? 0.5 : 1, transition: "opacity .3s", pointerEvents: loading ? "none" : "auto" }}>
        {toggles.map((t, i) => {
          const on = prefs[t.id];
          return (
            <div key={t.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: ".9rem 0", borderBottom: i === toggles.length - 1 ? "none" : `1px solid ${border}` }}>
              <div style={{ flex: 1, minWidth: 0, paddingRight: "1rem" }}>
                <p style={{ fontSize: ".85rem", fontWeight: 600, color: "#f0ebff" }}>{t.label}</p>
                <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".15rem" }}>{t.desc}</p>
              </div>
              <button onClick={() => toggle(t.id)} aria-pressed={on} role="switch"
                style={{ position: "relative", width: 42, height: 24, borderRadius: 99, border: "none", cursor: "pointer", flexShrink: 0, background: on ? "linear-gradient(120deg, var(--user-accent, #a78bfa), #22d3ee)" : "rgba(255,255,255,.1)", transition: "background .25s", boxShadow: on ? "0 0 16px -4px color-mix(in oklab, var(--user-accent, #a78bfa) 70%, transparent)" : "none" }}>
                <span style={{ position: "absolute", top: 3, left: 3, width: 18, height: 18, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.3)", transform: on ? "translateX(18px)" : "translateX(0)", transition: "transform .25s cubic-bezier(.4,0,.2,1)" }} />
              </button>
            </div>
          );
        })}
      </div>

      {error && (
        <div style={{ marginTop: "1rem", borderRadius: 11, background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.2)", padding: ".6rem .8rem", fontSize: ".8rem", color: "#f87171", display: "flex", alignItems: "center", gap: 8 }}>
          <AlertCircle className="w-4 h-4" style={{ flexShrink: 0 }} /> {error}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: "1.25rem" }}>
        <button
          onClick={save}
          disabled={saving || loading}
          className="group relative isolate inline-flex items-center gap-2 overflow-hidden rounded-xl px-5 py-2.5 text-[0.82rem] font-bold tracking-[0.01em] text-[#05010f]
                     bg-[linear-gradient(120deg,var(--user-accent,#a78bfa)_0%,#22d3ee_100%)]
                     shadow-[0_1px_0_rgba(255,255,255,.5)_inset,0_-8px_20px_-10px_rgba(0,0,0,.45)_inset,0_10px_24px_-10px_rgba(124,58,237,.6),0_4px_10px_-4px_rgba(34,211,238,.5)]
                     transition-[transform,box-shadow,filter,opacity] duration-200 ease-out
                     hover:-translate-y-[1.5px] hover:saturate-[1.08] hover:brightness-105
                     active:translate-y-0 active:scale-[0.985]
                     disabled:opacity-55 disabled:cursor-default disabled:hover:translate-y-0 disabled:hover:saturate-100 disabled:hover:brightness-100
                     before:pointer-events-none before:absolute before:inset-0 before:z-[2] before:rounded-[inherit] before:p-px
                     before:bg-[linear-gradient(180deg,rgba(255,255,255,.65),rgba(255,255,255,0)_55%)]
                     before:[mask:linear-gradient(#000_0_0)_content-box,linear-gradient(#000_0_0)] before:[mask-composite:exclude]
                     after:pointer-events-none after:absolute after:inset-y-0 after:left-0 after:z-[1] after:w-2/5
                     after:-translate-x-[140%] after:skew-x-[-18deg]
                     after:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent)]
                     hover:after:animate-[pfSheen_.85s_cubic-bezier(.3,.7,.3,1)]"
        >
          <span className="relative z-[3] inline-flex items-center gap-2">
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save preferences
          </span>
        </button>

        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(74,222,128,.28)] bg-[rgba(74,222,128,.1)] px-3 py-1.5 text-[0.78rem] font-semibold text-[#4ade80] transition-[opacity,transform] duration-300 ease-out pointer-events-none"
          style={{ opacity: saved ? 1 : 0, transform: saved ? "translateX(0)" : "translateX(-6px)" }}
        >
          <Check className="h-3.5 w-3.5 text-[#4ade80]" />
          Saved
        </span>
      </div>
    </div>
  );
}