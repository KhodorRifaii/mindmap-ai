import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";

export const dynamic = "force-dynamic";

const MAX_CONTENT = 8000;
const TITLE_LENGTH = 48;

function titleFrom(content: string): string {
  const clean = content.replace(/\s+/g, " ").trim();
  if (clean.length <= TITLE_LENGTH) return clean;
  return clean.slice(0, TITLE_LENGTH).trimEnd() + "…";
}

async function ownThread(threadId: string, userId: string) {
  return prisma.chatThread.findFirst({
    where: { id: threadId, userId },
    select: { id: true, title: true },
  });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const thread = await ownThread(id, user.id);
    if (!thread) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    const rows = await prisma.chatMessage.findMany({
      where: { threadId: id },
      orderBy: { createdAt: "asc" },
    });

    const messages = rows.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: m.createdAt,
    }));

    return NextResponse.json({ messages });
  } catch (err) {
    console.error("[GET /api/threads/[id]]", err);
    return NextResponse.json({ error: "Failed to load conversation" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const thread = await ownThread(id, user.id);
    if (!thread) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    const body = await request.json();
    const { role, content } = body ?? {};

    if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
      return NextResponse.json({ error: "role and content are required" }, { status: 400 });
    }

    const trimmed = content.trim();
    if (!trimmed) {
      return NextResponse.json({ error: "content cannot be empty" }, { status: 400 });
    }

    const message = await prisma.chatMessage.create({
      data: { threadId: id, role, content: trimmed.slice(0, MAX_CONTENT) },
    });

    const shouldTitle = role === "user" && thread.title === "New chat";

    await prisma.chatThread.update({
      where: { id },
      data: shouldTitle
        ? { title: titleFrom(trimmed), updatedAt: new Date() }
        : { updatedAt: new Date() },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/threads/[id]]", err);
    return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const result = await prisma.chatThread.deleteMany({
      where: { id, userId: user.id },
    });

    if (result.count === 0) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/threads/[id]]", err);
    return NextResponse.json({ error: "Failed to delete conversation" }, { status: 500 });
  }
}