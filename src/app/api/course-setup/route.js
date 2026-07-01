import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

const AUTHORIZED_ROLES = ["DOSEN", "ADMIN"];

const slugify = (input) =>
  String(input ?? "")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();

const sanitizeText = (value) => {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed.length ? trimmed : null;
};

async function ensureAuthorizedUser() {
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
    },
  );

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) throw Object.assign(new Error(error.message), { status: 401 });
  if (!user) throw Object.assign(new Error("Unauthorized"), { status: 401 });

  const profile = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  const role = String(profile?.role || "").toUpperCase();
  if (!AUTHORIZED_ROLES.includes(role)) throw Object.assign(new Error("Forbidden"), { status: 403 });

  return user;
}

// ---------------------- Unique Slug / ID functions ----------------------
async function ensureUniqueMaterialSlug(tx, desired) {
  let base = slugify(desired) || "material-" + Math.random().toString(36).slice(2, 8);
  let candidate = base, counter = 1;
  while (true) {
    const exists = await tx.material.findUnique({ where: { slug: candidate }, select: { slug: true } });
    if (!exists) return candidate;
    candidate = base + "-" + counter++;
  }
}

async function ensureUniqueQuizId(tx, desired) {
  let base = slugify(desired) || "quiz-" + Math.random().toString(36).slice(2, 8);
  let candidate = base, counter = 1;
  while (true) {
    const exists = await tx.quiz.findUnique({ where: { id: candidate }, select: { id: true } });
    if (!exists) return candidate;
    candidate = base + "-" + counter++;
  }
}

async function ensureUniqueVideoId(tx, desired) {
  let base = slugify(desired) || "vid-" + Math.random().toString(36).slice(2, 8);
  let candidate = base, counter = 1;
  while (true) {
    const exists = await tx.video.findUnique({ where: { id: candidate }, select: { id: true } });
    if (!exists) return candidate;
    candidate = base + "-" + counter++;
  }
}

async function ensureUniqueWeekSlug(tx, desired) {
  if (!desired) return null;
  let base = slugify(desired);
  if (!base) return null;
  let candidate = base, counter = 1;
  while (true) {
    const exists = await tx.week.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!exists) return candidate;
    candidate = base + "-" + counter++;
  }
}

