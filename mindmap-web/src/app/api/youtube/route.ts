import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { prisma } from "@/lib/prisma/client";
import { YoutubeTranscript } from "youtube-transcript";

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{11})/,
    /^([\w-]{11})$/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { url, mapId } = await request.json();
    if (!url || !mapId) {
      return NextResponse.json({ error: "url and mapId required" }, { status: 400 });
    }

    const map = await prisma.map.findFirst({
      where: { id: mapId, ownerId: user.id },
      select: { id: true },
    });
    if (!map) return NextResponse.json({ error: "Map not found" }, { status: 404 });

    const videoId = extractVideoId(String(url).trim());
    if (!videoId) {
      return NextResponse.json({ error: "That doesn't look like a valid YouTube link." }, { status: 400 });
    }

    let segments;
    try {
      segments = await YoutubeTranscript.fetchTranscript(videoId);
    } catch {
      return NextResponse.json(
        { error: "Couldn't get a transcript for this video. It may have captions disabled, be private, or age-restricted." },
        { status: 422 }
      );
    }

    let text = segments.map((s) => s.text).join(" ");
    text = text
      .replace(/&amp;#39;/g, "'")
      .replace(/&amp;quot;/g, '"')
      .replace(/&amp;amp;/g, "&")
      .replace(/\[.*?\]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (text.length < 30) {
      return NextResponse.json(
        { error: "This video's transcript was too short or empty to build a map from." },
        { status: 422 }
      );
    }

    const doc = await prisma.document.create({
      data: {
        mapId,
        filename: `YouTube: ${videoId}`,
        fileUrl: `https://www.youtube.com/watch?v=${videoId}`,
        processed: true,
      },
    });

    return NextResponse.json({ documentId: doc.id, text });
  } catch (err) {
    console.error("[POST /api/youtube]", err);
    return NextResponse.json({ error: "Failed to process video" }, { status: 500 });
  }
}