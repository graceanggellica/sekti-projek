// src/app/api/weeks/[id]/coding-task/progress/route.js

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Salin fungsi otorisasi dari API sebelumnya
async function authorizeDosen() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      get: (name) => cookieStore.get(name)?.value,
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
    throw new Error("Forbidden");
  }
}

export async function GET(request, context) {
  try {
    await authorizeDosen();
    const params = await Promise.resolve(context.params);
    const { id } = params;

    if (!id) {
      return NextResponse.json({ error: "Parameter ID materi diperlukan" }, { status: 400 });
    }

    // 1. Temukan CodingTaskDefinition yang terhubung ke Week
    let weekId = null;
    const n = Number(id);
    if (Number.isFinite(n)) {
      const weekByOrderOrId = await prisma.week.findFirst({
        where: { OR: [{ order: n }, { id: n }] },
        select: { id: true },
      });
      if (weekByOrderOrId) weekId = weekByOrderOrId.id;
    }
    if (!weekId && typeof id === "string") {
      const weekBySlug = await prisma.week.findUnique({
        where: { slug: id },
        select: { id: true },
      });
      if (weekBySlug) weekId = weekBySlug.id;
    }

    if (!weekId) {
      return NextResponse.json({ error: "Materi (week) tidak ditemukan" }, { status: 404 });
    }

    const taskDefinition = await prisma.codingTaskDefinition.findUnique({
      where: { week_id: weekId },
      include: {
        questions: {
          orderBy: { question_order: "asc" },
        },
      },
    });

    if (!taskDefinition) {
      return NextResponse.json({ error: "Tugas koding untuk minggu ini tidak ditemukan" }, { status: 404 });
    }

    // 2. Ambil semua mahasiswa dan semua submission untuk soal-soal ini
    const [allStudents, allSubmissions] = await Promise.all([
      prisma.users.findMany({
        where: { role: "MAHASISWA" },
        include: { mahasiswa: true },
        orderBy: { mahasiswa: { nim: "asc" } },
      }),
      prisma.codingTaskSubmission.findMany({
        where: {
          question_id: {
            in: taskDefinition.questions.map((q) => q.id),
          },
        },
      }),
    ]);

    // 3. Olah data untuk respons
    const submissionsMap = new Map();
    allSubmissions.forEach((sub) => {
      if (!submissionsMap.has(sub.user_id)) {
        submissionsMap.set(sub.user_id, new Map());
      }
      submissionsMap.get(sub.user_id).set(sub.question_id, sub);
    });

    const totalQuestions = taskDefinition.questions.length;

    const studentProgress = allStudents.map((student) => {
      const studentSubmissions = submissionsMap.get(student.id) || new Map();
      let completedCount = 0;

      const submissionsDetails = taskDefinition.questions.map((q) => {
        const submission = studentSubmissions.get(q.id);
        if (submission && (submission.status === "SUBMITTED" || submission.status === "GRADED")) {
          completedCount++;
        }
        return {
          questionId: q.id,
          status: submission?.status || "NOT_SUBMITTED",
          grade: submission?.grade || null,
          submittedAt: submission?.submitted_at || null,
        };
      });

      const completionPercentage = totalQuestions > 0 ? Math.round((completedCount / totalQuestions) * 100) : 0;
      let overallStatus = "NOT_STARTED";
      if (completedCount === totalQuestions) {
        overallStatus = "COMPLETED";
      } else if (completedCount > 0) {
        overallStatus = "IN_PROGRESS";
      }

      return {
        student: {
          id: student.id,
          name: student.name,
          nim: student.mahasiswa?.nim,
          kelas: student.mahasiswa?.className,
        },
        overallStatus,
        completionPercentage,
        totalSubmissions: completedCount,
        submissions: submissionsDetails,
      };
    });

    // 4. Hitung statistik
    const statsCounter = studentProgress.reduce(
      (acc, sp) => {
        acc[sp.overallStatus] = (acc[sp.overallStatus] || 0) + 1;
        acc.totalCompletion += sp.completionPercentage;
        return acc;
      },
      { COMPLETED: 0, IN_PROGRESS: 0, NOT_STARTED: 0, totalCompletion: 0 }
    );

    const statistics = {
      averageCompletion: allStudents.length > 0 ? Number((statsCounter.totalCompletion / allStudents.length).toFixed(1)) : 0,
      completed: statsCounter.COMPLETED,
      inProgress: statsCounter.IN_PROGRESS,
      notStarted: statsCounter.NOT_STARTED,
      totalStudents: allStudents.length,
    };

    return NextResponse.json({
      taskDefinition: {
        id: taskDefinition.id,
        title: taskDefinition.title,
        description: taskDefinition.description,
        questions: taskDefinition.questions.map((q) => ({
          id: q.id,
          title: q.title,
          order: q.question_order,
          className: q.className,
        })),
      },
      studentProgress,
      statistics,
    });
  } catch (err) {
    const message = err.message || "Gagal mengambil data progres coding task";
    const status = err.message === "Unauthorized" ? 401 : err.message === "Forbidden" ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