async function alignSerialSequence(tx, tableName, columnName = "id") {
  try {
    const sequenceRows = await tx.$queryRawUnsafe(
      `SELECT pg_get_serial_sequence('${tableName}', '${columnName}') AS seqname`
    );
    const seqName = Array.isArray(sequenceRows) && sequenceRows.length ? sequenceRows[0]?.seqname : null;
    if (!seqName) return;
    const safeSeqName = String(seqName).replace(/'/g, "''");
    const safeTableName = String(tableName).replace(/"/g, '""');
    const safeColumn = String(columnName).replace(/"/g, '""');
    await tx.$executeRawUnsafe(
      `SELECT setval('${safeSeqName}', (SELECT COALESCE(MAX("${safeColumn}"), 0) FROM "${safeTableName}") + 1, false)`
    );
  } catch (error) {
    console.warn(`Failed to align sequence for ${tableName}.${columnName}`, error);
  }
}

async function alignWeekIdSequence(tx) {
  await alignSerialSequence(tx, "weeks");
}

// ---------------------- POST handler ----------------------
export async function POST(request) {
  try {
    await ensureAuthorizedUser();

    const body = await request.json();
    const {
      week: weekInput = {},
      material: materialInput = {},
      video: videoInput = {},
      quiz: quizInput = {},
      codingTask: codingTaskInput = {},
      feedbackLinks: feedbackInput = [],
      quizSchedule: quizScheduleInput = null,
    } = body || {};

    // ---------------------- Validasi ----------------------
    const weekTitle = sanitizeText(weekInput.title);
    if (!weekTitle) return NextResponse.json({ error: "Judul week wajib diisi" }, { status: 400 });
    const weekDescription = sanitizeText(weekInput.description);
    let requestedOrder = weekInput.order != null ? Number(weekInput.order) : null;
    if (requestedOrder != null && !Number.isFinite(requestedOrder))
      return NextResponse.json({ error: "Urutan week tidak valid" }, { status: 400 });

    const materialPdfUrl = sanitizeText(materialInput.pdfUrl);
    if (!materialPdfUrl) return NextResponse.json({ error: "URL PDF materi wajib diisi" }, { status: 400 });

    const videoUrl = sanitizeText(videoInput.url);
    if (!videoUrl) return NextResponse.json({ error: "URL video wajib diisi" }, { status: 400 });

    const quizQuestions = Array.isArray(quizInput.questions) ? quizInput.questions : [];
    if (!quizQuestions.length) return NextResponse.json({ error: "Quiz minimal memiliki satu pertanyaan" }, { status: 400 });

    const codingTasks = Array.isArray(codingTaskInput.tasks) ? codingTaskInput.tasks : [];
    if (!codingTasks.length) return NextResponse.json({ error: "Minimal terdapat satu coding task" }, { status: 400 });

    const schedulesInput = Array.isArray(body?.quizSchedules)
      ? body.quizSchedules
      : quizScheduleInput
        ? [quizScheduleInput]
        : [];
    if (!schedulesInput.length) return NextResponse.json({ error: "Jadwal quiz wajib diisi" }, { status: 400 });

    const requiredClasses = new Set(["IT", "DS"]);
    const quizSchedulePayload = [];
    for (const entry of schedulesInput) {
      const className = sanitizeText(entry?.className) || "";
      if (!className) return NextResponse.json({ error: "Nama kelas pada jadwal quiz wajib diisi" }, { status: 400 });

      const start = entry?.startTime ? new Date(entry.startTime) : null;
      const deadline = entry?.deadline ? new Date(entry.deadline) : null;
      if (!start || Number.isNaN(start.getTime()))
        return NextResponse.json({ error: `Waktu mulai tidak valid untuk kelas ${className}` }, { status: 400 });
      if (!deadline || Number.isNaN(deadline.getTime()))
        return NextResponse.json({ error: `Deadline tidak valid untuk kelas ${className}` }, { status: 400 });
      if (start >= deadline)
        return NextResponse.json({ error: `Waktu mulai harus sebelum deadline untuk kelas ${className}` }, { status: 400 });

      quizSchedulePayload.push({ className: className.toUpperCase(), start, deadline });
      requiredClasses.delete(className.toUpperCase());
    }
    if (requiredClasses.size > 0)
      return NextResponse.json({ error: `Jadwal untuk kelas ${Array.from(requiredClasses).join(" & ")} wajib diisi` }, { status: 400 });

    const feedbackLinks = (Array.isArray(feedbackInput) ? feedbackInput : []).filter(
      (item) => sanitizeText(item?.title) && sanitizeText(item?.url)
    );

    // ---------------------- Buat weekSlug di luar transaksi ----------------------
    const weekSlug = await ensureUniqueWeekSlug(prisma, weekInput.slug ?? weekTitle ?? materialInput.title ?? "week-" + randomUUID());
    await alignWeekIdSequence(prisma);

    // ---------------------- Transaction ----------------------
    const result = await prisma.$transaction(
      async (tx) => {
        // ---------------------- Order Week ----------------------
        let orderToUse = requestedOrder;
        if (orderToUse != null) {
          const conflict = await tx.week.findFirst({ where: { order: orderToUse }, select: { id: true } });
          if (conflict) {
            const aggregates = await tx.week.aggregate({ _max: { order: true } });
            const maxOrder = aggregates?._max?.order ?? orderToUse;
            orderToUse = Number.isFinite(maxOrder) ? maxOrder + 1 : orderToUse + 1;
          }
        }

        // ---------------------- Material ----------------------
        const materialTitle = sanitizeText(materialInput.title) ?? weekTitle;
        const materialDescription = sanitizeText(materialInput.description) ?? weekDescription;
        const materialSlug = await ensureUniqueMaterialSlug(tx, materialInput.slug ?? materialTitle ?? weekTitle);
        const materialRecord = await tx.material.upsert({
          where: { slug: materialSlug },
          update: {
            title: materialTitle,
            description: materialDescription,
            pdfUrl: materialPdfUrl,
            deckFile: sanitizeText(materialInput.deckFile),
            totalSlides: materialInput.totalSlides != null ? Number(materialInput.totalSlides) : null,
          },
          create: {
            slug: materialSlug,
            title: materialTitle,
            description: materialDescription,
            pdfUrl: materialPdfUrl,
            deckFile: sanitizeText(materialInput.deckFile),
            totalSlides: materialInput.totalSlides != null ? Number(materialInput.totalSlides) : null,
          },
        });

        // ---------------------- Video ----------------------
        const videoTitle = sanitizeText(videoInput.title) ?? weekTitle;
        const videoDescription = sanitizeText(videoInput.description);
        const videoId = await ensureUniqueVideoId(tx, videoInput.id ?? videoTitle ?? materialSlug ?? randomUUID());
        const videoRecord = await tx.video.upsert({
          where: { id: videoId },
          update: { title: videoTitle, description: videoDescription, url: videoUrl },
          create: { id: videoId, title: videoTitle, description: videoDescription, url: videoUrl },
        });

        // ---------------------- Quiz ----------------------
        const quizTitle = sanitizeText(quizInput.title) ?? "Quiz " + weekTitle;
        const quizDescription = sanitizeText(quizInput.description);
        const quizId = await ensureUniqueQuizId(tx, quizInput.id ?? quizTitle ?? randomUUID());
        const timeLimitSec = quizInput.timeLimitMinutes != null ? Number(quizInput.timeLimitMinutes) * 60 : null;

        const quizRecord = await tx.quiz.upsert({
          where: { id: quizId },
          update: { title: quizTitle, description: quizDescription, time_limit: timeLimitSec },
          create: { id: quizId, title: quizTitle, description: quizDescription, time_limit: timeLimitSec },
        });

        await tx.quizAnswer.deleteMany({ where: { question: { quiz_id: quizRecord.id } } });
        await tx.quizQuestion.deleteMany({ where: { quiz_id: quizRecord.id } });
        await alignSerialSequence(tx, "questions");
        await alignSerialSequence(tx, "answers");

        for (const question of quizQuestions) {
          await tx.quizQuestion.create({
            data: {
              quiz_id: quizRecord.id,
              question_text: sanitizeText(question.text),
              answer_type: String(question.type || "MULTIPLE_CHOICE").toUpperCase(),
              answers: { create: question.options.map((opt) => ({ answer_text: sanitizeText(opt.text), is_correct: Boolean(opt.isCorrect) })) },
            },
          });
        }

        // ---------------------- Quiz Schedule ----------------------
        const createdSchedules = [];
        for (const schedule of quizSchedulePayload) {
          const created = await tx.quizSchedule.create({
            data: {
              quizId: quizRecord.id,
              className: schedule.className,
              start_time: schedule.start,
              deadline: schedule.deadline,
            },
          });
          createdSchedules.push(created);
        }

        // ---------------------- Week ----------------------
        const weekRecord = await tx.week.create({
          data: {
            order: orderToUse,
            slug: weekSlug,
            title: weekTitle,
            description: weekDescription,
            material_slug: materialRecord.slug,
            quiz_id: quizRecord.id,
            video_id: videoRecord.id,
          },
          include: { material: true, quiz: true, video: true },
        });

        // ---------------------- Coding Task ----------------------
        const codingTaskTitle = sanitizeText(codingTaskInput.title) ?? "Coding Task " + weekTitle;
        const codingTaskDescription = sanitizeText(codingTaskInput.description);
        const codingTaskDefinition = await tx.codingTaskDefinition.create({
          data: {
            week_id: weekRecord.id,
            title: codingTaskTitle,
            description: codingTaskDescription,
            questions: {
              create: codingTasks.map((task, index) => ({
                title: sanitizeText(task.title),
                instructions: sanitizeText(task.instructions),
                question_order: index + 1,
              })),
            },
          },
          include: { questions: true },
        });

        // ---------------------- Feedback ----------------------
        const createdFeedbacks = [];
        for (const link of feedbackLinks) {
          const created = await tx.weekFeedbackLink.create({
            data: {
              week_id: weekRecord.id,
              title: sanitizeText(link.title),
              url: sanitizeText(link.url),
              description: sanitizeText(link.description),
              class_name: sanitizeText(link.className),
              is_active: link.isActive == null ? true : Boolean(link.isActive),
            },
          });
          createdFeedbacks.push(created);
        }

        const quizWithQuestions = await tx.quiz.findUnique({
          where: { id: quizRecord.id },
          include: { questions: { include: { answers: true } }, schedules: true },
        });

        return {
          week: weekRecord,
          material: materialRecord,
          video: videoRecord,
          quiz: quizWithQuestions,
          quizSchedules: createdSchedules,
          codingTask: codingTaskDefinition,
          feedbackLinks: createdFeedbacks,
        };
      },
      { timeout: 15000 } // 15 detik
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const status = error?.status && Number.isInteger(error.status) ? error.status : 500;
    const message =
      status === 401
        ? "Unauthorized"
        : status === 403
          ? "Forbidden"
          : error?.message || "Gagal menyimpan setup course";
    console.error("POST /api/course-setup error:", error);
    return NextResponse.json({ error: message }, { status });
  }
}

