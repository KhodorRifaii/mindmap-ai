import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://mindmap-ai.vercel.app";

  const publicMaps = await prisma.map.findMany({
    where:   { isPublic: true },
    select:  { id: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take:    500,
  });

  const staticPages = ["/", "/login", "/register", "/explore"];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticPages.map((p) => `  <url>
    <loc>${baseUrl}${p}</loc>
    <changefreq>weekly</changefreq>
    <priority>${p === "/" ? "1.0" : "0.7"}</priority>
  </url>`).join("\n")}
${publicMaps.map((m) => `  <url>
    <loc>${baseUrl}/explore/${m.id}</loc>
    <lastmod>${m.updatedAt.toISOString().split("T")[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>`).join("\n")}
</urlset>`;

  return new NextResponse(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}