"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Loader2,
  Mail,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import GoogleButton from "@/components/auth/GoogleButton";
import PaperAuthShell from "@/components/auth/PaperAuthShell";

const schema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Enter a valid email address"),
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
] as const;

export default function RegisterPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  });

  const password = useWatch({ control, name: "password", defaultValue: "" }) ?? "";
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
    <PaperAuthShell
      title="Create your workspace."
      subtitle="Upload PDFs, Word documents, and lecture transcripts into living 3D knowledge graphs."
      specimenHeading="Turn dense reading into spatial comprehension."
      specimenNote="Build persistent 3D mind maps, interrogate a page-cited AI tutor, and drill active-recall decks without maintaining a single folder."
    >
      <GoogleButton onClick={handleGoogle} loading={googleLoading} />

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E3DDD2]" />
        <span className="p3d-mono whitespace-nowrap text-[11.5px] text-[#5E5A52]">
          or with email
        </span>
        <div className="h-px flex-1 bg-[#E3DDD2]" />
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-3.5"
        noValidate
      >
        <div className="space-y-1.5">
          <label
            htmlFor="register-name"
            className="block text-[13.5px] font-medium text-[#141413]"
          >
            Full name
          </label>
          <div className="relative">
            <User
              aria-hidden="true"
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E5A52]"
            />
            <input
              id="register-name"
              type="text"
              dir="auto"
              placeholder="Lara Nasser…"
              autoComplete="name"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              className="p3d-input py-2.5 ps-10 pe-4 text-[16px] sm:text-[14.5px]"
              {...register("name")}
            />
          </div>
          {errors.name ? (
            <p
              id="register-name-error"
              role="alert"
              className="text-[12.5px] font-medium text-[#B8321D]"
            >
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-email"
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
              id="register-email"
              type="email"
              inputMode="email"
              spellCheck={false}
              placeholder="name@university.edu…"
              autoComplete="email"
              aria-invalid={!!errors.email}
              aria-describedby={
                errors.email ? "register-email-error" : undefined
              }
              className="p3d-input py-2.5 ps-10 pe-4 text-[16px] sm:text-[14.5px]"
              {...register("email")}
            />
          </div>
          {errors.email ? (
            <p
              id="register-email-error"
              role="alert"
              className="text-[12.5px] font-medium text-[#B8321D]"
            >
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-password"
            className="block text-[13.5px] font-medium text-[#141413]"
          >
            Password
          </label>
          <div className="relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E5A52]"
            />
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              placeholder="Minimum 8 characters…"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              aria-describedby={
                errors.password ? "register-password-error" : undefined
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

          {password.length > 0 ? (
            <div className="space-y-1.5 pt-1" aria-live="polite">
              <div className="flex gap-1.5" aria-hidden="true">
                {PW_RULES.map((rule, i) => (
                  <div
                    key={rule.label}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      i < strength ? "bg-[#1B6B46]" : "bg-[#E3DDD2]"
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {PW_RULES.map((rule) => {
                  const ok = rule.test(password);
                  return (
                    <span
                      key={rule.label}
                      className={`p3d-mono inline-flex items-center gap-1.5 text-[11px] ${
                        ok ? "font-medium text-[#1B6B46]" : "text-[#5E5A52]"
                      }`}
                    >
                      <span aria-hidden="true">{ok ? "✓" : "○"}</span>
                      <span>{rule.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}

          {errors.password ? (
            <p
              id="register-password-error"
              role="alert"
              className="text-[12.5px] font-medium text-[#B8321D]"
            >
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-confirm"
            className="block text-[13.5px] font-medium text-[#141413]"
          >
            Confirm password
          </label>
          <div className="relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E5A52]"
            />
            <input
              id="register-confirm"
              type={showConfirm ? "text" : "password"}
              placeholder="Re-enter your password…"
              autoComplete="new-password"
              aria-invalid={!!errors.confirm}
              aria-describedby={
                errors.confirm ? "register-confirm-error" : undefined
              }
              className="p3d-input py-2.5 ps-10 pe-12 text-[16px] sm:text-[14.5px]"
              {...register("confirm")}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((s) => !s)}
              aria-label={
                showConfirm ? "Hide confirm password" : "Show confirm password"
              }
              className="absolute end-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#5E5A52] transition-colors hover:text-[#141413]"
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.confirm ? (
            <p
              id="register-confirm-error"
              role="alert"
              className="text-[12.5px] font-medium text-[#B8321D]"
            >
              {errors.confirm.message}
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
              <span>Creating account…</span>
            </>
          ) : (
            <>
              <span>Create account</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>

        <p className="pt-1 text-[12px] leading-[1.55] text-[#5E5A52]">
          By creating an account you agree to our{" "}
          <Link
            href="/terms"
            className="font-medium text-[#141413] underline decoration-[#857E72] underline-offset-3 hover:text-[#B8321D]"
          >
            Terms
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="font-medium text-[#141413] underline decoration-[#857E72] underline-offset-3 hover:text-[#B8321D]"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </form>

      <p className="mt-5 border-t border-[#E3DDD2] pt-5 text-center text-[13.5px] text-[#4A4741]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#B8321D] underline decoration-[#B8321D]/50 underline-offset-3 hover:text-[#141413]"
        >
          Sign in
        </Link>
      </p>
    </PaperAuthShell>
  );
}
