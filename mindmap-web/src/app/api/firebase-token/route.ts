import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { createFirebaseToken } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const token = await createFirebaseToken(user.id, {
      email: user.email ?? null,
    });

    return NextResponse.json({ token });
  } catch (err) {
    console.error("[POST /api/firebase-token]", err);
    return NextResponse.json(
      { error: "Could not create a Firebase token" },
      { status: 500 },
    );
  }
}