import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request, context) {
  try {
    const params = await Promise.resolve(context?.params);
    let slug = params?.slug;
    if (Array.isArray(slug)) slug = slug[0];
    if (!slug) {
      return NextResponse.json({ error: "Parameter slug diperlukan" }, { status: 400 });
    }

    const material = await prisma.material.findUnique({
      where: { slug },
      select: {
        slug: true,
        title: true,
        description: true,
        deckFile: true,
        pdfUrl: true,
        totalSlides: true,
        created_at: true,
        updated_at: true,
      },
    });

    if (!material) {
      return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ material });
  } catch (err) {
    console.error("GET /api/materials/[slug] error:", err);
    return NextResponse.json({
      error: err?.message || "Gagal mengambil materi",
    }, { status: 500 });
  }
}
