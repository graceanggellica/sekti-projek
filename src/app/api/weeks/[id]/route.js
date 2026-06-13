// src/app/api/weeks/[id]/route.js

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";

// GET /api/weeks/[id] - Mendapatkan detail week
export async function GET(request, { params }) {
  try {
    const { id } = await params;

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
    } = await supabase.auth.getUser();

    let currentUser = null;
    if (user) {
      currentUser = await prisma.users.findUnique({
        where: { id: user.id },
        select: { kelas: true },
      });
    }

    let week = null;
    const n = Number(id);
    if (Number.isFinite(n)) {
      week = await prisma.week.findFirst({
        where: { OR: [{ order: n }, { id: n }] },
        include: { material: true, quiz: true, video: true },
        orderBy: [{ order: "asc" }, { id: "asc" }],
      });
    }
    if (!week && typeof id === "string") {
      week = await prisma.week.findUnique({
        where: { slug: id },
        include: { material: true, quiz: true, video: true },
      });
    }

    if (!week) {
      return NextResponse.json({ error: "Week not found" }, { status: 404 });
    }

    let quizSchedule = null;
    if (week.quiz) {
      let schedule = null;
      if (currentUser?.kelas) {
        schedule = await prisma.quizSchedule.findFirst({
          where: {
            quizId: week.quiz.id,
            className: currentUser.kelas,
          },
          select: {
            start_time: true,
            deadline: true,
          },
        });
      }
      // Fallback: ambil schedule tanpa filter kelas jika tidak ditemukan
      if (!schedule) {
        schedule = await prisma.quizSchedule.findFirst({
          where: { quizId: week.quiz.id },
          select: {
            start_time: true,
            deadline: true,
          },
        });
      }

      if (schedule) {
        quizSchedule = {
          startTime: schedule.start_time,
          deadline: schedule.deadline,
        };
      }
    }

    const responseData = {
      ...week,
      quizSchedule,
    };

    const aggregates = {
      materialProgress: null,
      videoProgress: null,
      quizAttempt: null,
      quizMeta: null,
      feedbacks: [],
      codingTask: null,
    };

    if (user?.id) {
      const userId = user.id;
      const className = currentUser?.kelas || null;

      if (week.material?.slug) {
        const materialRow = await prisma.userMaterialProgress.findUnique({
          where: { user_id_material_slug: { user_id: userId, material_slug: week.material.slug } },
          select: { last_slide: true, total_slides: true, updated_at: true, completed_at: true },
        });
        if (materialRow) {
          aggregates.materialProgress = {
            material_slug: week.material.slug,
            last_slide: Number.isFinite(materialRow.last_slide) ? materialRow.last_slide : 0,
            total_slides: Number.isFinite(materialRow.total_slides) ? materialRow.total_slides : 0,
            updated_at: materialRow.updated_at || null,
            completed: Boolean(materialRow.completed_at),
          };
        }
      }

      if (week.video?.id) {
        const videoRow = await prisma.userVideoProgress.findUnique({
          where: { user_id_video_id: { user_id: userId, video_id: week.video.id } },
          select: { completed_at: true, updated_at: true },
        });
        if (videoRow) {
          aggregates.videoProgress = {
            video_id: week.video.id,
            completed: Boolean(videoRow.completed_at),
            updated_at: videoRow.updated_at || null,
          };
        }
      }

      if (week.quiz?.id) {
        const attemptsAll = await prisma.userQuizAttempt.findMany({
          where: { user_id: userId, quiz_id: week.quiz.id },
          orderBy: { created_at: "desc" },
        });
        if (attemptsAll.length > 0) {
          const submitted = attemptsAll.find((a) => a.status === "SUBMITTED") || attemptsAll[0];
          aggregates.quizAttempt = {
            ...submitted,
            attemptCount: attemptsAll.length
          };
        }

        const quizMeta = await prisma.quiz.findUnique({
          where: { id: week.quiz.id },
          select: {
            id: true,
            time_limit: true,
            questions: { select: { id: true } },
          },
        });
        if (quizMeta) {
          aggregates.quizMeta = {
            id: quizMeta.id,
            timeLimit: quizMeta.time_limit,
            questionsCount: Array.isArray(quizMeta.questions) ? quizMeta.questions.length : 0,
          };
        }
      }

      const feedbackRows = await prisma.weekFeedback.findMany({
        where: { user_id: userId, week_id: week.id },
        orderBy: { created_at: "desc" },
        select: {
          id: true,
          week_id: true,
          created_at: true,
          form_link: true,
          screenshot_url: true,
        },
      });
      aggregates.feedbacks = feedbackRows.map((row) => ({
        id: row.id,
        week_id: row.week_id,
        week_key: String(row.week_id),
        created_at: row.created_at || null,
        form_link: row.form_link || null,
        screenshot_url: row.screenshot_url || null,
      }));

      const codingTaskDefinition = await prisma.codingTaskDefinition.findFirst({
        where: {
          week_id: week.id,
        },
        include: {
          questions: {
            where: {
              OR: [{ className }, { className: null }],
            },
            orderBy: { question_order: "asc" },
            include: {
              submissions: {
                where: { user_id: userId },
                take: 1,
              },
            },
          },
        },
      });

      let codingTaskSchedule = null;
      if (codingTaskDefinition && className) {
        codingTaskSchedule = await prisma.codingTaskSchedule.findFirst({
          where: {
            coding_task_definition_id: codingTaskDefinition.id,
            class_name: className,
          },
          select: {
            start_time: true,
            deadline: true,
          },
        });
      }

      if (codingTaskDefinition) {
        aggregates.codingTask = {
          title: codingTaskDefinition.title,
          deadline: codingTaskSchedule?.deadline ?? codingTaskDefinition.deadline ?? null,
          startTime: codingTaskSchedule?.start_time ?? null,
          questions: codingTaskDefinition.questions.map((q) => ({
            id: q.id,
            title: q.title,
            instructions: q.instructions,
            order: q.question_order,
            submission: q.submissions.length > 0 ? q.submissions[0] : null,
          })),
        };
      }
    }

    return NextResponse.json({ week: responseData, aggregates });
  } catch (error) {
    console.error("Error fetching week:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
// ... (Fungsi PATCH dan DELETE tidak perlu diubah)
export async function PATCH(request, { params }) {
  // ... kode Anda yang sudah ada
}

export async function DELETE(request, { params }) {
  try {
    const resolvedParams = await params;
    const rawParam = Array.isArray(resolvedParams?.id) ? resolvedParams.id[0] : resolvedParams?.id;
    if (!rawParam) {
      return NextResponse.json({ error: "Week identifier wajib" }, { status: 400 });
    }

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
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 401 });
    }

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profile = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
    const role = String(profile?.role || "").toUpperCase();
    if (!role || !["DOSEN", "ADMIN"].includes(role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const decoded = decodeURIComponent(rawParam);
    let week = null;
    const numericCandidate = Number(decoded);
    if (Number.isFinite(numericCandidate)) {
      week = await prisma.week.findFirst({
        where: { OR: [{ id: numericCandidate }, { order: numericCandidate }] },
        include: {
          material: { select: { slug: true } },
          video: { select: { id: true } },
          quiz: { select: { id: true } },
        },
      });
    }
    if (!week) {
      week = await prisma.week.findUnique({
        where: { slug: decoded },
        include: {
          material: { select: { slug: true } },
          video: { select: { id: true } },
          quiz: { select: { id: true } },
        },
      });
    }

    if (!week) {
      return NextResponse.json({ error: "Week tidak ditemukan" }, { status: 404 });
    }

    const materialSlug = week.material_slug || week.material?.slug || null;
    const videoId = week.video_id || week.video?.id || null;
    const quizId = week.quiz_id || week.quiz?.id || null;

    const result = await prisma.$transaction(async (tx) => {
      const materialUsage = materialSlug ? await tx.week.count({ where: { material_slug: materialSlug } }) : 0;
      const videoUsage = videoId ? await tx.week.count({ where: { video_id: videoId } }) : 0;
      const quizUsage = quizId ? await tx.week.count({ where: { quiz_id: quizId } }) : 0;

      await tx.week.delete({ where: { id: week.id } });

      const deleted = {
        weekId: week.id,
        materialDeleted: false,
        videoDeleted: false,
        quizDeleted: false,
      };

      if (materialSlug && materialUsage <= 1) {
        try {
          await tx.material.delete({ where: { slug: materialSlug } });
          deleted.materialDeleted = true;
        } catch (err) {
          console.warn("Gagal menghapus material", materialSlug, err);
        }
      }

      if (videoId && videoUsage <= 1) {
        try {
          await tx.video.delete({ where: { id: videoId } });
          deleted.videoDeleted = true;
        } catch (err) {
          console.warn("Gagal menghapus video", videoId, err);
        }
      }

      if (quizId && quizUsage <= 1) {
        try {
          await tx.quiz.delete({ where: { id: quizId } });
          deleted.quizDeleted = true;
        } catch (err) {
          console.warn("Gagal menghapus quiz", quizId, err);
        }
      }

      return deleted;
    });

    return NextResponse.json({ message: "Week berhasil dihapus", details: result }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/weeks/[id] error:", error);
    return NextResponse.json({ error: error?.message || "Gagal menghapus week" }, { status: 500 });
  }
}

