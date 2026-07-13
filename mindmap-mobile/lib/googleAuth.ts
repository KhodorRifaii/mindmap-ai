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

  const fragment = result.url.split("#")[1] ?? "";
  const params = new URLSearchParams(fragment);

  const access_token = params.get("access_token");
  const refresh_token = params.get("refresh_token");

  if (!access_token || !refresh_token) {
    const desc = params.get("error_description");
    throw new Error(desc ?? "Google sign-in returned no session.");
  }

  const { error: sessErr } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });

  if (sessErr) throw sessErr;

  return { cancelled: false as const };
}