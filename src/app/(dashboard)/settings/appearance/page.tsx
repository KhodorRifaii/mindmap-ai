"use client";

import { useState } from "react";
import { Monitor, Sun, Moon, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const themes = [
  { id: "system", label: "System",  icon: Monitor },
  { id: "light",  label: "Light",   icon: Sun     },
  { id: "dark",   label: "Dark",    icon: Moon    },
];

const accents = [
  { id: "violet", label: "Violet", color: "#7c3aed" },
  { id: "blue",   label: "Blue",   color: "#2563eb" },
  { id: "green",  label: "Green",  color: "#059669" },
  { id: "rose",   label: "Rose",   color: "#e11d48" },
  { id: "orange", label: "Orange", color: "#ea580c" },
];

const densities = [
  { id: "compact",  label: "Compact",     desc: "Less space, more content" },
  { id: "default",  label: "Default",     desc: "Balanced spacing"         },
  { id: "relaxed",  label: "Relaxed",     desc: "More whitespace"          },
];

export default function AppearanceSettingsPage() {
  const [theme,   setTheme]   = useState("system");
  const [accent,  setAccent]  = useState("violet");
  const [density, setDensity] = useState("default");
  const [saved,   setSaved]   = useState(false);

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-sm font-semibold mb-4">Theme</h2>
        <div className="grid grid-cols-3 gap-3">
          {themes.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTheme(id)}
              className={cn(
                "flex flex-col items-center gap-2 rounded-xl border p-4 text-sm transition-colors",
                theme === id
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border hover:border-primary/40 text-muted-foreground"
              )}>
              <Icon className="w-5 h-5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-sm font-semibold mb-4">Accent color</h2>
        <div className="flex gap-3">
          {accents.map(({ id, label, color }) => (
            <button key={id} onClick={() => setAccent(id)} title={label}
              className="relative w-8 h-8 rounded-full transition-transform hover:scale-110">
              <span className="absolute inset-0 rounded-full" style={{ backgroundColor: color }} />
              {accent === id && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <Check className="w-4 h-4 text-white" />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-sm font-semibold mb-4">Interface density</h2>
        <div className="space-y-2">
          {densities.map(({ id, label, desc }) => (
            <button key={id} onClick={() => setDensity(id)}
              className={cn(
                "w-full flex items-center justify-between rounded-lg border px-4 py-3 text-sm text-left transition-colors",
                density === id
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/30"
              )}>
              <div>
                <p className={cn("font-medium", density === id ? "text-primary" : "")}>{label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
              </div>
              {density === id && <Check className="w-4 h-4 text-primary shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button onClick={save}
          className="rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors">
          Save appearance
        </button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm text-green-600">
            <Check className="w-3.5 h-3.5" /> Saved
          </span>
        )}
      </div>
    </div>
  );
}