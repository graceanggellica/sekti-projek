import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";

// GET /api/videos/[id] - Mendapatkan video berdasarkan ID
export async function GET(request, context) {
  try {
    const params = await context?.params;
    const rawId = params?.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!id) {
      return NextResponse.json({ error: "Video id wajib" }, { status: 400 });
    }

    const video = await prisma.video.findUnique({ where: { id } });

    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    return NextResponse.json(video);
  } catch (error) {
    console.error("Error fetching video:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// PATCH /api/videos/[id] - Memperbarui video berdasarkan ID
export async function PATCH(request, context) {
  try {
    const params = await context?.params;
    const rawId = params?.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;
    const body = await request.json();
    const { title, url, description, durationSec } = body;

    if (!id) {
      return NextResponse.json({ error: "Video id wajib" }, { status: 400 });
    }

    // Authn + basic role check (DOSEN/ADMIN only)
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          get(name) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return NextResponse.json({ error: error.message }, { status: 401 });
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
    if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verifikasi video exists
    const existingVideo = await prisma.video.findUnique({ where: { id } });

    if (!existingVideo) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    // Persiapkan data update
    const updateData = {};
    
    if (title !== undefined) updateData.title = title;
    if (url !== undefined) updateData.url = url;
    if (description !== undefined) updateData.description = description;
    if (durationSec !== undefined) updateData.durationSec = durationSec;

    // Update video
    const updatedVideo = await prisma.video.update({
      where: { id },
      data: updateData,
      include: { weeks: true },
    });

    return NextResponse.json(updatedVideo);
  } catch (error) {
    console.error("Error updating video:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/videos/[id] - Menghapus video berdasarkan ID
export async function DELETE(request, context) {
  try {
    const params = await context?.params;
    const rawId = params?.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!id) {
      return NextResponse.json({ error: "Video id wajib" }, { status: 400 });
    }

    // Authn + basic role check (DOSEN/ADMIN only)
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          get(name) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return NextResponse.json({ error: error.message }, { status: 401 });
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
    if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verifikasi video exists
    const existingVideo = await prisma.video.findUnique({ where: { id } });

    if (!existingVideo) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    await prisma.video.delete({ where: { id } });

    return NextResponse.json({ message: "Video deleted successfully" });
  } catch (error) {
    console.error("Error deleting video:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
