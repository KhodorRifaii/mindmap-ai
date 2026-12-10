/**
 * Reads a dropped file in the browser only. Nothing here touches the network:
 * text files use File.text(); PDFs load unpdf's bundled pdf.js by dynamic import
 * (worker inlined, runs on this thread) and read at most the first 20 pages.
 */

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_PAGES = 20;
export const MAX_EXTRACTED_CHARS = 250_000;
const PDF_TIMEOUT_MS = 15_000;
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // "%PDF-"

/** Verifies the `%PDF-` magic header bytes within the leading 1024 bytes per PDF spec §7.5.2. */
function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length, 1024) - PDF_MAGIC.length;
  for (let i = 0; i <= limit; i++) {
    let match = true;
    for (let j = 0; j < PDF_MAGIC.length; j++) {
      if (bytes[i + j] !== PDF_MAGIC[j]) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

export type ReadErrorCode = "too-large" | "empty" | "scan" | "locked" | "corrupt" | "word" | "type" | "timeout";

export class ReadError extends Error {
  constructor(public code: ReadErrorCode) {
    super(code);
  }
}

export type ReadResult = { pages: string[]; notes: string[]; pagesTotal?: number };

function kindOf(file: File): "pdf" | "text" | "word" | "other" {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (file.type.startsWith("text/") || /\.(txt|md|markdown|text)$/.test(name)) return "text";
  if (/\.(docx?|odt|rtf)$/.test(name) || file.type.includes("word")) return "word";
  return "other";
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export async function readFileText(file: File): Promise<ReadResult> {
  const kind = kindOf(file);
  if (kind === "word") throw new ReadError("word");
  if (kind === "other") throw new ReadError("type");
  if (file.size > MAX_BYTES) throw new ReadError("too-large");
  if (file.size === 0) throw new ReadError("empty");

  if (kind === "text") {
    const raw = await file.text();
    if (!raw.trim()) throw new ReadError("empty");
    const truncated = raw.length > MAX_EXTRACTED_CHARS;
    const text = truncated ? raw.slice(0, MAX_EXTRACTED_CHARS) : raw;
    const notes = truncated
      ? ["Read the first 250,000 characters for browser preview."]
      : [];
    return { pages: [text], notes };
  }
  return readPdf(file);
}

type PdfTextItem = { str?: string; hasEOL?: boolean };

async function readPdf(file: File): Promise<ReadResult> {
  const data = new Uint8Array(await file.arrayBuffer());
  if (!hasPdfMagicHeader(data)) {
    throw new ReadError("corrupt");
  }
  const { getResolvedPDFJS } = await import("unpdf");
  const { getDocument } = await getResolvedPDFJS();
  // No URLs are passed (no cMaps, fonts or wasm), so pdf.js has nothing to fetch.
  const task = getDocument({ data, useSystemFonts: true, disableFontFace: true, maxImageSize: 1 });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    void task.destroy();
  }, PDF_TIMEOUT_MS);
  try {
    const pdf = await task.promise;
    const total = pdf.numPages;
    const count = Math.min(total, MAX_PAGES);
    const pages: string[] = [];
    let chars = 0;
    let totalExtractedChars = 0;
    let charCapped = false;
    for (let i = 1; i <= count; i++) {
      if (timedOut) throw new ReadError("timeout");
      if (totalExtractedChars >= MAX_EXTRACTED_CHARS) {
        charCapped = true;
        break;
      }
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      let text = "";
      for (const item of content.items as PdfTextItem[]) {
        if (typeof item.str !== "string") continue;
        const piece = item.str + (item.hasEOL ? "\n" : "");
        const remaining = MAX_EXTRACTED_CHARS - totalExtractedChars;
        if (remaining <= 0) {
          charCapped = true;
          break;
        }
        if (piece.length > remaining) {
          text += piece.slice(0, remaining);
          totalExtractedChars += remaining;
          charCapped = true;
          break;
        }
        text += piece;
        totalExtractedChars += piece.length;
      }
      page.cleanup();
      pages.push(text);
      chars += text.replace(/\s+/g, "").length;
      if (charCapped) break;
      await nextFrame(); // keep the page responsive between pages
    }
    await task.destroy();
    if (chars < 200) throw new ReadError("scan");
    const notes: string[] = [];
    if (total > MAX_PAGES) {
      notes.push(`Read the first ${MAX_PAGES} of ${total} pages.`);
    }
    if (charCapped) {
      notes.push("Read the first 250,000 characters for browser preview.");
    }
    return { pages, notes, pagesTotal: total };
  } catch (err) {
    if (err instanceof ReadError) throw err;
    if (timedOut) throw new ReadError("timeout");
    const name = (err as { name?: string })?.name ?? "";
    if (name === "PasswordException") throw new ReadError("locked");
    throw new ReadError("corrupt");
  } finally {
    clearTimeout(timer);
  }
}
