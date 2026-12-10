import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";

function isLocalOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

function resolveBase(requestOrigin: string): string {
  const allowedOrigins = new Set<string>();

  const configuredRaw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  let configuredOrigin: string | null = null;
  if (configuredRaw) {
    try {
      const parsed = new URL(configuredRaw);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        configuredOrigin = parsed.origin;
        allowedOrigins.add(parsed.origin);
      }
    } catch {
      // Ignore malformed NEXT_PUBLIC_APP_URL
    }
  }

  // Never trust raw X-Forwarded-Host / X-Forwarded-Proto headers.
  // In non-production on localhost/127.0.0.1, allow requestOrigin directly.
  if (process.env.NODE_ENV !== "production" && isLocalOrigin(requestOrigin)) {
    return requestOrigin;
  }

  if (configuredOrigin && allowedOrigins.has(configuredOrigin)) {
    return configuredOrigin;
  }

  return requestOrigin;
}

function safeNext(raw: string | null, base: string): string {
  if (!raw) return "/dashboard";
  if (
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(raw)
  ) {
    return "/dashboard";
  }

  try {
    const resolved = new URL(raw, base);
    if (resolved.origin !== new URL(base).origin) {
      return "/dashboard";
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/dashboard";
  }
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const base = resolveBase(origin);
  const next = safeNext(searchParams.get("next"), base);

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      await prisma.user.upsert({
        where:  { id: data.user.id },
        update: {
          name:      data.user.user_metadata?.full_name ?? null,
          avatarUrl: data.user.user_metadata?.avatar_url ?? null,
        },
        create: {
          id:        data.user.id,
          email:     data.user.email!,
          name:      data.user.user_metadata?.full_name ?? null,
          avatarUrl: data.user.user_metadata?.avatar_url ?? null,
          provider:  "GOOGLE",
        },
      });

      return NextResponse.redirect(new URL(next, base));
    }

    console.error("[GET /auth/callback] exchange failed", error);
  }

  return NextResponse.redirect(new URL("/login?error=auth_failed", base));
}
