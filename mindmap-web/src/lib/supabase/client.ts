import { createBrowserClient } from "@supabase/ssr";

export const SUPABASE_MISSING_ENV_MESSAGE =
  "Authentication is not configured in this local preview (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are not set). Add them to .env.local to sign in.";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && anonKey && /^https?:\/\//i.test(url));
}

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        flowType: "pkce",
      },
    }
  );
}

export function createOptionalClient(): ReturnType<typeof createClient> | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  try {
    return createClient();
  } catch {
    return null;
  }
}
