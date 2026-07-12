import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma/client";

export async function DELETE() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await prisma.user.delete({ where: { id: user.id } });

    const adminSupabase = await createClient();
    await adminSupabase.auth.admin?.deleteUser(user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/user/delete]", err);
    return NextResponse.json({ error: "Deletion failed" }, { status: 500 });
  }
}