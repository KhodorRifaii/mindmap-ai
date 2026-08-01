"use client";

import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { gsap } from "gsap";
import { Loader2, Camera, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/store/authStore";

const schema = z.object({
  name:  z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Invalid email"),
});
type FormValues = z.infer<typeof schema>;

const border   = "rgba(139,92,246,.18)";
const fieldBg  = "rgba(255,255,255,.05)";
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
const labelStyle: React.CSSProperties = {
  fontSize: ".8rem", fontWeight: 500, color: "rgba(196,181,253,.6)", display: "block", marginBottom: ".4rem",
};
const focus = {
  onFocus: (e: React.FocusEvent<HTMLInputElement>) => { e.currentTarget.style.borderColor = "var(--user-accent, #a78bfa)"; e.currentTarget.style.boxShadow = "0 0 0 3px color-mix(in oklab, var(--user-accent, #a78bfa) 18%, transparent)"; },
  onBlur:  (e: React.FocusEvent<HTMLInputElement>) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.boxShadow = "none"; },
};
const cardHover = {
  onMouseEnter: (e: React.MouseEvent<HTMLDivElement>) => gsap.to(e.currentTarget, { borderColor: "var(--user-accent, #a78bfa)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.1), 0 24px 55px -28px rgba(124,58,237,.5)", duration: .25 }),
  onMouseLeave: (e: React.MouseEvent<HTMLDivElement>) => gsap.to(e.currentTarget, { borderColor: border, boxShadow: "inset 0 1px 0 rgba(255,255,255,.07), 0 20px 50px -30px rgba(0,0,0,.9)", duration: .3 }),
};

export default function ProfileSettingsPage() {
  const supabase = createClient();
  const { user, setUser } = useAuthStore();
  const [saved,     setSaved]     = useState(false);
  const [error,     setError]     = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    gsap.to(["#pf-0", "#pf-1"], { opacity: 1, y: 0, duration: .6, stagger: .08, ease: "power3.out", delay: .05 });
  }, []);

  const avatarUrl = user?.user_metadata?.avatar_url ?? null;
  const initials  = (user?.user_metadata?.full_name ?? user?.email ?? "U")
    .split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase();

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<FormValues>({
      resolver: zodResolver(schema),
      defaultValues: { name: user?.user_metadata?.full_name ?? "", email: user?.email ?? "" },
    });

  const onSubmit = async (values: FormValues) => {
    setError(null); setSaved(false);
    const { data, error: err } = await supabase.auth.updateUser({
      email: values.email !== user?.email ? values.email : undefined,
      data:  { full_name: values.name },
    });
    if (err) { setError(err.message); return; }
    if (data.user) setUser(data.user);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    const ext  = file.name.split(".").pop();
    const path = `avatars/${user.id}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("avatars").upload(path, file, { upsert: true, contentType: file.type });
    if (upErr) { setError(upErr.message); setUploading(false); return; }
    const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
    const { data, error: updateErr } = await supabase.auth.updateUser({ data: { avatar_url: urlData.publicUrl } });
    if (updateErr) { setError(updateErr.message); }
    else if (data.user) setUser(data.user);
    setUploading(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div id="pf-0" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Profile photo</h2>
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", marginTop: ".85rem" }}>
          <div style={{ position: "relative" }}>
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover", border: `1px solid ${border}` }} />
            ) : (
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "linear-gradient(120deg, var(--user-accent, #a78bfa), #22d3ee)", display: "flex", alignItems: "center", justifyContent: "center", color: "#0a0118", fontSize: "1.25rem", fontWeight: 700 }}>
                {initials}
              </div>
            )}
            <button onClick={() => fileRef.current?.click()} disabled={uploading}
              style={{ position: "absolute", bottom: -4, right: -4, width: 26, height: 26, borderRadius: "50%", background: "#0a0118", border: `1px solid ${border}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--user-accent, #a78bfa)" }}>
              {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3" />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleAvatarUpload} />
          </div>
          <div>
            <p style={{ fontSize: ".85rem", fontWeight: 600, color: "#f0ebff" }}>{user?.user_metadata?.full_name ?? "Your name"}</p>
            <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".15rem" }}>{user?.email}</p>
            <button onClick={() => fileRef.current?.click()}
              style={{ fontSize: ".72rem", color: "var(--user-accent, #a78bfa)", marginTop: ".4rem", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
              Change photo
            </button>
          </div>
        </div>
      </div>

      <div id="pf-1" style={cardStyle} {...cardHover}>
        <h2 style={{ fontSize: ".82rem", fontWeight: 700, color: "#f0ebff" }}>Personal info</h2>
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: ".85rem" }}>
          <div>
            <label style={labelStyle}>Full name</label>
            <input type="text" style={fieldStyle} {...focus} {...register("name")} />
            {errors.name && <p style={{ fontSize: ".72rem", color: "#f87171", marginTop: ".35rem" }}>{errors.name.message}</p>}
          </div>
          <div>
            <label style={labelStyle}>Email address</label>
            <input type="email" style={fieldStyle} {...focus} {...register("email")} />
            {errors.email && <p style={{ fontSize: ".72rem", color: "#f87171", marginTop: ".35rem" }}>{errors.email.message}</p>}
            <p style={{ fontSize: ".72rem", color: "rgba(196,181,253,.4)", marginTop: ".35rem" }}>Changing your email will require re-verification.</p>
          </div>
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
                Save changes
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
        </form>
      </div>
    </div>
  );
}