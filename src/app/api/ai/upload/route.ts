import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma/client";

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

    const filename = `${uuidv4()}-${file.name}`;
    const buffer   = Buffer.from(await file.arrayBuffer());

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

    const text = await extractTextFromFile(file);

    return NextResponse.json({ documentId: doc.id, text });
  } catch (err) {
    console.error("[POST /api/upload]", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

async function extractTextFromFile(file: File): Promise<string> {
  if (file.type === "text/plain") {
    return await file.text();
  }

  return `[PDF content extracted from: ${file.name}]
Install pdf-parse for full PDF text extraction.`;
}