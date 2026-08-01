import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { supabase } from "@/lib/supabase";

WebBrowser.maybeCompleteAuthSession();

export async function signInWithGoogle() {
  const redirectTo = Linking.createURL("/auth/callback");

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });

  if (error) throw error;
  if (!data?.url) throw new Error("Could not start Google sign-in.");

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

  if (result.type === "cancel" || result.type === "dismiss") {
    return { cancelled: true as const };
  }

  if (result.type !== "success") {
    throw new Error("Google sign-in did not complete.");
  }

  const { params, queryParams } = Linking.parse(result.url);
  const merged = { ...queryParams, ...params } as Record<string, string | undefined>;

  const code = merged.code;
  if (!code) {
    if (merged.error_description) throw new Error(merged.error_description);

    const fragment = result.url.split("#")[1] ?? "";
    const frag = new URLSearchParams(fragment);
    const access_token = frag.get("access_token");
    const refresh_token = frag.get("refresh_token");

    if (access_token && refresh_token) {
      const { error: sessErr } = await supabase.auth.setSession({
        access_token,
        refresh_token,
      });
      if (sessErr) throw sessErr;
      return { cancelled: false as const };
    }

    throw new Error(frag.get("error_description") ?? "Google sign-in returned no session.");
  }

  const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeErr) throw exchangeErr;

  return { cancelled: false as const };
}