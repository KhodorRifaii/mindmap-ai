"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, UserPlus, Copy, Check, Loader2, Link2 } from "lucide-react";

interface Props {
  open: boolean;
  mapId: string;
  onClose: () => void;
}

export default function InviteModal({ open, mapId, onClose }: Props) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"VIEWER" | "EDITOR">("EDITOR");
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/maps/${mapId}`
      : "";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setSentTo(null);
      setError(null);
    }
  }, [open]);

  const handleInvite = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = email.trim();
      if (!trimmed) return;
      setSending(true);
      setError(null);

      try {
        const res = await fetch("/api/collaborators", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mapId, email: trimmed, role }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Couldn't send the invite. Try again.");
        setSentTo(trimmed);
        setEmail("");
        inputRef.current?.focus();
      } catch (err: any) {
        setError(err.message);
      } finally {
        setSending(false);
      }
    },
    [email, role, mapId]
  );

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative z-50 w-full max-w-md mx-4 overflow-hidden rounded-2xl border border-border/70 bg-background shadow-[0_24px_60px_-12px_rgba(0,0,0,0.45)]"
          >
            <div className="flex items-center gap-3 px-6 pt-5 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                <UserPlus className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 id="invite-title" className="text-sm font-semibold leading-tight">
                  Invite collaborators
                </h3>
                <p className="text-xs text-muted-foreground">
                  Anyone with the link can open this map.
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

            <div className="space-y-5 px-6 py-5">
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Link2 className="h-3 w-3" />
                  Share link
                </label>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 truncate rounded-lg border border-input bg-muted/60 px-3 py-2 text-xs text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <button
                    onClick={copyLink}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg border border-input px-3 py-2 text-xs font-medium transition-colors hover:bg-accent"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {copied ? (
                        <motion.span
                          key="check"
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.5, opacity: 0 }}
                          transition={{ type: "spring", stiffness: 500, damping: 20 }}
                          className="flex items-center gap-1.5 text-emerald-500"
                        >
                          <Check className="h-3.5 w-3.5" /> Copied
                        </motion.span>
                      ) : (
                        <motion.span
                          key="copy"
                          initial={{ scale: 0.5, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.5, opacity: 0 }}
                          className="flex items-center gap-1.5"
                        >
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-background px-2 text-xs text-muted-foreground">
                    or invite by email
                  </span>
                </div>
              </div>

              <form onSubmit={handleInvite} className="space-y-3">
                <input
                  ref={inputRef}
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="colleague@example.com"
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-ring"
                />

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted-foreground">Access level</span>
                  <div className="relative inline-flex rounded-lg border border-input bg-muted/50 p-0.5 text-xs font-medium">
                    {(["EDITOR", "VIEWER"] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`relative z-10 rounded-md px-3 py-1 capitalize transition-colors ${
                          role === r ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {role === r && (
                          <motion.span
                            layoutId="role-pill"
                            transition={{ type: "spring", stiffness: 500, damping: 32 }}
                            className="absolute inset-0 -z-10 rounded-md bg-background shadow-sm ring-1 ring-border"
                          />
                        )}
                        {r.toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {error && (
                    <motion.p
                      key="err"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="text-xs text-destructive"
                    >
                      {error}
                    </motion.p>
                  )}
                  {sentTo && !error && (
                    <motion.div
                      key="ok"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-1.5 text-xs text-emerald-600"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Invite sent to <span className="font-medium">{sentTo}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={sending || !email.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {sending ? "Sending…" : "Send invite"}
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}