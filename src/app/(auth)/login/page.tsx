"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Sparkles, Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const schema = z.object({
  email:    z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const [error,         setError]         = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword,  setShowPassword]  = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try { await signInWithEmail(values.email, values.password); }
    catch (err: any) { setError(err.message ?? "Sign in failed."); }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    await signInWithGoogle();
  };

  return (
    <div className="min-h-screen bg-[#080C14] flex">
      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-12">
        {/* Background glow blobs */}
        <div className="absolute inset-0">
          <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-violet-600/20 blur-[120px]" />
          <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] rounded-full bg-teal-500/15 blur-[100px]" />
        </div>

        {/* Grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:60px_60px]" />

        {/* Content */}
        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-semibold text-lg tracking-tight">MindMap AI</span>
          </div>
        </div>

        <div className="relative z-10 space-y-8">
          {/* 3D Node graph illustration */}
          <div className="relative w-72 h-72 mx-auto">
            {[
              { x: "50%", y: "30%", size: "w-14 h-14", color: "bg-violet-600/80 border-violet-400", delay: "0s"   },
              { x: "20%", y: "55%", size: "w-10 h-10", color: "bg-teal-500/80 border-teal-400",     delay: "0.5s" },
              { x: "75%", y: "55%", size: "w-12 h-12", color: "bg-violet-500/70 border-violet-300", delay: "1s"   },
              { x: "38%", y: "75%", size: "w-8  h-8",  color: "bg-teal-400/70 border-teal-300",     delay: "1.5s" },
              { x: "65%", y: "20%", size: "w-8  h-8",  color: "bg-purple-400/60 border-purple-300", delay: "0.8s" },
            ].map((n, i) => (
              <div key={i} className={`absolute ${n.size} rounded-full ${n.color} border-2 backdrop-blur-sm
                flex items-center justify-center shadow-lg animate-pulse`}
                style={{ left: n.x, top: n.y, transform: "translate(-50%,-50%)", animationDelay: n.delay }}>
                <div className="w-2 h-2 rounded-full bg-white/60" />
              </div>
            ))}
            {/* Connecting lines */}
            <svg className="absolute inset-0 w-full h-full" style={{ zIndex: -1 }}>
              <line x1="50%" y1="30%" x2="20%" y2="55%" stroke="rgba(139,92,246,0.3)" strokeWidth="1.5" />
              <line x1="50%" y1="30%" x2="75%" y2="55%" stroke="rgba(139,92,246,0.3)" strokeWidth="1.5" />
              <line x1="20%" y1="55%" x2="38%" y2="75%" stroke="rgba(20,184,166,0.3)" strokeWidth="1.5" />
              <line x1="75%" y1="55%" x2="38%" y2="75%" stroke="rgba(20,184,166,0.3)" strokeWidth="1.5" />
              <line x1="50%" y1="30%" x2="65%" y2="20%" stroke="rgba(167,139,250,0.3)" strokeWidth="1.5" />
            </svg>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl font-bold text-white leading-tight">
              Turn your notes into<br />
              <span className="bg-gradient-to-r from-violet-400 to-teal-400 bg-clip-text text-transparent">
                living knowledge
              </span>
            </h1>
            <p className="text-gray-400 text-lg leading-relaxed">
              Upload a PDF, get a 3D knowledge map in 30 seconds.
              Study smarter with AI that knows your material.
            </p>
          </div>

          {/* Testimonial */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-gray-300 text-sm leading-relaxed italic">
              "I uploaded my anatomy PDF and had a full knowledge map in 30 seconds.
              It changed how I study completely."
            </p>
            <div className="flex items-center gap-3 mt-4">
              <div className="w-8 h-8 rounded-full bg-violet-600/50 border border-violet-400/50 flex items-center justify-center text-xs text-white font-semibold">
                LN
              </div>
              <div>
                <p className="text-white text-sm font-medium">Lara N.</p>
                <p className="text-gray-500 text-xs">3rd year Medicine</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          <span className="text-gray-500 text-xs">AI-powered · Real-time collaboration · 3D visual learning</span>
        </div>
      </div>

      {/* ── Right panel — form ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-8">

          {/* Mobile logo */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-semibold text-lg">MindMap AI</span>
          </div>

          {/* Header */}
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-white">Welcome back</h2>
            <p className="text-gray-400">Sign in to continue your learning journey</p>
          </div>

          {/* Google button */}
          <button
            onClick={handleGoogle}
            disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white rounded-xl px-4 py-3.5 text-sm font-medium transition-all duration-200 disabled:opacity-50"
          >
            {googleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            Continue with Google
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-gray-600 text-xs">or continue with email</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-300">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                <input
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:border-violet-500 text-white placeholder:text-gray-600 rounded-xl pl-10 pr-4 py-3.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-violet-500/50"
                  {...register("email")}
                />
              </div>
              {errors.email && <p className="text-red-400 text-xs">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-300">Password</label>
                <Link href="/forgot-password" className="text-xs text-violet-400 hover:text-violet-300 transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:border-violet-500 text-white placeholder:text-gray-600 rounded-xl pl-10 pr-11 py-3.5 text-sm outline-none transition-all duration-200 focus:ring-1 focus:ring-violet-500/50"
                  {...register("password")}
                />
                <button type="button" onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs">{errors.password.message}</p>}
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-200 disabled:opacity-50 shadow-lg shadow-violet-600/25 hover:shadow-violet-600/40 group"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Sign in
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Register link */}
          <p className="text-center text-gray-500 text-sm">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-violet-400 hover:text-violet-300 font-medium transition-colors">
              Create one free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}