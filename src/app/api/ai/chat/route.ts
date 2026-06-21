import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { anthropic, MODEL, MAX_TOKENS } from "@/lib/ai/client";
import { PROMPTS } from "@/lib/ai/prompts";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { messages, mapTitle, nodeLabels } = await request.json();

    const stream = await anthropic.messages.stream({
      model:      MODEL,
      max_tokens: MAX_TOKENS,
      system:     PROMPTS.TUTOR(mapTitle, nodeLabels ?? []),
      messages,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (chunk.type === "content_block_delta" && chunk.delta.type === "text_delta") {
              controller.enqueue(encoder.encode(chunk.delta.text));
            }
          }
        } catch (err) {
          console.error("[chat stream]", err);
          controller.enqueue(encoder.encode("\n\nSorry — I couldn't finish that response. Please try again."));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (err) {
    console.error("[POST /api/ai/chat]", err);
    return NextResponse.json({ error: "AI request failed" }, { status: 500 });
  }
}