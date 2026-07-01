// src/app/api/quizzes/route.js
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

export async function GET(request) {
  const cookieStore = cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      get(name) {
        return cookieStore.get(name)?.value;
      },
    },
  });

  try {
    // 1. Dapatkan sesi pengguna yang sedang login
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError) return NextResponse.json({ error: authError.message }, { status: 401 });
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // 2. Dapatkan detail pengguna dari database kita
    const currentUser = await prisma.users.findUnique({
      where: { id: user.id },
      select: { kelas: true },
    });

    const { searchParams } = new URL(request.url);
    const weekId = searchParams.get("week_id");

    // 3. Ambil semua KUIS beserta pertanyaan, minggu, dan jadwalnya
    const allQuizzes = await prisma.quiz.findMany({
      include: {
        questions: { select: { id: true } },
        weeks: true,
        schedules: true,
      },
      orderBy: {
        created_at: "asc",
      },
    });

    // 4. Proses dan filter data untuk frontend
    const quizzesForUser = allQuizzes
      .map((quiz) => {
        // Jika weekId diberikan tapi kuis ini tidak termasuk dalam week tersebut, lewati
        if (weekId && (!quiz.weeks || quiz.weeks.length === 0 || !quiz.weeks.some(w => String(w.id) === weekId))) {
          return null;
        }

        // Cari jadwal yang spesifik untuk kelas pengguna
        let activeSchedule = quiz.schedules.find((s) => s.className === currentUser?.kelas);

        // Jika tidak ada jadwal untuk kelas pengguna, tapi ada jadwal lain, gunakan jadwal pertama sebagai referensi
        // agar kuis tetap muncul di UI (sesuai permintaan: "tetap muncul cuma tanggal aksesnya beda-beda")
        if (!activeSchedule && quiz.schedules.length > 0) {
          activeSchedule = quiz.schedules[0];
        }

        return {
          id: quiz.id,
          title: quiz.title,
          description: quiz.description,
          timeLimit: quiz.time_limit,
          totalQuestions: quiz.questions?.length || 0,
          // Informasi jadwal (bisa null jika benar-benar tidak ada jadwal di sistem)
          startTime: activeSchedule?.start_time || null,
          deadline: activeSchedule?.deadline || null,
          weeks: quiz.weeks || [],
        };
      })
      .filter(Boolean);

    return NextResponse.json({ quizzes: quizzesForUser }, { status: 200 });
  } catch (err) {
    console.error("Gagal mengambil quizzes dengan jadwal:", err);
    return NextResponse.json({ error: err?.message || "Gagal mengambil quizzes" }, { status: 500 });
  }
}

// --- FUNGSI POST TETAP SAMA, TIDAK PERLU DIUBAH ---
// Anda bisa membiarkan fungsi POST dan fungsi helper lainnya di bawah kode ini
// ... (sisa kode POST, slugify, ensureUniqueQuizId) ...

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function ensureUniqueQuizId(base) {
  let s = base || `quiz-${Math.random().toString(36).slice(2, 8)}`;
  let i = 1;
  while (true) {
    const found = await prisma.quiz.findUnique({ where: { id: s }, select: { id: true } });
    if (!found) return s;
    i += 1;
    s = `${base}-${i}`;
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    let id = String(body?.id || "").trim();
    const title = String(body?.title || "").trim();
    const description = body?.description != null ? String(body.description) : null;
    const time_limit_sec = body?.time_limit_sec != null ? Number(body.time_limit_sec) : null;
    const passing_score = body?.passing_score != null ? Number(body.passing_score) : 70;
    const week_id = body?.week_id ?? null; // optional, may be null

    if (!title) return NextResponse.json({ error: "title wajib" }, { status: 400 });

    const cookieStore = cookies();
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: {
        get(name) {
          return cookieStore.get(name)?.value;
        },
      },
    });
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error) return NextResponse.json({ error: error.message }, { status: 401 });
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
    if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // Jika week_id disediakan, verifikasi week exists dan dimiliki oleh dosen yang sedang login
    if (week_id) {
      const week = await prisma.week.findUnique({
        where: { id: week_id },
        include: { course: true },
      });

      if (!week) {
        return NextResponse.json({ error: "Week not found" }, { status: 404 });
      }

      // Jika user adalah dosen, pastikan week terkait dengan course yang dimiliki oleh dosen tersebut
      if (me.role === "DOSEN") {
        const dosenProfile = await prisma.dosen.findUnique({
          where: { user_id: user.id },
        });

        if (!dosenProfile) {
          return NextResponse.json({ error: "Dosen profile not found" }, { status: 403 });
        }

        if (week.course && week.course.dosen_id !== dosenProfile.id) {
          return NextResponse.json({ error: "You do not have permission to add quizzes to this week" }, { status: 403 });
        }
      }
    }

    // Generate id jika kosong
    if (!id) {
      const base = slugify(title) || "quiz";
      id = await ensureUniqueQuizId(base);
    }

    // Persiapkan data untuk quiz
    const data = {
      title,
      description,
      time_limit: time_limit_sec,
      passing_score,
    };

    // Tambahkan relasi week jika week_id disediakan
    // Questions creation is omitted for now (schema differs)

    const quiz = await prisma.quiz.upsert({
      where: { id },
      update: { ...data, created_at: undefined },
      create: { id, ...data },
      include: { questions: { include: { answers: true } } },
    });

    return NextResponse.json({ quiz }, { status: 201 });
  } catch (err) {
    console.error("POST /api/quizzes error:", err);
    return NextResponse.json({ error: err?.message || "Gagal membuat quiz" }, { status: 500 });
  }
}

