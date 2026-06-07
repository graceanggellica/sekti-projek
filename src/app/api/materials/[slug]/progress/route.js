import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

async function authorizeDosen() {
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

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw { message: "Unauthorized", status: 401 };
  }

  const me = await prisma.users.findUnique({
    where: { id: user.id },
    select: { role: true },
  });
  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
    throw { message: "Forbidden", status: 403 };
  }

  return user;
}

export async function GET(request, context) {
  try {
    await authorizeDosen();

    const params = await Promise.resolve(context.params);
    const slug = params?.slug;
    if (!slug) {
      return NextResponse.json(
        { error: "Parameter slug materi diperlukan" },
        { status: 400 }
      );
    }

    let materialData = null;
    const materialBySlug = await prisma.material.findUnique({
      where: { slug },
      select: { title: true, slug: true },
    });

    if (materialBySlug) {
      materialData = materialBySlug;
    } else {
      const weekBySlug = await prisma.week.findUnique({
        where: { slug },
        include: { material: { select: { title: true, slug: true } } },
      });
      if (weekBySlug && weekBySlug.material) {
        materialData = weekBySlug.material;
      }
    }

    if (!materialData) {
      return NextResponse.json(
        { error: `Materi untuk slug '${slug}' tidak ditemukan` },
        { status: 404 }
      );
    }

    const allStudents = await prisma.users.findMany({
      where: {
        role: "MAHASISWA",
      },
      include: {
        mahasiswa: true,
      },
      orderBy: {
        mahasiswa: {
          nim: "asc",
        },
      },
    });

    const progressRecords = await prisma.userMaterialProgress.findMany({
      where: {
        material_slug: materialData.slug,
      },
    });

    const progressMap = new Map();
    progressRecords.forEach((record) => {
      progressMap.set(record.user_id, record);
    });

    const studentProgress = allStudents.map((student) => {
      const progressRecord = progressMap.get(student.id);
      const userName = student.name || "Unknown User";
      const userInitials = userName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase();

      if (progressRecord) {
        const progressValue =
          progressRecord.total_slides > 0
            ? Math.round(
                ((progressRecord.last_slide || 0) /
                  progressRecord.total_slides) *
                  100
              )
            : 0;
        const isCompleted = progressRecord.completed_at != null;
        return {
          nim: student.mahasiswa?.nim || null,
          name: userName,
          initials: userInitials,
          progress: isCompleted ? 100 : progressValue,
          status: isCompleted ? "COMPLETED" : "IN_PROGRESS",
          completedAt: progressRecord.completed_at
            ? new Date(progressRecord.completed_at).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : null,
          kelas: student.mahasiswa?.className || "N/A",
        };
      }

      return {
        nim: student.mahasiswa?.nim || null,
        name: userName,
        initials: userInitials,
        progress: 0,
        status: "NOT_STARTED",
        completedAt: null,
        kelas: student.mahasiswa?.className || "N/A",
      };
    });

    return NextResponse.json({
      material: {
        title: materialData.title,
      },
      studentProgress,
    });
  } catch (err) {
    console.error("GET /api/materials/[slug]/progress error:", err);
    const status = err.status || 500;
    const message = err.message || "Gagal mengambil data progress";
    return NextResponse.json({ error: message }, { status });
  }
}
