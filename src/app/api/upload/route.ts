import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma/client";
import { extractText, getDocumentProxy } from "unpdf";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const formData = await request.formData();
    const file     = formData.get("file") as File | null;
    const mapId    = formData.get("mapId") as string | null;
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

    const text = await extractTextFromFile(file, buffer);

    if (!text || text.trim().length < 20) {
      return NextResponse.json(
        { error: "Couldn't extract readable text from this file. If it's a scanned PDF, it may need OCR." },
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
  if (file.type === "text/plain") {
    return buffer.toString("utf-8");
  }

  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  }

  return "";
}