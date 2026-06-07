import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

async function authorizeDosenOrAdmin() {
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
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) throw new Error("Forbidden");

  return user;
}

export async function GET(request, context) {
  try {
    await authorizeDosenOrAdmin();

    const params = await Promise.resolve(context.params);
    const { id, studentId } = params;

    if (!id) return NextResponse.json({ error: "Parameter week id/slug diperlukan" }, { status: 400 });
    if (!studentId) return NextResponse.json({ error: "Parameter studentId diperlukan" }, { status: 400 });

    let weekId = null;
    let weekSlug = null;
    const numeric = Number(id);
    if (Number.isFinite(numeric)) {
      const byNumber = await prisma.week.findFirst({
        where: { OR: [{ order: numeric }, { id: numeric }] },
        select: { id: true, title: true, slug: true },
      });
      if (byNumber) {
        weekId = byNumber.id;
        weekSlug = byNumber.slug;
      }
    }
    if (!weekId && typeof id === "string") {
      const bySlug = await prisma.week.findUnique({ where: { slug: id }, select: { id: true, title: true, slug: true } });
      if (bySlug) {
        weekId = bySlug.id;
        weekSlug = bySlug.slug;
      }
    }

    if (!weekId) return NextResponse.json({ error: "Week tidak ditemukan" }, { status: 404 });

    const taskDefinition = await prisma.codingTaskDefinition.findUnique({
      where: { week_id: weekId },
      include: {
        questions: {
          orderBy: { question_order: "asc" },
          select: { id: true, title: true, question_order: true, className: true },
        },
      },
    });

    if (!taskDefinition) return NextResponse.json({ error: "Tugas koding tidak ditemukan" }, { status: 404 });

    const student = await prisma.users.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        name: true,
        email: true,
        mahasiswa: {
          select: {
            nim: true,
            className: true,
          },
        },
      },
    });

    if (!student) return NextResponse.json({ error: "Mahasiswa tidak ditemukan" }, { status: 404 });

    const submissions = await prisma.codingTaskSubmission.findMany({
      where: {
        user_id: studentId,
        question_id: { in: taskDefinition.questions.map((q) => q.id) },
      },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            updated_at: true,
            visibility: true,
            workspaces: {
              orderBy: { updated_at: "desc" },
              select: {
                id: true,
                title: true,
                code_content: true,
                updated_at: true,
              },
            },
          },
        },
      },
    });

    const submissionMap = new Map();
    submissions.forEach((sub) => submissionMap.set(sub.question_id, sub));

    const detailedSubmissions = taskDefinition.questions.map((question) => {
      const submission = submissionMap.get(question.id);
      return {
        question: {
          id: question.id,
          title: question.title,
          order: question.question_order,
          className: question.className,
        },
        status: submission?.status || "NOT_SUBMITTED",
        grade: submission?.grade || null,
        feedback: submission?.feedback || null,
        submittedAt: submission?.submitted_at || null,
        project: submission?.project
          ? {
              id: submission.project.id,
              title: submission.project.title,
              updatedAt: submission.project.updated_at,
              visibility: submission.project.visibility,
              workspaces: submission.project.workspaces.map((ws) => ({
                id: ws.id,
                title: ws.title,
                codeContent: ws.code_content,
                updatedAt: ws.updated_at,
              })),
            }
          : null,
      };
    });

    const stats = detailedSubmissions.reduce(
      (acc, sub) => {
        acc.total += 1;
        if (sub.status === "COMPLETED") acc.completed += 1;
        else if (sub.status === "IN_PROGRESS" || sub.status === "SUBMITTED") acc.inProgress += 1;
        else acc.notStarted += 1;
        return acc;
      },
      { total: 0, completed: 0, inProgress: 0, notStarted: 0 }
    );

    return NextResponse.json({
      week: {
        id: weekId,
        slug: weekSlug || id,
        title: taskDefinition.title,
      },
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        nim: student.mahasiswa?.nim || null,
        className: student.mahasiswa?.className || null,
      },
      submissions: detailedSubmissions,
      statistics: stats,
    });
  } catch (err) {
    const status = err.message === "Unauthorized" ? 401 : err.message === "Forbidden" ? 403 : 500;
    return NextResponse.json({ error: err?.message || "Gagal mengambil detail submission" }, { status });
  }
}
