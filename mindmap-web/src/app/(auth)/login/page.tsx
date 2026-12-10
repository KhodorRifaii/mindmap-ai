"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import GoogleButton from "@/components/auth/GoogleButton";
import PaperAuthShell from "@/components/auth/PaperAuthShell";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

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
    <PaperAuthShell
      title="Sign in to your workspace."
      subtitle="Pick up your saved 3D maps, cited tutor threads, and active-recall decks."
      specimenHeading="Your documents, mapped and cited where you left them."
      specimenNote="Every saved map preserves its source passages, node comments, and flashcard progress across English and Arabic study material."
    >
      <GoogleButton onClick={handleGoogle} loading={googleLoading} />

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E3DDD2]" />
        <span className="p3d-mono whitespace-nowrap text-[11.5px] text-[#5E5A52]">
          or with email
        </span>
        <div className="h-px flex-1 bg-[#E3DDD2]" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-[13.5px] font-medium text-[#141413]"
          >
            Email address
          </label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E5A52]"
            />
            <input
              id="login-email"
              type="email"
              inputMode="email"
              spellCheck={false}
              placeholder="name@university.edu…"
              autoComplete="email"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className="p3d-input py-2.5 ps-10 pe-4 text-[16px] sm:text-[14.5px]"
              {...register("email")}
            />
          </div>
          {errors.email ? (
            <p
              id="login-email-error"
              role="alert"
              className="text-[12.5px] font-medium text-[#B8321D]"
            >
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="block text-[13.5px] font-medium text-[#141413]"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="inline-flex min-h-[32px] items-center text-[13px] font-medium text-[#B8321D] underline decoration-[#B8321D]/45 underline-offset-3 hover:text-[#141413]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E5A52]"
            />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password…"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              aria-describedby={
                errors.password ? "login-password-error" : undefined
              }
              className="p3d-input py-2.5 ps-10 pe-12 text-[16px] sm:text-[14.5px]"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute end-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#5E5A52] transition-colors hover:text-[#141413]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p
              id="login-password-error"
              role="alert"
              className="text-[12.5px] font-medium text-[#B8321D]"
            >
              {errors.password.message}
            </p>
          ) : null}
        </div>

        {error ? (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-xl border border-[#B8321D]/40 bg-[#FDF4F1] px-4 py-3 text-[13.5px] leading-[1.5] text-[#8F2312]"
          >
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="p3d-pill-solid flex min-h-[48px] w-full rounded-xl px-5 text-[14.5px] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Signing in…</span>
            </>
          ) : (
            <>
              <span>Sign in</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-[#E3DDD2] pt-5 text-center text-[13.5px] text-[#4A4741]">
        New to MindMap AI?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#B8321D] underline decoration-[#B8321D]/50 underline-offset-3 hover:text-[#141413]"
        >
          Create an account
        </Link>
      </p>
    </PaperAuthShell>
  );
}
