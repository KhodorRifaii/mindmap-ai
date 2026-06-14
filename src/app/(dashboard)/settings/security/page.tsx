"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Check, Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const schema = z.object({
  current:  z.string().min(1, "Required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirm:  z.string(),
}).refine((d) => d.password === d.confirm, {
  message: "Passwords do not match",
  path:    ["confirm"],
});

type FormValues = z.infer<typeof schema>;

export default function SecuritySettingsPage() {
  const supabase = createClient();
  const [saved,  setSaved]  = useState(false);
  const [error,  setError]  = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    setSaved(false);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.email) return;

    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email:    user.email,
      password: values.current,
    });
    if (signInErr) { setError("Current password is incorrect."); return; }

    const { error: updateErr } = await supabase.auth.updateUser({ password: values.password });
    if (updateErr) { setError(updateErr.message); return; }

    reset();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Change password</h2>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {[
            { name: "current",  label: "Current password",  ph: "••••••••" },
            { name: "password", label: "New password",       ph: "Min. 8 characters" },
            { name: "confirm",  label: "Confirm new password", ph: "••••••••" },
          ].map(({ name, label, ph }) => (
            <div key={name} className="space-y-1.5">
              <label className="text-sm font-medium">{label}</label>
              <input
                type="password"
                placeholder={ph}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                {...register(name as keyof FormValues)}
              />
              {errors[name as keyof FormValues] && (
                <p className="text-xs text-destructive">{errors[name as keyof FormValues]?.message}</p>
              )}
            </div>
          ))}

          {error && (
            <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button type="submit" disabled={isSubmitting}
              className="flex items-center gap-2 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Update password
            </button>
            {saved && (
              <span className="flex items-center gap-1.5 text-sm text-green-600">
                <Check className="w-3.5 h-3.5" /> Password updated
              </span>
            )}
          </div>
        </form>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-sm font-semibold mb-1">Active sessions</h2>
        <p className="text-xs text-muted-foreground mb-4">Devices currently signed in to your account.</p>
        <div className="rounded-md bg-muted px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Current session</p>
            <p className="text-xs text-muted-foreground mt-0.5">Browser · Active now</p>
          </div>
          <span className="text-xs text-green-600 font-medium flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" /> Active
          </span>
        </div>
        <button
          onClick={async () => { await supabase.auth.signOut({ scope: "global" }); }}
          className="mt-3 text-xs text-destructive hover:underline"
        >
          Sign out of all devices
        </button>
      </div>
    </div>
  );
}