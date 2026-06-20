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

export const anthropic = {
  messages: {
    async create(opts: {
      model: string;
      max_tokens: number;
      system?: string;
      messages: Message[];
    }): Promise<{ content: Block[] }> {
      const userText = opts.messages.map((m) => toText(m.content)).join("\n\n");

      const prompt = opts.system
        ? `${opts.system}\n\n---\n\n${userText}`
        : userText;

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
      try {
        text = result.text ?? "";
      } catch {
        text = "";
      }
      if (!text && (result as any)?.candidates?.[0]?.content?.parts) {
        text = (result as any).candidates[0].content.parts
          .map((p: any) => p?.text ?? "")
          .join("");
      }

      return { content: [{ type: "text", text }] };
    },
  },
};