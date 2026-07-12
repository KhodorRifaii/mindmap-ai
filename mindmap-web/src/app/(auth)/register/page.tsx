"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Mail, Lock, User, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import AuthBackdrop from "@/components/auth/AuthBackdrop";
import GoogleButton from "@/components/auth/GoogleButton";
import { useAuthIntro } from "@/components/auth/useAuthIntro";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const schema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });
type FormValues = z.infer<typeof schema>;

const PW_RULES = [
  { label: "8+ characters", test: (p: string) => p.length >= 8 },
  { label: "Has a number", test: (p: string) => /[0-9]/.test(p) },
  { label: "Has a letter", test: (p: string) => /[a-zA-Z]/.test(p) },
];

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-10 pr-4 text-sm text-white outline-none transition-all duration-200 placeholder:text-teal-300/30 hover:border-white/[0.18] focus:border-teal-500 focus:bg-teal-500/[0.05] focus:ring-1 focus:ring-teal-500/40";

export default function RegisterPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  useAuthIntro(rootRef);

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { password: "" } });

  const password = watch("password") ?? "";
  const strength = PW_RULES.filter((r) => r.test(password)).length;

  const onSubmit = async (v: FormValues) => {
    setError(null);
    try {
      await signUp(v.email, v.password, v.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Registration failed.");
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Google sign in failed.");
      setGoogleLoading(false);
    }
  };

  return (
    <div ref={rootRef} className="relative min-h-screen w-full overflow-hidden bg-[#040308] font-sans">
      <AuthBackdrop tint="teal" />

      <header className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between px-7 pt-7 sm:px-12">
        <Link href="/" className="auth-logo text-[15px] font-extrabold tracking-[-0.04em] text-[#e6fbf7]">
          MINDMAP<span className="text-teal-400">·AI</span>
        </Link>
      </header>

      <div className="relative z-10 flex min-h-screen items-center lg:items-end">
        <div className="w-full px-7 py-24 sm:px-12 lg:pb-14 lg:pt-24">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">

            <div className="max-w-md">
              <div className="auth-eyebrow mb-5 inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-900/15 px-4 py-1.5 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" style={{ boxShadow: "0 0 8px rgba(45,212,191,0.9)" }} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-teal-300">
                  Free forever · No card needed
                </span>
              </div>

              <h1 className={`${anton.className} auth-h max-w-[11ch] text-[clamp(2.3rem,6.5vw,5rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f0fdfa]`}>
                Study<br />
                <span className="bg-gradient-to-r from-teal-400 via-cyan-400 to-violet-400 bg-clip-text text-transparent">
                  smarter.
                </span>
              </h1>
            </div>

            <div
              className="auth-card w-full max-w-sm rounded-2xl border border-white/[0.12] bg-white/[0.06] p-6 backdrop-blur-2xl"
              style={{ boxShadow: "0 24px 70px -20px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.08)" }}
            >
              <p className="mb-5 text-[.84rem] text-teal-200/50">
                Create your account — free forever
              </p>

              <GoogleButton onClick={handleGoogle} loading={googleLoading} className="mb-4" />

              <div className="mb-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/[0.08]" />
                <span className="whitespace-nowrap text-[.7rem] text-teal-300/40">or with email</span>
                <div className="h-px flex-1 bg-white/[0.08]" />
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
                <div className="space-y-1.5">
                  <label htmlFor="name" className="text-[.77rem] font-medium text-teal-200/60">Full name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300/40" />
                    <input
                      id="name"
                      type="text"
                      placeholder="Lara Nasser"
                      autoComplete="name"
                      aria-invalid={!!errors.name}
                      className={inputCls}
                      {...register("name")}
                    />
                  </div>
                  {errors.name && <p role="alert" className="text-[.7rem] text-red-400/80">{errors.name.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-[.77rem] font-medium text-teal-200/60">Email</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300/40" />
                    <input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      aria-invalid={!!errors.email}
                      className={inputCls}
                      {...register("email")}
                    />
                  </div>
                  {errors.email && <p role="alert" className="text-[.7rem] text-red-400/80">{errors.email.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="password" className="text-[.77rem] font-medium text-teal-200/60">Password</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300/40" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Min. 8 characters"
                      autoComplete="new-password"
                      aria-invalid={!!errors.password}
                      className={`${inputCls} pr-11`}
                      {...register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-teal-300/40 transition-colors hover:text-teal-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {password.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex gap-1.5">
                        {PW_RULES.map((_, i) => (
                          <div
                            key={i}
                            className="h-0.5 flex-1 rounded-full transition-all duration-300"
                            style={{ background: i < strength ? "linear-gradient(90deg,#14b8a6,#7c3aed)" : "rgba(255,255,255,0.08)" }}
                          />
                        ))}
                      </div>
                      <div className="flex gap-3">
                        {PW_RULES.map((rule) => {
                          const ok = rule.test(password);
                          return (
                            <div key={rule.label} className="flex items-center gap-1">
                              <div className={`h-1.5 w-1.5 rounded-full transition-colors duration-200 ${ok ? "bg-teal-400" : "bg-white/15"}`} />
                              <span className={`text-[10px] transition-colors duration-200 ${ok ? "text-teal-400" : "text-teal-300/40"}`}>
                                {rule.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {errors.password && <p role="alert" className="text-[.7rem] text-red-400/80">{errors.password.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="confirm" className="text-[.77rem] font-medium text-teal-200/60">Confirm password</label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300/40" />
                    <input
                      id="confirm"
                      type={showConfirm ? "text" : "password"}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      aria-invalid={!!errors.confirm}
                      className={`${inputCls} pr-11`}
                      {...register("confirm")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((s) => !s)}
                      aria-label={showConfirm ? "Hide password" : "Show password"}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-teal-300/40 transition-colors hover:text-teal-200"
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.confirm && <p role="alert" className="text-[.7rem] text-red-400/80">{errors.confirm.message}</p>}
                </div>

                {error && (
                  <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-[.82rem] text-red-400/90">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-br from-teal-600 to-violet-600 px-4 py-3.5 text-[.87rem] font-bold text-white transition-[filter] duration-200 hover:brightness-110 disabled:opacity-50"
                  style={{ boxShadow: "0 0 28px rgba(13,148,136,.4), inset 0 1px 0 rgba(255,255,255,.1)" }}
                >
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                    <>Create account <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></>
                  )}
                </button>

                <p className="text-[.68rem] leading-relaxed text-teal-300/35">
                  By creating an account you agree to our{" "}
                  <Link href="/terms" className="text-teal-400/60 underline transition-colors hover:text-teal-300">Terms</Link>
                  {" "}and{" "}
                  <Link href="/privacy" className="text-teal-400/60 underline transition-colors hover:text-teal-300">Privacy Policy</Link>.
                </p>
              </form>

              <p className="mt-5 text-center text-[.77rem] text-teal-300/40">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-teal-400/80 transition-colors hover:text-teal-300">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}