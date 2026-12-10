import path from "node:path";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { requireMapAccess } from "@/lib/mapAuth";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma/client";
import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_BASE64_CHARS = Math.ceil(MAX_FILE_BYTES / 3) * 4 + 4;
const MAX_FILENAME_LEN = 120;

const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // PK\x03\x04 (DOCX container)

type AllowedExt = ".pdf" | ".docx" | ".txt" | ".md";

type AllowedRule = {
  ext: AllowedExt;
  safeMimeType: string;
  allowedClientMimes: ReadonlySet<string>;
  matchesContent: (buffer: Buffer) => boolean;
};

const ALLOWED_TYPES: Readonly<Record<AllowedExt, AllowedRule>> = {
  ".pdf": {
    ext: ".pdf",
    safeMimeType: "application/pdf",
    allowedClientMimes: new Set(["", "application/pdf", "application/octet-stream"]),
    matchesContent: (buf) => buf.length >= PDF_MAGIC.length && buf.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC),
  },
  ".docx": {
    ext: ".docx",
    safeMimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    allowedClientMimes: new Set([
      "",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/octet-stream",
      "application/zip",
    ]),
    matchesContent: (buf) => buf.length >= ZIP_MAGIC.length && buf.subarray(0, ZIP_MAGIC.length).equals(ZIP_MAGIC),
  },
  ".txt": {
    ext: ".txt",
    safeMimeType: "text/plain",
    allowedClientMimes: new Set(["", "text/plain", "application/octet-stream"]),
    matchesContent: (buf) => !buf.includes(0),
  },
  ".md": {
    ext: ".md",
    safeMimeType: "text/plain",
    allowedClientMimes: new Set([
      "",
      "text/markdown",
      "text/x-markdown",
      "text/plain",
      "application/octet-stream",
    ]),
    matchesContent: (buf) => !buf.includes(0),
  },
};

type Incoming =
  | { kind: "ok"; mapId: string; filename: string; mimeType: string; buffer: Buffer }
  | { kind: "too_large" }
  | { kind: "invalid" };

function sanitizeFilename(rawName: string): string {
  const normalized = rawName.replace(/\\/g, "/");
  const base = path.posix.basename(normalized);
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^\.+/, "")
    .replace(/_+/g, "_");

  if (!cleaned) return "document";
  if (cleaned.length <= MAX_FILENAME_LEN) return cleaned;

  const ext = path.posix.extname(cleaned);
  const stemMax = Math.max(1, MAX_FILENAME_LEN - ext.length);
  return `${cleaned.slice(0, stemMax)}${ext}`;
}

function validateUpload(
  safeFilename: string,
  rawMimeType: string,
  buffer: Buffer
): { ok: true; ext: AllowedExt; safeMimeType: string } | { ok: false; error: string } {
  const ext = path.posix.extname(safeFilename).toLowerCase();

  if (ext === ".doc") {
    return {
      ok: false,
      error: "Legacy .doc format is not supported. Please save as .docx and re-upload.",
    };
  }

  if (!Object.prototype.hasOwnProperty.call(ALLOWED_TYPES, ext)) {
    return {
      ok: false,
      error: "Unsupported file type. Upload a PDF, Word (.docx), Markdown (.md), or text (.txt) file.",
    };
  }

  const rule = ALLOWED_TYPES[ext as AllowedExt];
  const normalizedMime = (rawMimeType ?? "").split(";")[0].trim().toLowerCase();

  if (!rule.allowedClientMimes.has(normalizedMime)) {
    return {
      ok: false,
      error: "File MIME type does not match an allowed document format.",
    };
  }

  if (!rule.matchesContent(buffer)) {
    return {
      ok: false,
      error: "File content does not match the declared file type.",
    };
  }

  return { ok: true, ext: rule.ext, safeMimeType: rule.safeMimeType };
}

