"use client";

import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function DangerZonePage() {
  const supabase = createClient();
  const router   = useRouter();
  const [confirm,   setConfirm]   = useState("");
  const [deleting,  setDeleting]  = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res  = await fetch("/api/user/export");
      const blob = await res.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = "mindmap-ai-export.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Export failed. Try again.");
    }
    setExporting(false);
  };

  const handleDelete = async () => {
    if (confirm !== "delete my account") return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch("/api/user/delete", { method: "DELETE" });
      if (!res.ok) throw new Error("Deletion failed");
      await supabase.auth.signOut();
      router.replace("/");
    } catch (err: any) {
      setError(err.message);
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-sm font-semibold mb-1">Export your data</h2>
        <p className="text-xs text-muted-foreground mb-4">
          Download all your maps, nodes, flashcards, and quiz history as a JSON file.
        </p>
        <button onClick={handleExport} disabled={exporting}
          className="flex items-center gap-2 rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50 transition-colors">
          {exporting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Export data
        </button>
      </div>

      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6">
        <div className="flex items-center gap-2 mb-1">
          <AlertTriangle className="w-4 h-4 text-destructive" />
          <h2 className="text-sm font-semibold text-destructive">Delete account</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-5">
          This permanently deletes your account, all maps, nodes, flashcards, and quiz history.
          This action <strong>cannot be undone</strong>.
        </p>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Type <span className="font-mono text-foreground">delete my account</span> to confirm
            </label>
            <input
              type="text"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="delete my account"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-destructive"
            />
          </div>

          {error && (
            <p className="text-xs text-destructive">{error}</p>
          )}

          <button
            onClick={handleDelete}
            disabled={confirm !== "delete my account" || deleting}
            className="flex items-center gap-2 rounded-md bg-destructive text-destructive-foreground px-4 py-2 text-sm font-medium hover:bg-destructive/90 disabled:opacity-40 transition-colors"
          >
            {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Permanently delete account
          </button>
        </div>
      </div>
    </div>
  );
}