import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserFromRequest } from "@/lib/supabase/api-auth";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma/client";
import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";

export async function POST(request: Request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const supabase = await createClient();

    const formData = await request.formData();
    const file  = formData.get("file") as File | null;
    const mapId = formData.get("mapId") as string | null;
    if (!file || !mapId) {
      return NextResponse.json({ error: "file and mapId required" }, { status: 400 });
    }

    const buffer   = Buffer.from(await file.arrayBuffer());
    const filename = `${uuidv4()}-${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(`${user.id}/${filename}`, buffer, { contentType: file.type });
    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage
      .from("documents")
      .getPublicUrl(`${user.id}/${filename}`);

    const doc = await prisma.document.create({
      data: { mapId, filename: file.name, fileUrl: urlData.publicUrl, processed: false },
    });

    let text = "";
    try {
      text = await extractTextFromFile(file, buffer);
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

async function extractTextFromFile(file: File, buffer: Buffer): Promise<string> {
  const name = file.name.toLowerCase();
  const type = file.type;

  if (type === "text/plain" || name.endsWith(".txt") || name.endsWith(".md")) {
    return buffer.toString("utf-8");
  }

  if (
    type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    name.endsWith(".docx")
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value ?? "";
  }

  if (name.endsWith(".doc") && !name.endsWith(".docx")) {
    throw new Error("Legacy .doc format is not supported. Please save as .docx and re-upload.");
  }

  if (type === "application/pdf" || name.endsWith(".pdf")) {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    return Array.isArray(text) ? text.join("\n") : text;
  }

  throw new Error("Unsupported file type. Upload a PDF, Word (.docx), or text file.");
}