import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { anthropic, MODEL, MAX_TOKENS } from "@/lib/ai/client";
import { parseAiJson } from "@/lib/utils";

interface ExplainResult {
  overview: string;
  keyPoints: string[];
  examples: { title: string; detail: string }[];
  imageQuery: string;
}

async function fetchImage(query: string): Promise<string | null> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return null;
  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`,
      { headers: { Authorization: `Client-ID ${key}` } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.results?.[0]?.urls?.regular ?? null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { label, summary, mapTitle } = await request.json();
    if (!label) return NextResponse.json({ error: "label required" }, { status: 400 });

    const system = `You are an expert tutor. Given a concept, produce a rich, structured explanation as JSON.
Respond ONLY with valid JSON, no markdown, in this exact shape:
{
  "overview": "2-3 sentence clear explanation",
  "keyPoints": ["point 1", "point 2", "point 3"],
  "examples": [{"title": "Example name", "detail": "1 sentence explaining it"}, {"title": "...", "detail": "..."}],
  "imageQuery": "2-4 words for an image search that best represents this concept visually"
}
Keep it concise, accurate, and student-friendly. 3-4 key points, 2-3 examples. Do NOT use markdown formatting (no asterisks, no bold markers) inside any string values — write plain text only.`;

    const prompt = `Concept: "${label}"${summary ? `\nExisting summary: ${summary}` : ""}${mapTitle ? `\nFrom knowledge map: ${mapTitle}` : ""}\n\nExplain this concept.`;

    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = response.content[0]?.type === "text" ? response.content[0].text : "";
    const parsed = parseAiJson<ExplainResult>(raw);

    if (!parsed) {
      return NextResponse.json({ error: "Could not generate explanation" }, { status: 422 });
    }

    const imageUrl = await fetchImage(parsed.imageQuery || label);

    return NextResponse.json({
      overview:  parsed.overview ?? summary ?? "",
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.slice(0, 5) : [],
      examples:  Array.isArray(parsed.examples) ? parsed.examples.slice(0, 4) : [],
      imageUrl,
    });
  } catch (err) {
    console.error("[POST /api/ai/explain]", err);
    return NextResponse.json({ error: "Explain failed" }, { status: 500 });
  }
}