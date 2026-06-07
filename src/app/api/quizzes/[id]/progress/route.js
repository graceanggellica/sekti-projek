// src/app/api/quizzes/[id]/progress/route.js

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
        get: (name) => cookieStore.get(name)?.value,
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Unauthorized");
  }

  const me = await prisma.users.findUnique({
    where: { id: user.id },
    select: { role: true },
  });

  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
    throw new Error("Forbidden");
  }

  return user;
}

const normalizeStatus = (attempt, passingScore) => {
  if (!attempt) return "NOT_STARTED";

  switch (attempt.status) {
    case "DRAFT":
      return "IN_PROGRESS";
    case "TIMEOUT":
      return "FAILED";
    case "CANCELED":
      return "NOT_STARTED";
    case "SUBMITTED": {
      if (typeof attempt.score === "number" && passingScore != null) {
        return attempt.score >= passingScore ? "PASSED" : "FAILED";
      }
      return "PASSED";
    }
    default:
      return "IN_PROGRESS";
  }
};

export async function GET(request, context) {
  try {
    await authorizeDosen();

    const params = await Promise.resolve(context.params);
    let incomingId = params?.id;

    if (!incomingId) {
      return NextResponse.json(
        { error: "Parameter ID kuis diperlukan" },
        { status: 400 }
      );
    }

    const quizSelect = {
      id: true,
      title: true,
      description: true,
      time_limit: true,
      className: true,
      schedules: {
        orderBy: { deadline: "asc" },
        take: 1,
        select: {
          start_time: true,
          deadline: true,
        },
      },
      _count: {
        select: { questions: true },
      },
    };

    let quiz = await prisma.quiz.findUnique({
      where: { id: incomingId },
      select: quizSelect,
    });

    if (!quiz) {
      const week = await prisma.week.findUnique({
        where: { slug: incomingId },
        select: { quiz_id: true },
      });

      if (!week?.quiz_id) {
        return NextResponse.json(
          { error: "Kuis tidak ditemukan" },
          { status: 404 }
        );
      }

      incomingId = week.quiz_id;
      quiz = await prisma.quiz.findUnique({
        where: { id: incomingId },
        select: quizSelect,
      });

      if (!quiz) {
        return NextResponse.json(
          { error: "Kuis tidak ditemukan" },
          { status: 404 }
        );
      }
    }

    const PASSING_SCORE_FALLBACK = 70;
    const passingScore = PASSING_SCORE_FALLBACK;

    const allStudents = await prisma.users.findMany({
      where: { role: "MAHASISWA" },
      include: { mahasiswa: true },
      orderBy: { mahasiswa: { nim: "asc" } },
    });

    const attempts = await prisma.userQuizAttempt.findMany({
      where: { quiz_id: incomingId },
      orderBy: { created_at: "desc" },
      select: {
        user_id: true,
        status: true,
        score: true,
        correct: true,
        total: true,
        finished_at: true,
        created_at: true,
      },
    });

    const latestAttemptsMap = new Map();
    const attemptCountMap = new Map();

    for (const attempt of attempts) {
      attemptCountMap.set(
        attempt.user_id,
        (attemptCountMap.get(attempt.user_id) ?? 0) + 1
      );
      if (!latestAttemptsMap.has(attempt.user_id)) {
        latestAttemptsMap.set(attempt.user_id, attempt);
      }
    }

    const studentProgress = allStudents.map((student) => {
      const latestAttempt = latestAttemptsMap.get(student.id);
      const status = normalizeStatus(latestAttempt, passingScore);

      return {
        studentId: student.id,
        name: student.name || "Unknown User",
        nim: student.mahasiswa?.nim || null,
        kelas: student.mahasiswa?.className || "N/A",
        status,
        score: latestAttempt?.score ?? null,
        attempts: attemptCountMap.get(student.id) ?? 0,
        lastAttemptAt: latestAttempt?.finished_at ?? null,
        correctCount: latestAttempt?.correct ?? null,
        totalQuestions:
          latestAttempt?.total ?? quiz._count.questions ?? null,
        timeSpentMinutes: null,
        passingScore,
      };
    });

    const statistics = (() => {
      if (studentProgress.length === 0) return null;

      const withScores = studentProgress.filter(
        (student) => typeof student.score === "number"
      );
      const averageScore = withScores.length
        ? Number(
            (
              withScores.reduce((acc, student) => acc + student.score, 0) /
              withScores.length
            ).toFixed(1)
          )
        : null;

      const counts = studentProgress.reduce(
        (acc, student) => {
          acc[student.status] = (acc[student.status] || 0) + 1;
          return acc;
        },
        {
          PASSED: 0,
          FAILED: 0,
          IN_PROGRESS: 0,
          NOT_STARTED: 0,
        }
      );

      const participants = studentProgress.length;
      const engaged = participants - counts.NOT_STARTED;
      const completionRate = participants
        ? Number(((engaged / participants) * 100).toFixed(1))
        : 0;

      return {
        averageScore,
        completionRate,
        passed: counts.PASSED,
        failed: counts.FAILED,
        inProgress: counts.IN_PROGRESS,
        notStarted: counts.NOT_STARTED,
      };
    })();

    const schedule = quiz.schedules[0] || null;

    return NextResponse.json({
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        dueAt: schedule?.deadline ?? null,
        availableAt: schedule?.start_time ?? null,
        timeLimitMinutes: quiz.time_limit,
        totalQuestions: quiz._count.questions ?? null,
        className: quiz.className,
        passingScore,
      },
      studentProgress,
      statistics,
    });
  } catch (err) {
    const message = err.message || "Gagal mengambil data progres kuis";
    const status =
      message === "Unauthorized"
        ? 401
        : message === "Forbidden"
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
