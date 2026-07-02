import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createRouteClient } from "@/lib/supabaseRouteClient";
import { gradeSubmission } from "@/lib/grading/scoring-engine";

async function getAuthenticatedUser() {
  const supabase = await createRouteClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw Object.assign(new Error(error?.message || "Unauthorized"), { status: 401 });
  }
  return user;
}

// Fungsi GET Anda (tidak berubah)
export async function GET(request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const weekKey = searchParams.get("week");

    if (!weekKey) {
      return NextResponse.json({ error: "Week key is required" }, { status: 400 });
    }

    const weekNumber = parseInt(weekKey, 10);

    const student = await prisma.mahasiswa.findUnique({
      where: { user_id: user.id },
    });
    const userClassName = student?.className || null;
    let normalizedClass = null;
    if (userClassName) {
      const upper = userClassName.toUpperCase();
      if (upper.includes("IT")) normalizedClass = "IT";
      else if (upper.includes("DS")) normalizedClass = "DS";
    }

    const taskDefinition = await prisma.codingTaskDefinition.findFirst({
      where: {
        week: {
          OR: [{ slug: weekKey }, Number.isNaN(weekNumber) ? {} : { id: weekNumber }, Number.isNaN(weekNumber) ? {} : { order: weekNumber }],
        },
      },
      include: {
        questions: {
          where: {
            OR: [{ className: normalizedClass }, { className: null }],
          },
          orderBy: {
            question_order: "asc",
          },
          include: {
            submissions: {
              where: {
                user_id: user.id,
              },
            },
          },
        },
      },
    });

    if (!taskDefinition) {
      return NextResponse.json({ error: `Coding task definition for week '${weekKey}' not found.` }, { status: 404 });
    }

    const dbUser = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
    const isLecturer = dbUser?.role === "DOSEN" || dbUser?.role === "ADMIN";

    const responseData = {
      id: taskDefinition.id,
      title: taskDefinition.title,
      description: taskDefinition.description,
      questions: taskDefinition.questions.map((q) => ({
        id: q.id,
        title: q.title,
        instructions: q.instructions,
        order: q.question_order,
        className: q.className,
        // Sertakan kunci jawaban hanya untuk dosen
        ...(isLecturer && {
          test_cases: q.test_cases,
          reference_code: q.reference_code,
          expected_output: q.expected_output,
        }),
        submission: q.submissions.length > 0 ? {
          ...q.submissions[0],
          // Jika data lama (attempts masih 0) tapi sudah disubmit, anggap 1
          attempts: q.submissions[0].attempts === 0 && q.submissions[0].submitted_at ? 1 : q.submissions[0].attempts,
          score_correctness: q.submissions[0].score_correctness,
          score_logic: q.submissions[0].score_logic,
          score_structure: q.submissions[0].score_structure,
        } : null,
      })),
    };

    return NextResponse.json(responseData, { status: 200 });
  } catch (error) {
    const status = error?.status || 500;
    if (status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status });
    }
    console.error("Error fetching coding task:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// ## BARU: Tambahkan fungsi POST di bawah fungsi GET ##
export async function POST(request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { question_id, project_id, action } = body;

    if (!question_id || !project_id) {
      return NextResponse.json({ error: "question_id and project_id are required" }, { status: 400 });
    }

    // Pastikan project milik user
    const project = await prisma.workspaceProject.findUnique({
      where: { id: project_id },
      select: { owner_id: true },
    });

    if (!project || project.owner_id !== user.id) {
      return NextResponse.json({ error: "Project not found or you are not the owner" }, { status: 403 });
    }

    // Cek status submission yang sudah ada
    const existing = await prisma.codingTaskSubmission.findUnique({
      where: {
        user_id_question_id: {
          user_id: user.id,
          question_id: question_id,
        },
      },
    });

    // Fitur Finalisasi
    if (action === "finalize") {
      if (!existing) {
        return NextResponse.json({ error: "Belum ada jawaban untuk dikumpulkan secara final." }, { status: 400 });
      }
      const finalized = await prisma.codingTaskSubmission.update({
        where: { id: existing.id },
        data: { 
          is_final: true,
          // Jika ini data lama yang attempts-nya masih 0, set jadi 1 saat finalisasi
          attempts: existing.attempts === 0 ? 1 : existing.attempts
        },
      });
      return NextResponse.json({ submission: finalized }, { status: 200 });
    }

    // Cek batas percobaan jika ini adalah pengiriman ulang
    if (existing) {
      if (existing.attempts >= 3) {
        return NextResponse.json({ error: "Batas maksimal percobaan (3x) telah tercapai untuk soal ini." }, { status: 400 });
      }
    }

    // Gunakan "upsert": update jika sudah ada, create jika belum ada
    const submission = await prisma.codingTaskSubmission.upsert({
      where: {
        user_id_question_id: {
          user_id: user.id,
          question_id: question_id,
        },
      },
      update: {
        project_id: project_id,
        status: "SUBMITTED",
        submitted_at: new Date(),
        // Jika data lama attempts-nya 0, maka 0 + 1 = 1 (tidak loncat ke 2 agar user tidak bingung)
        attempts: existing ? existing.attempts + 1 : 1, 
      },
      create: {
        user_id: user.id,
        question_id: question_id,
        project_id: project_id,
        status: "SUBMITTED",
        submitted_at: new Date(),
        attempts: 1, // Percobaan pertama
      },
    });

    // 🔥 Trigger automatic scoring
    console.log(`Triggering auto-grading for submission: ${submission.id}`);
    const gradedSubmission = await gradeSubmission(submission.id).catch(err => {
      console.error("Auto-grading failed:", err);
      return submission; // Tetap kembalikan submission awal jika grading gagal
    });

    return NextResponse.json({ submission: gradedSubmission }, { status: 200 });
  } catch (error) {
    console.error("Error submitting coding task:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

