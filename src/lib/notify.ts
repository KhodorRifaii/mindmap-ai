import { prisma } from "@/lib/prisma/client";

interface NotifyInput {
  userId: string;
  type: "comment" | "fork" | "invite" | "ai_ready";
  message: string;
  link?: string;
}

export async function createNotification({ userId, type, message, link }: NotifyInput) {
  try {
    await prisma.notification.create({
      data: { userId, type, message, link: link ?? null },
    });
  } catch (err) {
    console.error("[createNotification]", err);
  }
}