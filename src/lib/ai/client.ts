import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export const MODEL = "gemini-2.5-flash";
export const MAX_TOKENS = 8192;

type Block = { type: "text"; text: string };
type Message = { role: "user" | "assistant"; content: string | Block[] };

function toText(content: string | Block[]): string {
  if (typeof content === "string") return content;
  return content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
}

function buildPrompt(system: string | undefined, messages: Message[]): string {
  const userText = messages.map((m) => toText(m.content)).join("\n\n");
  return system ? `${system}\n\n---\n\n${userText}` : userText;
}

export const anthropic = {
  messages: {
    async create(opts: {
      model: string;
      max_tokens: number;
      system?: string;
      messages: Message[];
    }): Promise<{ content: Block[] }> {
      const prompt = buildPrompt(opts.system, opts.messages);

      const result = await genAI.models.generateContent({
        model: opts.model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          maxOutputTokens: opts.max_tokens,
          temperature: 0.7,
          ...(opts.system ? { systemInstruction: opts.system } : {}),
        },
      });

      let text = "";
      try { text = result.text ?? ""; } catch { text = ""; }
      if (!text && (result as any)?.candidates?.[0]?.content?.parts) {
        text = (result as any).candidates[0].content.parts.map((p: any) => p?.text ?? "").join("");
      }
      return { content: [{ type: "text", text }] };
    },

    async stream(opts: {
      model: string;
      max_tokens: number;
      system?: string;
      messages: Message[];
    }): Promise<AsyncIterable<{ type: string; delta: { type: string; text: string } }>> {
      const prompt = buildPrompt(opts.system, opts.messages);

      const result = await genAI.models.generateContentStream({
        model: opts.model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          maxOutputTokens: opts.max_tokens,
          temperature: 0.7,
          ...(opts.system ? { systemInstruction: opts.system } : {}),
        },
      });

      async function* iterator() {
        for await (const chunk of result) {
          let piece = "";
          try { piece = (chunk as any).text ?? ""; } catch { piece = ""; }
          if (!piece && (chunk as any)?.candidates?.[0]?.content?.parts) {
            piece = (chunk as any).candidates[0].content.parts.map((p: any) => p?.text ?? "").join("");
          }
          if (piece) {
            yield { type: "content_block_delta", delta: { type: "text_delta", text: piece } };
          }
        }
      }

      return iterator();
    },
  },
};