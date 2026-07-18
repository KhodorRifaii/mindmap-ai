import { supabase } from "@/lib/supabase";

export async function sendResetCode(email: string) {
  const clean = email.trim().toLowerCase();

  if (!clean) throw new Error("Enter your email address.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    throw new Error("That doesn't look like a valid email.");
  }

  const { error } = await supabase.auth.resetPasswordForEmail(clean);

  if (error) {
    if (error.message.toLowerCase().includes("rate")) {
      throw new Error("Too many attempts. Wait a minute and try again.");
    }
    throw new Error(error.message);
  }

  return clean;
}

export async function verifyResetCode(email: string, token: string) {
  const clean = token.trim();

  if (clean.length !== 6) throw new Error("Enter the 6-digit code from your email.");

  const { error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: clean,
    type: "recovery",
  });

  if (error) {
    if (error.message.toLowerCase().includes("expired")) {
      throw new Error("That code has expired. Request a new one.");
    }
    throw new Error("That code isn't right. Check your email and try again.");
  }
}

export async function updatePassword(password: string, confirm: string) {
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  if (password !== confirm) throw new Error("Passwords do not match.");

  const { error } = await supabase.auth.updateUser({ password });

  if (error) throw new Error(error.message);
}