"use client";

import { useState } from "react";
import { Check } from "lucide-react";

interface Toggle {
  id:      string;
  label:   string;
  desc:    string;
  default: boolean;
}

const toggles: Toggle[] = [
  { id: "collab_invite",    label: "Collaboration invites",   desc: "When someone invites you to edit a map",              default: true  },
  { id: "map_forked",       label: "Map forked",              desc: "When someone forks one of your public maps",          default: true  },
  { id: "study_reminder",   label: "Study reminders",         desc: "Daily nudge to review your flashcards",              default: true  },
  { id: "quiz_result",      label: "Quiz results",            desc: "Summary after a collaborator completes a quiz",       default: false },
  { id: "ai_complete",      label: "AI map ready",            desc: "When PDF-to-map generation finishes",                default: true  },
  { id: "weekly_report",    label: "Weekly study report",     desc: "Your progress summary every Monday morning",         default: false },
];

export default function NotificationsSettingsPage() {
  const [prefs, setPrefs]  = useState<Record<string, boolean>>(
    Object.fromEntries(toggles.map((t) => [t.id, t.default]))
  );
  const [saved, setSaved] = useState(false);

  const toggle = (id: string) =>
    setPrefs((p) => ({ ...p, [id]: !p[id] }));

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-sm font-semibold mb-1">Email & push notifications</h2>
        <p className="text-xs text-muted-foreground mb-5">Choose what you want to be notified about.</p>

        <div className="space-y-1">
          {toggles.map((t) => (
            <div key={t.id}
              className="flex items-center justify-between py-3 border-b border-border last:border-0">
              <div className="flex-1 min-w-0 pr-4">
                <p className="text-sm font-medium">{t.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t.desc}</p>
              </div>
              <button
                onClick={() => toggle(t.id)}
                className={`relative w-10 h-5.5 rounded-full transition-colors shrink-0 ${
                  prefs[t.id] ? "bg-primary" : "bg-muted-foreground/30"
                }`}
                style={{ height: 22, width: 40 }}
              >
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  prefs[t.id] ? "translate-x-5" : "translate-x-0.5"
                }`} style={{ transform: prefs[t.id] ? "translateX(18px)" : "translateX(2px)" }} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 mt-5">
          <button onClick={save}
            className="rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors">
            Save preferences
          </button>
          {saved && (
            <span className="flex items-center gap-1.5 text-sm text-green-600">
              <Check className="w-3.5 h-3.5" /> Saved
            </span>
          )}
        </div>
      </div>
    </div>
  );
}