"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { gsap } from "gsap";
import { Loader2, Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const schema = z.object({
  current:  z.string().min(1, "Required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirm:  z.string(),
}).refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });
type FormValues = z.infer<typeof schema>;

const border  = "rgba(139,92,246,.18)";
const fieldBg = "rgba(255,255,255,.05)";
const gradient = "linear-gradient(120deg,#a78bfa,#22d3ee)";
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
  onFocus: (e: React.FocusEvent<HTMLInputElement>) => { e.currentTarget.style.borderColor = "rgba(139,92,246,.5)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(139,92,246,.12)"; },
  onBlur:  (e: React.FocusEvent<HTMLInputElement>) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; },
};
const cardHover = {
  onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => gsap.to(e.currentTarget, { borderColor: "rgba(139,92,246,.4)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), 0 24px 55px -28px rgba(124,58,237,.5)", duration: .25 }),
  onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => gsap.to(e.currentTarget, { borderColor: border, boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)", duration: .3 }),
};

export default function SecuritySettingsPage() {
  const supabase = createClient();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const fields = [
    { name: "current",  label: "Current password",     ph: "••••••••" },
    { name: "password", label: "New password",         ph: "Min. 8 characters" },
    { name: "confirm",  label: "Confirm new password", ph: "••••••••" },
  ] as const;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div id="sec-0" style={cardStyle} {...cardHover}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: ".85rem" }}>
          <Shield className="w-4 h-4" style={{ color: "#a78bfa" }} />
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
            <button type="submit" disabled={isSubmitting}
              style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 11, padding: ".6rem 1.1rem", fontSize: ".82rem", fontWeight: 700, color: "#0a0118", background: gradient, border: "none", cursor: isSubmitting ? "default" : "pointer", opacity: isSubmitting ? .5 : 1, boxShadow: "0 0 24px -8px rgba(167,139,250,.6)" }}>
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Update password
            </button>
            {saved && <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".8rem", color: "#4ade80" }}>Password updated</span>}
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
        <button onClick={async () => { await supabase.auth.signOut({ scope: "global" }); }}
          style={{ marginTop: ".85rem", fontSize: ".72rem", color: "#f87171", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
          Sign out of all devices
        </button>
      </div>
    </div>
  );
}