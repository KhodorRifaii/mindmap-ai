import { signInWithCustomToken, signOut, type User } from "firebase/auth";

import { auth } from "@/lib/firebase";
import { apiFetch } from "@/lib/api";

let inFlight: Promise<User | null> | null = null;

export function currentFirebaseUser(): User | null {
  return auth.currentUser;
}

export async function ensureFirebaseAuth(): Promise<User | null> {
  if (auth.currentUser) return auth.currentUser;
  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      const { token } = await apiFetch<{ token: string }>("/api/firebase-token", {
        method: "POST",
      });

      if (!token) return null;

      const credential = await signInWithCustomToken(auth, token);
      return credential.user;
    } catch {
      return null;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

export async function signOutFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
  }
}