"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Mail, ArrowRight, ArrowLeft, Check } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import PaperAuthShell from "@/components/auth/PaperAuthShell";

const schema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
});
type FormValues = z.infer<typeof schema>;

const RESEND_SECONDS = 30;

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), mode: "onBlur" });

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(
      () => setCooldown((c) => (c <= 1 ? 0 : c - 1)),
      1000
    );
    return () => clearInterval(id);
  }, [cooldown]);

  const send = async (email: string) => {
    setError(null);
    try {
      await resetPassword(email);
      setSentTo(email);
      setCooldown(RESEND_SECONDS);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not send the reset email. Try again in a moment."
      );
    }
  };

  const onSubmit = (v: FormValues) => send(v.email);

  const onResend = async () => {
    if (cooldown > 0 || resending) return;
    const email = sentTo ?? getValues("email");
    if (!email) return;
    setResending(true);
    try {
      await send(email);
    } finally {
      setResending(false);
    }
  };

  return (
    <PaperAuthShell
      title={sentTo ? "Recovery link sent." : "Reset your password."}
      subtitle={
        sentTo
          ? "Follow the link in your inbox to choose a new password and return to your workspace."
          : "Enter the email address associated with your workspace and we will send a recovery link."
      }
      specimenHeading="Account recovery without losing your graph."
      specimenNote="Your saved 3D mind maps, uploaded source passages, and flashcard decks stay intact while you update your credentials."
    >
      {sentTo ? (
        <div className="space-y-5" role="status" aria-live="polite">
          <div className="rounded-2xl border border-[#D6CFC2] bg-[#FAF8F3] p-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#1B6B46]/30 bg-[#1B6B46]/10 text-[#1B6B46]">
                <Check className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-[#141413]">
                  Check your inbox
                </p>
                <p className="p3d-anywhere text-[13.5px] text-[#4A4741]">
                  Sent to <span className="font-medium text-[#141413]">{sentTo}</span>
                </p>
              </div>
            </div>
            <p className="mt-3 text-[12.5px] leading-[1.55] text-[#5E5A52]">
              If the message does not arrive within a few minutes, check your
              spam folder. Recovery links expire after 30 minutes.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-[#B8321D]/40 bg-[#FDF4F1] px-4 py-3 text-[13.5px] leading-[1.5] text-[#8F2312]"
            >
              {error}
            </div>
          ) : null}

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResend}
              disabled={cooldown > 0 || resending || isSubmitting}
              className="p3d-pill-outline flex min-h-[46px] w-full rounded-xl px-4 text-[14px] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resending || isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>
                {cooldown > 0
                  ? `Resend available in ${cooldown}s`
                  : "Resend recovery link"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSentTo(null);
                setError(null);
              }}
              className="min-h-[44px] rounded-xl px-3 text-[13.5px] font-medium text-[#4A4741] underline decoration-[#857E72] underline-offset-3 hover:text-[#141413]"
            >
              Use a different email address
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="forgot-email"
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
                id="forgot-email"
                type="email"
                inputMode="email"
                spellCheck={false}
                placeholder="name@university.edu…"
                autoComplete="email"
                aria-invalid={!!errors.email}
                aria-describedby={
                  errors.email ? "forgot-email-error" : undefined
                }
                className="p3d-input py-2.5 ps-10 pe-4 text-[16px] sm:text-[14.5px]"
                {...register("email")}
              />
            </div>
            {errors.email ? (
              <p
                id="forgot-email-error"
                role="alert"
                className="text-[12.5px] font-medium text-[#B8321D]"
              >
                {errors.email.message}
              </p>
            ) : null}
          </div>

          {error ? (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start justify-between gap-3 rounded-xl border border-[#B8321D]/40 bg-[#FDF4F1] px-4 py-3 text-[13.5px] leading-[1.5] text-[#8F2312]"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Dismiss error message"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#8F2312] hover:bg-[#B8321D]/10"
              >
                ✕
              </button>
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
                <span>Sending link…</span>
              </>
            ) : (
              <>
                <span>Send reset link</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      )}

      <div className="mt-6 flex items-center justify-center border-t border-[#E3DDD2] pt-5">
        <Link
          href="/login"
          className="inline-flex min-h-[40px] items-center gap-2 text-[13.5px] font-semibold text-[#141413] underline decoration-[#857E72] underline-offset-3 hover:text-[#B8321D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>
      </div>
    </PaperAuthShell>
  );
}
