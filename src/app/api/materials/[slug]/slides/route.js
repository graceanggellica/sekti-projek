// src/app/api/materials/[slug]/slides/route.js
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Fungsi GET (tidak berubah)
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
        pdfUrl: true,
        totalSlides: true,
        slides: {
          orderBy: { page_index: "asc" },
          select: {
            id: true,
            page_index: true,
            kind: true,
            assetUrl: true,
            payload: true,
            created_at: true,
            updated_at: true,
          },
        },
      },
    });
    if (!material) {
      return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({
      material: {
        slug: material.slug,
        title: material.title,
        description: material.description,
        pdfUrl: material.pdfUrl,
        totalSlides: material.totalSlides ?? material.slides.length,
        slides: material.slides.map((slide) => ({
          id: slide.id,
          index: slide.page_index,
          kind: slide.kind,
          assetUrl: slide.assetUrl,
          payload: slide.payload,
          createdAt: slide.created_at,
          updatedAt: slide.updated_at,
        })),
      },
    });
  } catch (err) {
    console.error("GET /api/materials/[slug]/slides error:", err);
    return NextResponse.json({ error: err?.message || "Gagal mengambil slide materi" }, { status: 500 });
  }
}

// Helper otorisasi
async function authorizeDosenOrAdmin() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      async get(name) {
        return cookieStore.get(name)?.value;
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) throw new Error("Forbidden");
  return user;
}

// ======== FUNGSI POST YANG DIPERBAIKI ========
export async function POST(request, context) {
  try {
    await authorizeDosenOrAdmin();
    const params = await Promise.resolve(context?.params);
    let slug = params?.slug;
    if (Array.isArray(slug)) slug = slug[0];
    if (!slug) return NextResponse.json({ error: "Parameter slug materi diperlukan" }, { status: 400 });

    const body = await request.json();
    const { type, payload, insertAt } = body;

    if (type !== "CODE_EMBED" || !payload || typeof insertAt !== "number") {
      return NextResponse.json({ error: "Request body tidak valid" }, { status: 400 });
    }

    const materialExists = await prisma.material.findUnique({ where: { slug }, select: { slug: true } });
    if (!materialExists) return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });

    const result = await prisma.$transaction(async (tx) => {
      // *** PERBAIKAN UTAMA DI SINI ***
      // 1. Ambil semua slide yang perlu digeser, urutkan dari yang terbesar
      const slidesToShift = await tx.materialSlide.findMany({
        where: {
          material_slug: slug,
          page_index: { gte: insertAt },
        },
        orderBy: {
          page_index: "desc", // Urutkan dari belakang
        },
      });

      // 2. Geser satu per satu dari yang terbesar untuk menghindari konflik
      for (const slide of slidesToShift) {
        await tx.materialSlide.update({
          where: { id: slide.id },
          data: { page_index: slide.page_index + 1 },
        });
      }

      // 3. Setelah ada ruang kosong, buat slide baru di posisi yang benar
      const newSlide = await tx.materialSlide.create({
        data: {
          material_slug: slug,
          page_index: insertAt,
          kind: "CODE_EMBED",
          assetUrl: null,
          payload: payload,
        },
      });
      return newSlide;
    });

    return NextResponse.json({ success: true, slide: result }, { status: 201 });
  } catch (err) {
    const status = err.message === "Unauthorized" ? 401 : err.message === "Forbidden" ? 403 : 500;
    console.error("POST /api/materials/[slug]/slides error:", err);
    return NextResponse.json({ error: err?.message || "Gagal menambah slide baru" }, { status });
  }
}

export async function DELETE(request, context) {
  try {
    await authorizeDosenOrAdmin();

    const params = await Promise.resolve(context?.params);
    let slug = params?.slug;
    if (Array.isArray(slug)) slug = slug[0];
    if (!slug) return NextResponse.json({ error: "Parameter slug materi diperlukan" }, { status: 400 });

    let slideId = null;
    try {
      const body = await request.json();
      if (body?.slideId) slideId = String(body.slideId);
    } catch (_) {
      // ignore parse error, will validate below
    }

    if (!slideId) {
      return NextResponse.json({ error: "slideId wajib disediakan" }, { status: 400 });
    }

    const slide = await prisma.materialSlide.findUnique({
      where: { id: slideId },
      select: {
        id: true,
        material_slug: true,
        page_index: true,
      },
    });

    if (!slide || slide.material_slug !== slug) {
      return NextResponse.json({ error: "Slide tidak ditemukan" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.materialSlide.delete({ where: { id: slideId } });
      const slidesToShift = await tx.materialSlide.findMany({
        where: {
          material_slug: slug,
          page_index: {
            gt: slide.page_index,
          },
        },
        orderBy: { page_index: "asc" },
      });

      for (const s of slidesToShift) {
        await tx.materialSlide.update({
          where: { id: s.id },
          data: { page_index: s.page_index - 1 },
        });
      }

      const remaining = await tx.materialSlide.count({ where: { material_slug: slug } });
      await tx.material.update({
        where: { slug },
        data: { totalSlides: remaining },
      });
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    const status = err.message === "Unauthorized" ? 401 : err.message === "Forbidden" ? 403 : 500;
    console.error("DELETE /api/materials/[slug]/slides error:", err);
    return NextResponse.json({ error: err?.message || "Gagal menghapus slide" }, { status });
  }
}

