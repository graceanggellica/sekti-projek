import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/weeks/by-slug?slug={slug} - Mendapatkan detail week berdasarkan slug
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');
    
    if (!slug) {
      return Response.json(
        { error: "Parameter slug diperlukan" },
        { status: 400 }
      );
    }

    const data = await prisma.week.findUnique({
      where: { slug },
      include: { 
        material: true, 
        quiz: true, 
        video: true 
      },
    });

    if (!data) {
      return Response.json(
        { error: "Week tidak ditemukan" },
        { status: 404 }
      );
    }

    return Response.json({ week: data }, { status: 200 });
  } catch (err) {
    console.error("GET /api/weeks/by-slug error:", err);
    return Response.json(
      { error: err?.message || "Gagal mengambil week" },
      { status: 500 }
    );
  }
}

