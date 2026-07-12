"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Anton } from "next/font/google";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import AuthBackdrop from "@/components/auth/AuthBackdrop";
import GoogleButton from "@/components/auth/GoogleButton";
import { useAuthIntro } from "@/components/auth/useAuthIntro";

const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap" });

const schema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type FormValues = z.infer<typeof schema>;

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] py-3.5 pl-10 pr-4 text-sm text-white outline-none transition-all duration-200 placeholder:text-violet-300/30 hover:border-white/[0.18] focus:border-violet-500 focus:bg-violet-500/[0.06] focus:ring-1 focus:ring-violet-500/40";

export default function LoginPage() {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  useAuthIntro(rootRef);

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: FormValues) => {
    setError(null);
    try {
      await signInWithEmail(v.email, v.password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign in failed.");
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
      <AuthBackdrop tint="violet" />

      <header className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between px-7 pt-7 sm:px-12">
        <Link href="/" className="auth-logo text-[15px] font-extrabold tracking-[-0.04em] text-[#ede9fe]">
          MINDMAP<span className="text-violet-400">·AI</span>
        </Link>
      </header>

      <div className="relative z-10 flex min-h-screen items-center lg:items-end">
        <div className="w-full px-7 py-24 sm:px-12 lg:pb-16 lg:pt-24">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">

            <div className="max-w-md">
              <div className="auth-eyebrow mb-5 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-900/15 px-4 py-1.5 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-violet-400" style={{ boxShadow: "0 0 8px rgba(167,139,250,0.9)" }} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">
                  Pick up where you left off
                </span>
              </div>

              <h1 className={`${anton.className} auth-h max-w-[12ch] text-[clamp(2.5rem,7vw,5.5rem)] uppercase leading-[0.95] tracking-[-0.01em] text-[#f4f0ff]`}>
                Welcome<br />
                <span className="bg-gradient-to-r from-violet-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">
                  back.
                </span>
              </h1>
            </div>

            <div
              className="auth-card w-full max-w-sm rounded-2xl border border-white/[0.12] bg-white/[0.06] p-6 backdrop-blur-2xl"
              style={{ boxShadow: "0 24px 70px -20px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.08)" }}
            >
              <p className="mb-5 text-[.84rem] text-violet-200/50">
                Sign in to continue your learning journey
              </p>

              <GoogleButton onClick={handleGoogle} loading={googleLoading} className="mb-4" />

              <div className="mb-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/[0.08]" />
                <span className="whitespace-nowrap text-[.7rem] text-violet-300/40">or with email</span>
                <div className="h-px flex-1 bg-white/[0.08]" />
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-[.77rem] font-medium text-violet-200/65">Email</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/40" />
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
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className="text-[.77rem] font-medium text-violet-200/65">Password</label>
                    <Link href="/forgot-password" className="text-[.72rem] text-violet-400/70 transition-colors hover:text-violet-300">
                      Forgot?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-300/40" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      aria-invalid={!!errors.password}
                      className={`${inputCls} pr-11`}
                      {...register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-violet-300/40 transition-colors hover:text-violet-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && <p role="alert" className="text-[.7rem] text-red-400/80">{errors.password.message}</p>}
                </div>

                {error && (
                  <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-[.82rem] text-red-400/90">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-br from-violet-600 to-cyan-600 px-4 py-3.5 text-[.87rem] font-bold text-white transition-[filter] duration-200 hover:brightness-110 disabled:opacity-50"
                  style={{ boxShadow: "0 0 28px rgba(109,40,217,.4), inset 0 1px 0 rgba(255,255,255,.1)" }}
                >
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                    <>Sign in <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></>
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-[.77rem] text-violet-300/40">
                Don&apos;t have an account?{" "}
                <Link href="/register" className="font-semibold text-violet-400/80 transition-colors hover:text-violet-300">
                  Create one free
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}