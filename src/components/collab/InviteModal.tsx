"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Users, Link2, Copy, Check, Send, Loader2, Eye, Pencil } from "lucide-react";

interface Props {
  open: boolean;
  mapId: string;
  onClose: () => void;
}

const border = "rgba(139,92,246,0.2)";

export default function InviteModal({ open, mapId, onClose }: Props) {
  const [email, setEmail] = useState("");
  const [access, setAccess] = useState<"editor" | "viewer">("editor");
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const shareLink = typeof window !== "undefined" ? `${window.location.origin}/maps/${mapId}` : `/maps/${mapId}`;

  useEffect(() => {
    if (open) {
      setEmail("");
      setAccess("editor");
      setCopied(false);
      setError(null);
      setSent(false);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const sendInvite = async () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      inputRef.current?.focus();
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/collaborators`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mapId,
          email: email.trim(),
          role: access === "editor" ? "EDITOR" : "VIEWER",
        }),
      });
      if (!res.ok) {
        let msg = "Couldn't send the invite. Try again.";
        try { const d = await res.json(); if (typeof d?.error === "string") msg = d.error; } catch {}
        throw new Error(msg);
      }
      setSent(true);
      setEmail("");
      setTimeout(() => setSent(false), 2200);
    } catch (e: any) {
      setError(e?.message ?? "Something went wrong.");
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(4,3,8,0.72)", backdropFilter: "blur(6px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-2xl"
            style={{
              background: "rgba(8,5,18,0.92)",
              border: `1px solid ${border}`,
              backdropFilter: "blur(24px)",
              boxShadow: "0 40px 100px -30px rgba(124,58,237,.6), inset 0 1px 0 rgba(255,255,255,.07)",
            }}
          >
            <div className="absolute left-0 top-0 h-[2px] w-full" style={{ background: "linear-gradient(90deg,#a78bfa,#22d3ee)", boxShadow: "0 0 14px rgba(139,92,246,.6)" }} />
            <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(139,92,246,.1), transparent 70%)" }} />

            <div className="relative flex items-start justify-between px-6 pt-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "linear-gradient(120deg,#a78bfa,#22d3ee)", boxShadow: "0 0 20px -4px rgba(167,139,250,.7)" }}>
                  <Users className="w-4 h-4" style={{ color: "#0a0118" }} />
                </span>
                <div>
                  <h2 className="text-base font-bold" style={{ color: "#f4f0ff" }}>Invite collaborators</h2>
                  <p className="text-xs mt-0.5" style={{ color: "rgba(196,181,253,.45)" }}>Anyone with the link can open this map.</p>
                </div>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
                style={{ color: "rgba(196,181,253,.6)" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(139,92,246,.14)"; e.currentTarget.style.color = "#c4b5fd"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(196,181,253,.6)"; }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative px-6 pb-6 pt-5 space-y-5">
              <div className="space-y-2">
                <span className="flex items-center gap-1.5 text-[.72rem] font-semibold uppercase tracking-[0.1em]" style={{ color: "rgba(167,139,250,.55)" }}>
                  <Link2 className="w-3 h-3" /> Share link
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex-1 truncate rounded-xl px-3 py-2.5 text-xs" style={{ background: "rgba(255,255,255,.04)", border: `1px solid ${border}`, color: "rgba(196,181,253,.7)" }}>
                    {shareLink}
                  </div>
                  <button
                    onClick={copyLink}
                    className="flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all shrink-0"
                    style={copied
                      ? { background: "rgba(74,222,128,.14)", color: "#4ade80", border: "1px solid rgba(74,222,128,.3)" }
                      : { background: "rgba(139,92,246,.12)", color: "#c4b5fd", border: `1px solid ${border}` }}
                  >
                    {copied ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1" style={{ background: "rgba(139,92,246,.14)" }} />
                <span className="text-[.68rem] uppercase tracking-[0.15em]" style={{ color: "rgba(196,181,253,.35)" }}>or invite by email</span>
                <div className="h-px flex-1" style={{ background: "rgba(139,92,246,.14)" }} />
              </div>

              <div className="space-y-3">
                <input
                  ref={inputRef}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") sendInvite(); }}
                  placeholder="colleague@example.com"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none transition-all"
                  style={{ background: "rgba(255,255,255,.04)", border: `1px solid ${border}`, color: "#f0ebff" }}
                  onFocus={(e) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.5)"; e.currentTarget.style.background = "rgba(139,92,246,.06)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(139,92,246,.12)"; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.background = "rgba(255,255,255,.04)"; e.currentTarget.style.boxShadow = "none"; }}
                />

                <div className="flex items-center justify-between">
                  <span className="text-[.78rem] font-medium" style={{ color: "rgba(196,181,253,.55)" }}>Access level</span>
                  <div className="flex gap-1 rounded-xl p-1" style={{ background: "rgba(255,255,255,.04)", border: `1px solid ${border}` }}>
                    {([
                      { id: "editor", label: "Editor", icon: Pencil },
                      { id: "viewer", label: "Viewer", icon: Eye },
                    ] as const).map(({ id, label, icon: Icon }) => {
                      const on = access === id;
                      return (
                        <button
                          key={id}
                          onClick={() => setAccess(id)}
                          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
                          style={on
                            ? { background: "linear-gradient(120deg,rgba(167,139,250,.3),rgba(34,211,238,.22))", color: "#f0ebff", boxShadow: "inset 0 0 0 1px rgba(139,92,246,.4)" }
                            : { background: "transparent", color: "rgba(196,181,253,.45)" }}
                        >
                          <Icon className="w-3 h-3" /> {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {error && (
                <div className="rounded-xl px-3.5 py-2.5 text-[.8rem]" style={{ background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.22)", color: "#f87171" }}>
                  {error}
                </div>
              )}

              <button
                onClick={sendInvite}
                disabled={sending || sent}
                className="group w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-[filter]"
                style={{ color: "#0a0118", background: sent ? "linear-gradient(120deg,#4ade80,#22d3ee)" : "linear-gradient(120deg,#a78bfa,#22d3ee)", boxShadow: "0 0 28px -6px rgba(167,139,250,.6)", opacity: sending ? 0.7 : 1 }}
                onMouseEnter={(e) => { if (!sending && !sent) e.currentTarget.style.filter = "brightness(1.08)"; }}
                onMouseLeave={(e) => (e.currentTarget.style.filter = "brightness(1)")}
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" />
                  : sent ? <><Check className="w-4 h-4" /> Invite sent</>
                  : <><Send className="w-4 h-4 transition-transform group-hover:translate-x-0.5" /> Send invite</>}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}