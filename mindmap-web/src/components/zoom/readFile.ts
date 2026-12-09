/**
 * Reads a dropped file in the browser only. Nothing here touches the network:
 * text files use File.text(); PDFs load unpdf's bundled pdf.js by dynamic import
 * (worker inlined, runs on this thread) and read at most the first 20 pages.
 */

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_PAGES = 20;
const PDF_TIMEOUT_MS = 15_000;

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
    const text = await file.text();
    if (!text.trim()) throw new ReadError("empty");
    return { pages: [text], notes: [] };
  }
  return readPdf(file);
}

type PdfTextItem = { str?: string; hasEOL?: boolean };

async function readPdf(file: File): Promise<ReadResult> {
  const data = new Uint8Array(await file.arrayBuffer());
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
    for (let i = 1; i <= count; i++) {
      if (timedOut) throw new ReadError("timeout");
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      let text = "";
      for (const item of content.items as PdfTextItem[]) {
        if (typeof item.str !== "string") continue;
        text += item.str + (item.hasEOL ? "\n" : "");
      }
      page.cleanup();
      pages.push(text);
      chars += text.replace(/\s+/g, "").length;
      await nextFrame(); // keep the page responsive between pages
    }
    await task.destroy();
    if (chars < 200) throw new ReadError("scan");
    const notes = total > MAX_PAGES ? [`Read the first ${MAX_PAGES} of ${total} pages.`] : [];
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
