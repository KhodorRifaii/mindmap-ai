"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { gsap } from "gsap";
import { Loader2, Shield, Check, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const schema = z.object({
  current:  z.string().min(1, "Required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirm:  z.string(),
}).refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });
type FormValues = z.infer<typeof schema>;

const border  = "rgba(139,92,246,.18)";
const fieldBg = "rgba(255,255,255,.05)";
const cardStyle: React.CSSProperties = {
  background: "linear-gradient(180deg, rgba(255,255,255,.055), rgba(255,255,255,.025))",
  border: `1px solid ${border}`, borderRadius: 20,
  padding: "1.6rem", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)",
  position: "relative", overflow: "hidden",
  transition: "border-color .25s, box-shadow .25s", opacity: 0, transform: "translateY(16px)",
};
const fieldStyle: React.CSSProperties = {
  width: "100%", borderRadius: 11, border: `1px solid ${border}`, background: fieldBg,
  padding: ".6rem .8rem", fontSize: ".85rem", color: "#f0ebff", outline: "none", transition: "border-color .2s, box-shadow .2s",
};
const labelStyle: React.CSSProperties = { fontSize: ".8rem", fontWeight: 500, color: "rgba(196,181,253,.6)", display: "block", marginBottom: ".4rem" };
const focus = {
  onFocus: (e: React.FocusEvent<HTMLInputElement>) => { e.currentTarget.style.borderColor = "var(--user-accent, #a78bfa)"; e.currentTarget.style.boxShadow = "0 0 0 3px color-mix(in oklab, var(--user-accent, #a78bfa) 18%, transparent)"; },
  onBlur:  (e: React.FocusEvent<HTMLInputElement>) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; },
};
const cardHover = {
  onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => gsap.to(e.currentTarget, { borderColor: "var(--user-accent, #a78bfa)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), 0 24px 55px -28px rgba(124,58,237,.5)", duration: .25 }),
  onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => gsap.to(e.currentTarget, { borderColor: border, boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)", duration: .3 }),
};

export default function SecuritySettingsPage() {
  const supabase = createClient();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    gsap.to(["#sec-0", "#sec-1"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", delay: .05 });
  }, []);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setError(null); setSaved(false);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.email) return;
    const { error: signInErr } = await supabase.auth.signInWithPassword({ email: user.email, password: values.current });
    if (signInErr) { setError("Current password is incorrect."); return; }
    const { error: updateErr } = await supabase.auth.updateUser({ password: values.password });
    if (updateErr) { setError(updateErr.message); return; }
    reset(); setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleSignOutAll = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await supabase.auth.signOut({ scope: "global" });
    setSigningOut(false);
  };

  const fields = [
    { name: "current",  label: "Current password",     ph: "••••••••" },
    { name: "password", label: "New password",         ph: "Min. 8 characters" },
    { name: "confirm",  label: "Confirm new password", ph: "••••••••" },
  ] as const;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div id="sec-0" style={cardStyle} {...cardHover}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: ".85rem" }}>
          <Shield className="w-4 h-4" style={{ color: "var(--user-accent, #a78bfa)" }} />
          <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Change password</h2>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {fields.map(({ name, label, ph }) => (
            <div key={name}>
              <label style={labelStyle}>{label}</label>
              <input type="password" placeholder={ph} style={fieldStyle} {...focus} {...register(name as keyof FormValues)} />
              {errors[name as keyof FormValues] && (
                <p style={{ fontSize: ".72rem", color: "#f87171", marginTop: ".35rem" }}>{errors[name as keyof FormValues]?.message}</p>
              )}
            </div>
          ))}
          {error && (
            <div style={{ borderRadius: 11, background: "rgba(248,113,113,.1)", border: "1px solid rgba(248,113,113,.2)", padding: ".6rem .8rem", fontSize: ".8rem", color: "#f87171" }}>{error}</div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              type="submit"
              disabled={isSubmitting}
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
                {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Update password
              </span>
            </button>

            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(74,222,128,.28)] bg-[rgba(74,222,128,.1)] px-3 py-1.5 text-[0.78rem] font-semibold text-[#4ade80] transition-[opacity,transform] duration-300 ease-out pointer-events-none"
              style={{ opacity: saved ? 1 : 0, transform: saved ? "translateX(0)" : "translateX(-6px)" }}
            >
              <Check className="h-3.5 w-3.5 text-[#4ade80]" />
              Password updated
            </span>
          </div>
        </form>
      </div>

      <div id="sec-1" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Active sessions</h2>
        <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".25rem", marginBottom: "1.25rem" }}>Devices currently signed in to your account.</p>
        <div style={{ borderRadius: 11, background: fieldBg, border: `1px solid ${border}`, padding: ".8rem 1rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <p style={{ fontSize: ".85rem", fontWeight: 600, color: "#f0ebff" }}>Current session</p>
            <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".15rem" }}>Browser · Active now</p>
          </div>
          <span style={{ fontSize: ".72rem", color: "#4ade80", fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#4ade80", display: "inline-block", boxShadow: "0 0 8px rgba(74,222,128,.8)" }} /> Active
          </span>
        </div>

        <button
          onClick={handleSignOutAll}
          disabled={signingOut}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[rgba(248,113,113,.28)] bg-[rgba(248,113,113,.08)] px-4 py-2 text-[0.78rem] font-semibold text-[#f87171]
                     transition-[background-color,border-color,transform] duration-200 ease-out
                     hover:-translate-y-[1px] hover:border-[rgba(248,113,113,.5)] hover:bg-[rgba(248,113,113,.14)]
                     active:translate-y-0 active:scale-[0.985]
                     disabled:opacity-55 disabled:cursor-default disabled:hover:translate-y-0"
        >
          {signingOut ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
          Sign out of all devices
        </button>
      </div>
    </div>
  );
}