async function readIncoming(request: Request): Promise<Incoming> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = await request.json();
    const { mapId, filename, mimeType, data } = body ?? {};
    if (typeof mapId !== "string" || !mapId.trim() || typeof filename !== "string" || typeof data !== "string") {
      return { kind: "invalid" };
    }
    if (data.length > MAX_BASE64_CHARS) {
      return { kind: "too_large" };
    }
    const buffer = Buffer.from(data, "base64");
    if (buffer.length > MAX_FILE_BYTES) {
      return { kind: "too_large" };
    }
    return {
      kind: "ok",
      mapId: mapId.trim(),
      filename,
      mimeType: typeof mimeType === "string" ? mimeType : "",
      buffer,
    };
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const mapId = formData.get("mapId");
  if (!file || typeof mapId !== "string" || !mapId.trim() || typeof file.arrayBuffer !== "function") {
    return { kind: "invalid" };
  }

  if (file.size > MAX_FILE_BYTES) {
    return { kind: "too_large" };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > MAX_FILE_BYTES) {
    return { kind: "too_large" };
  }

  return {
    kind: "ok",
    mapId: mapId.trim(),
    filename: file.name,
    mimeType: file.type,
    buffer,
  };
}

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const incoming = await readIncoming(request);
    if (incoming.kind === "too_large") {
      return NextResponse.json({ error: "File exceeds the 10 MB size limit." }, { status: 413 });
    }
    if (incoming.kind === "invalid") {
      return NextResponse.json({ error: "file and mapId required" }, { status: 400 });
    }

    const { mapId, filename: rawFilename, mimeType, buffer } = incoming;

    if (buffer.length === 0) {
      return NextResponse.json({ error: "That file appears to be empty." }, { status: 400 });
    }

    // Verify caller has write access to the target map BEFORE storage upload or DB write
    const access = await requireMapAccess(mapId, user.id, "write");
    if (!access.ok) return access.response;

    // Sanitize filename and strictly validate extension, MIME type, and file header BEFORE uploading
    const safeOriginalName = sanitizeFilename(rawFilename);
    const validation = validateUpload(safeOriginalName, mimeType, buffer);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const supabase = await createClient();
    const storagePath = `${user.id}/${uuidv4()}${validation.ext}`;

    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(storagePath, buffer, {
        contentType: validation.safeMimeType,
        upsert: false,
      });
    if (uploadError) throw uploadError;

    // Force Content-Disposition: attachment on downloads via Supabase download query param
    const { data: urlData } = supabase.storage
      .from("documents")
      .getPublicUrl(storagePath, { download: safeOriginalName });

    const doc = await prisma.document.create({
      data: {
        mapId,
        filename: safeOriginalName,
        fileUrl: urlData.publicUrl,
        processed: false,
      },
    });

    let text = "";
    try {
      text = await extractTextFromBuffer(validation.ext, buffer);
    } catch (e) {
      console.error("[upload] extraction error", e);
      return NextResponse.json(
        { error: "Couldn't read this file. It may be corrupted or password-protected." },
        { status: 422 }
      );
    }

    text = text.replace(/\u0000/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

    if (text.length < 30) {
      return NextResponse.json(
        { error: "No readable text found. If this is a scanned or image-only file, it needs OCR — try a text-based PDF or Word document." },
        { status: 422 }
      );
    }

    await prisma.document.update({ where: { id: doc.id }, data: { processed: true } });

    return NextResponse.json({ documentId: doc.id, text });
  } catch (err) {
    console.error("[POST /api/upload]", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

async function extractTextFromBuffer(ext: AllowedExt, buffer: Buffer): Promise<string> {
  if (ext === ".txt" || ext === ".md") {
    return buffer.toString("utf-8");
  }

  if (ext === ".docx") {
    const result = await mammoth.extractRawText({ buffer });
    return result.value ?? "";
  }

  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return Array.isArray(text) ? text.join("\n") : text;
}
