// File: app/api/codingTasks/progress/route.js

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Helper Autentikasi (bisa Anda pindahkan ke file terpusat nanti)
async function getAuthenticatedUser() {
  const cookieStore = cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      async get(name) {
        return cookieStore.get(name)?.value;
      },
    },
  });
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw Object.assign(new Error(error?.message || "Unauthorized"), { status: 401 });
  }
  return user;
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Ambil info kelas user
    const student = await prisma.mahasiswa.findUnique({
      where: { user_id: user.id },
      select: { className: true },
    });
    const userClassName = student?.className || null;
    let normalizedClass = null;
    if (userClassName) {
      const upper = userClassName.toUpperCase();
      if (upper.includes("IT")) normalizedClass = "IT";
      else if (upper.includes("DS")) normalizedClass = "DS";
    }

    // Ambil SEMUA definisi tugas dan soalnya
    const taskDefinitions = await prisma.codingTaskDefinition.findMany({
      include: {
        questions: {
          where: {
            OR: [{ className: normalizedClass }, { className: null }],
          },
          select: {
            id: true,
            // Sertakan submission HANYA dari user yang login
            submissions: {
              where: { user_id: user.id },
              select: { status: true },
            },
          },
        },
      },
    });

    // Kalkulasi progress untuk setiap minggu
    const progressMap = {};
    for (const taskDef of taskDefinitions) {
      const totalQuestions = taskDef.questions.length;
      if (totalQuestions === 0) {
        progressMap[taskDef.week_id] = 100; // Jika tidak ada soal, anggap 100%
        continue;
      }

      const submittedCount = taskDef.questions.filter((q) => q.submissions.length > 0 && ["SUBMITTED", "GRADED"].includes(q.submissions[0].status)).length;

      const percentage = Math.round((submittedCount / totalQuestions) * 100);
      progressMap[taskDef.week_id] = percentage;
    }

    return NextResponse.json({ progress: progressMap });
  } catch (error) {
    const status = error?.status || 500;
    if (status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status });
    }
    console.error("Error fetching coding task progress:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

