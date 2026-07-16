"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Anton, Instrument_Serif } from "next/font/google";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Mail, ArrowRight, ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import AuthBackdrop from "@/components/auth/AuthBackdrop";
import { useAuthIntro } from "@/components/auth/useAuthIntro";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });
const serif = Instrument_Serif({ weight: "400", style: "italic", subsets: ["latin"], display: "swap" });

const schema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
});
type FormValues = z.infer<typeof schema>;

const inputCls =
  "w-full rounded-xl border border-white/[0.09] bg-white/[0.03] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-violet-300/25 hover:border-white/[0.16] focus:border-violet-400/60 focus:bg-violet-500/[0.05] focus:ring-[3px] focus:ring-violet-500/[0.12]";

const RESEND_SECONDS = 30;

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  useAuthIntro(rootRef);

  const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema), mode: "onBlur" });

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  const send = async (email: string) => {
    setError(null);
    try {
      await resetPassword(email);
      setSentTo(email);
      setCooldown(RESEND_SECONDS);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't send the reset email. Try again in a moment.");
    }
  };

  const onSubmit = (v: FormValues) => send(v.email);

  const onResend = async () => {
    if (cooldown > 0) return;
    const email = sentTo ?? getValues("email");
    if (email) await send(email);
  };

  const handleGlow = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <div ref={rootRef} className="relative min-h-screen w-full overflow-hidden bg-[#040308] font-sans">
      <AuthBackdrop tint="violet" />

      <div
        className="pointer-events-none absolute inset-0 z-[1] opacity-[0.05] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <header className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between px-7 pt-7 sm:px-12">
        <Link href="/" className="auth-logo text-[15px] font-extrabold tracking-[-0.04em] text-[#ede9fe]">
          MINDMAP<span className="text-violet-400">·AI</span>
        </Link>
        <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 backdrop-blur-sm sm:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-violet-300/60" />
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-violet-300/50">
            Encrypted request
          </span>
        </div>
      </header>

      <div className="relative z-10 flex min-h-screen items-center lg:items-end">
        <div className="w-full px-7 py-24 sm:px-12 lg:pb-16 lg:pt-24">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">

            <div className="max-w-md">
              <div className="auth-eyebrow mb-6 inline-flex items-center gap-2.5 rounded-full border border-violet-500/25 bg-gradient-to-r from-violet-900/20 to-transparent px-4 py-1.5 backdrop-blur-sm">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400/70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-violet-400" />
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-violet-300">
                  Account recovery
                </span>
              </div>

              <h1 className={`${anton.className} auth-h max-w-[12ch] text-[clamp(2.5rem,7vw,5.5rem)] uppercase leading-[0.92] tracking-[-0.01em] text-[#f4f0ff]`}>
                Forgot your
                <br />
                <span
                  className={`${serif.className} bg-gradient-to-r from-violet-300 via-sky-300 to-cyan-200 bg-clip-text normal-case tracking-normal text-transparent`}
                  style={{ fontSize: "1.1em" }}
                >
                  password?
                </span>
              </h1>

              <p className="mt-6 max-w-[34ch] text-[.9rem] leading-relaxed text-violet-200/35">
                It happens to the best of us. Tell us where to send the key, and you&apos;ll be back in within minutes.
              </p>
            </div>

            <div
              className="auth-card auth-card-sheen relative w-full max-w-sm overflow-hidden rounded-[1.4rem] border border-white/[0.1] bg-white/[0.045] p-7 backdrop-blur-2xl"
              style={{ boxShadow: "0 30px 90px -24px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.09)" }}
            >
              <div
                className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[130%] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
                style={{ background: "radial-gradient(closest-side, rgba(139,92,246,0.35), transparent)" }}
              />

              {sentTo ? (
                <div className="relative flex flex-col items-center gap-5 py-3 text-center">
                  <div className="relative flex h-16 w-16 items-center justify-center">
                    <span className="absolute inset-0 rounded-full bg-violet-500/10" />
                    <span className="absolute inset-0 animate-ping rounded-full bg-violet-500/10 [animation-duration:2.2s]" />
                    <span className="absolute inset-[6px] rounded-full border border-violet-400/25" />
                    <div
                      className="success-pop relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-500"
                      style={{ boxShadow: "0 0 28px rgba(139,92,246,0.5)" }}
                    >
                      <Check className="h-5 w-5 text-white" strokeWidth={2.5} />
                    </div>
                  </div>
                  <div>
                    <p className={`${serif.className} text-[1.4rem] italic text-white`}>Link is on its way</p>
                    <p className="mt-2 text-[.83rem] leading-relaxed text-violet-200/45">
                      We sent recovery instructions to
                      <br />
                      <span className="font-medium text-violet-200/85">{sentTo}</span>
                    </p>
                    <p className="mt-3 text-[.72rem] leading-relaxed text-violet-200/30">
                      Didn&apos;t get it? Check your spam folder — links expire after 30 minutes.
                    </p>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={onResend}
                      disabled={cooldown > 0 || isSubmitting}
                      className="inline-flex items-center gap-2 text-[.77rem] text-violet-400/70 underline decoration-violet-400/20 underline-offset-4 transition-colors hover:text-violet-300 disabled:cursor-not-allowed disabled:text-violet-300/25 disabled:no-underline"
                    >
                      {isSubmitting && <Loader2 className="h-3 w-3 animate-spin" />}
                      {cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend the link"}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setSentTo(null); setError(null); }}
                      className="text-[.72rem] text-violet-300/30 transition-colors hover:text-violet-300/60"
                    >
                      Use a different email
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <div className="mb-6 flex items-center gap-3.5">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-gradient-to-br from-violet-500/15 to-cyan-500/10"
                    >
                      <Mail className="h-[18px] w-[18px] text-violet-300/80" />
                    </div>
                    <div>
                      <p className="text-[.95rem] font-semibold text-white/90">Reset your password</p>
                      <p className="text-[.76rem] text-violet-200/40">We&apos;ll email you a secure link</p>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                    <div className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0" aria-hidden="true">
                      <label htmlFor="company">Company</label>
                      <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="email" className="text-[.77rem] font-medium text-violet-200/60">
                        Email address
                      </label>
                      <div className="group relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/35 transition-colors duration-300 group-focus-within:text-violet-300/80" />
                        <input
                          id="email"
                          type="email"
                          placeholder="you@example.com"
                          autoComplete="email"
                          autoFocus
                          aria-invalid={!!errors.email}
                          aria-describedby={errors.email ? "email-error" : undefined}
                          className={inputCls}
                          {...register("email")}
                        />
                      </div>
                      <div aria-live="polite" className="min-h-[0.9rem]">
                        {errors.email && (
                          <p id="email-error" className="text-[.7rem] text-red-400/80">
                            {errors.email.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div aria-live="assertive">
                      {error && (
                        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-[.82rem] text-red-400/90">
                          <span>{error}</span>
                          <button
                            type="button"
                            onClick={() => setError(null)}
                            className="shrink-0 text-red-300/50 transition-colors hover:text-red-300"
                            aria-label="Dismiss error"
                          >
                            ✕
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      onMouseMove={handleGlow}
                      className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-br from-violet-600 to-cyan-600 px-4 py-3.5 text-[.87rem] font-bold text-white transition-[filter] duration-200 hover:brightness-110 disabled:opacity-50"
                      style={{
                        boxShadow: "0 0 30px rgba(109,40,217,.35), inset 0 1px 0 rgba(255,255,255,.12)",
                        backgroundImage:
                          "radial-gradient(120px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.22), transparent 70%), linear-gradient(to bottom right, #7c3aed, #0891b2)",
                      }}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Sending…
                        </>
                      ) : (
                        <>
                          Send reset link <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}

              <div className="relative mt-6 flex items-center justify-center gap-2 border-t border-white/[0.06] pt-5 text-[.77rem] text-violet-300/35">
                <ArrowLeft className="h-3.5 w-3.5" />
                <Link href="/login" className="font-semibold text-violet-400/75 transition-colors hover:text-violet-300">
                  Back to sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .auth-card-sheen::before {
          content: "";
          position: absolute;
          inset: -1px;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(130deg, rgba(167,139,250,0.5), transparent 30%, transparent 70%, rgba(34,211,238,0.35));
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          opacity: 0.5;
          pointer-events: none;
        }
        .success-pop { animation: successPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
        @keyframes successPop {
          0% { transform: scale(0.4); opacity: 0; }
          60% { transform: scale(1.08); }
          100% { transform: scale(1); opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .success-pop { animation: none; }
        }
      `}</style>
    </div>
  );
}