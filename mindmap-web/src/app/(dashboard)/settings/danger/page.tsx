"use client";

import { useState, useEffect } from "react";
import { gsap } from "gsap";
import { AlertTriangle, Loader2, Download } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

const border  = "rgba(139,92,246,.18)";
const fieldBg = "rgba(255,255,255,.05)";
const dangerBorder = "rgba(248,113,113,.28)";
const baseCard: React.CSSProperties = {
  borderRadius: 20, padding: "1.6rem", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)", position: "relative",
  overflow: "hidden", transition: "border-color .25s", opacity: 0, transform: "translateY(16px)",
};
const fieldStyle: React.CSSProperties = {
  width: "100%", borderRadius: 11, border: `1px solid ${border}`, background: fieldBg,
  padding: ".6rem .8rem", fontSize: ".85rem", color: "#f0ebff", outline: "none", transition: "border-color .2s, box-shadow .2s",
};
const labelStyle: React.CSSProperties = { fontSize: ".8rem", fontWeight: 500, color: "rgba(196,181,253,.6)", display: "block", marginBottom: ".4rem" };

const CONFIRM_PHRASE = "delete my account";

export default function DangerZonePage() {
  const supabase = createClient();
  const router   = useRouter();
  const [confirm,   setConfirm]   = useState("");
  const [deleting,  setDeleting]  = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  useEffect(() => {
    gsap.to(["#dz-0", "#dz-1"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", delay: .05 });
  }, []);

  const handleExport = async () => {
    setExporting(true);
    setError(null);
    try {
      const res  = await fetch("/api/user/export");
      if (!res.ok) throw new Error("Export failed. Try again.");
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = "mindmap-ai-export.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : "Export failed. Try again."); }
    setExporting(false);
  };

  const canDelete = confirm.trim().toLowerCase() === CONFIRM_PHRASE;

  const handleDelete = async () => {
    if (!canDelete) return;
    setDeleting(true); setError(null);
    try {
      const res = await fetch("/api/user/delete", { method: "DELETE" });
      if (!res.ok) throw new Error("Deletion failed. Please try again.");
      await supabase.auth.signOut();
      router.replace("/");
    } catch (err) { setError(err instanceof Error ? err.message : "Deletion failed."); setDeleting(false); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div id="dz-0" style={{ ...baseCard, background: "linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.025))", border: `1px solid ${border}` }}
        onMouseEnter={(e) => gsap.to(e.currentTarget, { borderColor: "rgba(139,92,246,.4)", duration: .25 })}
        onMouseLeave={(e) => gsap.to(e.currentTarget, { borderColor: border, duration: .3 })}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Export your data</h2>
        <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".25rem", marginBottom: "1.25rem" }}>Download all your maps, nodes, flashcards, and quiz history as a JSON file.</p>
        <button onClick={handleExport} disabled={exporting}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 11, padding: ".6rem 1.1rem", fontSize: ".82rem", fontWeight: 600, color: "#a78bfa", background: fieldBg, border: `1px solid ${border}`, cursor: exporting ? "default" : "pointer", opacity: exporting ? .5 : 1 }}>
          {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          Export data
        </button>
      </div>

      <div id="dz-1" style={{ ...baseCard, background: "linear-gradient(180deg, rgba(248,113,113,.09), rgba(248,113,113,.04))", border: `1px solid ${dangerBorder}` }}
        onMouseEnter={(e) => gsap.to(e.currentTarget, { borderColor: "rgba(248,113,113,.45)", duration: .25 })}
        onMouseLeave={(e) => gsap.to(e.currentTarget, { borderColor: dangerBorder, duration: .3 })}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: ".25rem" }}>
          <AlertTriangle className="w-4 h-4" style={{ color: "#f87171" }} />
          <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f87171" }}>Delete account</h2>
        </div>
        <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginBottom: "1.25rem" }}>
          This permanently deletes your account, all maps, nodes, flashcards, and quiz history.
          This action <strong style={{ color: "rgba(196,181,253,.6)" }}>cannot be undone</strong>.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={labelStyle}>
              Type <span style={{ fontFamily: "monospace", color: "#f0ebff" }}>{CONFIRM_PHRASE}</span> to confirm
            </label>
            <input type="text" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={CONFIRM_PHRASE} style={fieldStyle}
              onFocus={(e) => { e.currentTarget.style.borderColor = dangerBorder; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(248,113,113,.12)"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; }} />
          </div>
          {error && <p style={{ fontSize: ".72rem", color: "#f87171" }}>{error}</p>}
          <button onClick={handleDelete} disabled={!canDelete || deleting}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 11, padding: ".6rem 1.1rem", fontSize: ".82rem", fontWeight: 600, color: "#fff", background: "rgba(248,113,113,.9)", border: "none", cursor: (!canDelete || deleting) ? "default" : "pointer", opacity: (!canDelete || deleting) ? .4 : 1 }}>
            {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Permanently delete account
          </button>
        </div>
      </div>
    </div>
  );
}