import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export const MODEL = "gemini-2.5-flash";
export const MAX_TOKENS = 4096;

type Block = { type: "text"; text: string };
type Message = { role: "user" | "assistant"; content: string | Block[] };

function toText(content: string | Block[]): string {
  if (typeof content === "string") return content;
  return content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
}

export const anthropic = {
  messages: {
    async create(opts: {
      model: string;
      max_tokens: number;
      system?: string;
      messages: Message[];
    }): Promise<{ content: Block[] }> {
      const contents = opts.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: toText(m.content) }],
      }));

      const result = await genAI.models.generateContent({
        model: opts.model,
        contents,
        config: {
          maxOutputTokens: opts.max_tokens,
          ...(opts.system ? { systemInstruction: opts.system } : {}),
        },
      });

      return { content: [{ type: "text", text: result.text ?? "" }] };
    },
  },
};