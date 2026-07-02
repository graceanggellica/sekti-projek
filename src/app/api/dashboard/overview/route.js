import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";

async function getAuthenticatedContext() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name) {
          return cookieStore.get(name)?.value;
        },
        set(name, value, options) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name, options) {
          cookieStore.set({ name, value: "", ...options });
        },
      },
    }
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw Object.assign(new Error(error?.message || "Unauthorized"), { status: 401 });
  }

  let mahasiswa = null;
  try {
    mahasiswa = await prisma.mahasiswa.findUnique({
      where: { user_id: user.id },
      select: { className: true, nim: true },
    });
  } catch (dbErr) {
    console.warn("Database connection issue during student lookup:", dbErr.message);
  }

  let normalizedClass = null;
  if (mahasiswa?.className) {
    const upper = mahasiswa.className.toUpperCase();
    if (upper.includes("IT")) normalizedClass = "IT";
    else if (upper.includes("DS")) normalizedClass = "DS";
  }

  return {
    userId: user.id,
    className: normalizedClass,
  };
}

function serializeWeeks(rows) {
  return (rows || []).map((w) => ({
    id: w.id,
    order: w.order,
    slug: w.slug,
    title: w.title,
    description: w.description,
    created_at: w.created_at,
    updated_at: w.updated_at,
    material: w.material
      ? {
        slug: w.material.slug,
        title: w.material.title,
        description: w.material.description,
        deckFile: w.material.deckFile,
        pdfUrl: w.material.pdfUrl,
        totalSlides: w.material.totalSlides,
        coverImage: w.material.slides?.[0]?.assetUrl || null,
      }
      : null,
    quiz: w.quiz
      ? {
        id: w.quiz.id,
        title: w.quiz.title,
        description: w.quiz.description,
        schedules: Array.isArray(w.quiz.schedules) ? w.quiz.schedules.map(s => ({
          id: s.id,
          className: s.className,
          start_time: s.start_time,
          deadline: s.deadline
        })) : [],
      }
      : null,
    coding_task: w.codingTaskDefinition
      ? {
        id: w.codingTaskDefinition.id,
        title: w.codingTaskDefinition.title,
        description: w.codingTaskDefinition.description,
      }
      : null,
    video: w.video
      ? {
        id: w.video.id,
        title: w.video.title,
        description: w.video.description,
        url: w.video.url,
        durationSec: w.video.durationSec,
      }
      : null,
    feedbacks: Array.isArray(w.form_feedbacks)
      ? w.form_feedbacks.map((f) => ({ id: f.id, form_link: f.form_link }))
      : [],
  }));
}

function serializeMaterialProgress(rows) {
  return (rows || []).map((row) => ({
    material_slug: row.material_slug,
    last_slide: Number.isFinite(row.last_slide) ? row.last_slide : 0,
    total_slides: Number.isFinite(row.total_slides) ? row.total_slides : 0,
    updated_at: row.updated_at || null,
    completed: Boolean(row.completed_at),
  }));
}

function serializeVideoProgress(rows) {
  return (rows || []).map((row) => ({
    video_id: row.video_id,
    completed: Boolean(row.completed_at),
    updated_at: row.updated_at || null,
  }));
}

function serializeQuizAttempts(rows) {
  if (!Array.isArray(rows)) return [];
  const byQuiz = new Map();
  for (const attempt of rows) {
    const key = attempt.quiz_id;
    if (!key) continue;
    const existing = byQuiz.get(key);
    if (!existing) {
      byQuiz.set(key, attempt);
      continue;
    }
    if (attempt.status === "SUBMITTED" && existing.status !== "SUBMITTED") {
      byQuiz.set(key, attempt);
    }
  }
  return Array.from(byQuiz.values());
}

function serializeFeedbacks(rows) {
  return (rows || [])
    .filter((row) => row && row.week_id != null)
    .map((row) => ({
      id: row.id,
      week_id: row.week_id,
      week_key: String(row.week_id),
      created_at: row.created_at || null,
      form_link: row.form_link || null,
      screenshot_url: row.screenshot_url || null,
    }));
}

async function computeCodingTaskProgress(userId, className) {
  const taskDefinitions = await prisma.codingTaskDefinition.findMany({
    include: {
      questions: {
        where: {
          OR: [{ className }, { className: null }],
        },
        orderBy: { question_order: "asc" },
        select: {
          id: true,
          submissions: {
            where: { user_id: userId },
            select: { status: true },
          },
        },
      },
    },
  });

  const progressMap = {};
  for (const def of taskDefinitions) {
    const weekId = def.week_id;
    if (!weekId) continue;
    const total = def.questions.length;
    if (total === 0) {
      progressMap[weekId] = 100;
      continue;
    }
    const submitted = def.questions.filter(
      (q) => q.submissions.length > 0 && ["SUBMITTED", "GRADED"].includes(q.submissions[0].status)
    ).length;
    progressMap[weekId] = Math.round((submitted / total) * 100);
  }
  return progressMap;
}

export async function GET() {
  try {
    const { userId, className } = await getAuthenticatedContext();

    const [weeksRaw, materialRows, videoRows, quizRows, feedbackRows, codingProgressMap] = await Promise.all([
      prisma.week.findMany({
        include: {
          material: {
            include: {
              slides: {
                orderBy: { page_index: "asc" },
                take: 1,
              },
            },
          },
          quiz: {
            include: {
              schedules: true,
            },
          },
          video: true,
          form_feedbacks: true,
          codingTaskDefinition: true,
        },
        orderBy: [{ order: "asc" }, { id: "asc" }],
      }).then(w => {
        console.log(`[API Overview] Found ${w.length} weeks in DB`);
        return w;
      }),
      prisma.userMaterialProgress.findMany({
        where: { user_id: userId },
        select: {
          material_slug: true,
          last_slide: true,
          total_slides: true,
          updated_at: true,
          completed_at: true,
        },
      }),
      prisma.userVideoProgress.findMany({
        where: { user_id: userId },
        select: {
          video_id: true,
          completed_at: true,
          updated_at: true,
        },
      }),
      prisma.userQuizAttempt.findMany({
        where: { user_id: userId },
        orderBy: { created_at: "desc" },
      }),
      prisma.weekFeedback.findMany({
        where: { user_id: userId },
        orderBy: { created_at: "desc" },
        select: {
          id: true,
          week_id: true,
          created_at: true,
          form_link: true,
          screenshot_url: true,
        },
      }),
      computeCodingTaskProgress(userId, className),
    ]);

    return NextResponse.json({
      weeks: { weeks: serializeWeeks(weeksRaw) },
      progress: { progress: serializeMaterialProgress(materialRows), progresses: serializeMaterialProgress(materialRows) },
      videoProgress: { progresses: serializeVideoProgress(videoRows) },
      quizAttempts: { attempts: serializeQuizAttempts(quizRows) },
      feedbacks: { feedbacks: serializeFeedbacks(feedbackRows) },
      codingTasks: { progress: codingProgressMap },
    });
  } catch (error) {
    const status = error?.status || 500;
    if (status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status });
    }
    console.error("GET /api/dashboard/overview error:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}


