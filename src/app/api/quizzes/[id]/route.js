import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";

// GET /api/quizzes/[id] - Mendapatkan quiz berdasarkan ID
export async function GET(_req, { params }) {
  try {
    const resolvedParams = await params;
    const id = Array.isArray(resolvedParams?.id) ? resolvedParams.id[0] : resolvedParams?.id;
    if (!id) return NextResponse.json({ error: "quiz id wajib" }, { status: 400 });

    // Menggunakan Prisma client untuk mendapatkan quiz dengan relasi
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        weeks: true,
        questions: { include: { answers: true } },
      },
    });

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    const responseData = {
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      created_at: quiz.created_at,
      weeks: quiz.weeks,
      questions: quiz.questions || [],
      timeLimit: quiz.time_limit,
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Error fetching quiz:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}

// PATCH /api/quizzes/[id] - Memperbarui quiz berdasarkan ID
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { title, description, time_limit, questions } = body;

    // Authn + basic role check (DOSEN/ADMIN only)
    const cookieStore = await cookies();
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
    if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verifikasi quiz exists
    const existingQuiz = await prisma.quiz.findUnique({ where: { id } });

    if (!existingQuiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    // Persiapkan data update
    const updateData = {};

    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (time_limit !== undefined) updateData.time_limit = time_limit;

    // Update quiz
    const updatedQuiz = await prisma.quiz.update({
      where: { id },
      data: updateData,
      include: { questions: { include: { answers: true } } },
    });

    // Jika questions disediakan, update questions dan options
    if (questions && Array.isArray(questions)) {
      // Hapus questions dan options yang ada
      await prisma.quizAnswer.deleteMany({ where: { question: { quiz_id: id } } });
      await prisma.quizQuestion.deleteMany({ where: { quiz_id: id } });

      // Buat questions dan options baru
      for (const q of questions) {
        const question = await prisma.quizQuestion.create({
          data: {
            question_text: q.text,
            answer_type: q.type || "MULTIPLE_CHOICE",
            quiz: { connect: { id } },
            answers: {
              create: Array.isArray(q.options ?? q.answers)
                ? (q.options ?? q.answers).map((option) => ({
                    answer_text: option.text,
                    is_correct: Boolean(option.isCorrect),
                  }))
                : [],
            },
          },
        });
      }
    }

    // Ambil quiz yang sudah diupdate dengan questions dan options terbaru
    const finalQuiz = await prisma.quiz.findUnique({
      where: { id },
      include: { questions: { include: { answers: true } } },
    });

    return NextResponse.json(finalQuiz);
  } catch (error) {
    console.error("Error updating quiz:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/quizzes/[id] - Menghapus quiz berdasarkan ID
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // Authn + basic role check (DOSEN/ADMIN only)
    const cookieStore = await cookies();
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
    if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verifikasi quiz exists
    const existingQuiz = await prisma.quiz.findUnique({ where: { id } });

    if (!existingQuiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    // Jika user adalah dosen, pastikan quiz terkait dengan course yang dimiliki oleh dosen tersebut
    if (me.role === "DOSEN") {
      const dosenProfile = await prisma.dosen.findUnique({ where: { user_id: user.id } });
      if (!dosenProfile) {
        return NextResponse.json({ error: "Dosen profile not found" }, { status: 403 });
      }
      // TODO: tambahkan validasi kepemilikan course bila dibutuhkan
    }

    // Hapus quiz answers dan questions terlebih dahulu
    await prisma.quizAnswer.deleteMany({ where: { question: { quiz_id: id } } });
    await prisma.quizQuestion.deleteMany({ where: { quiz_id: id } });

    // Hapus quiz
    await prisma.quiz.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Quiz deleted successfully" });
  } catch (error) {
    console.error("Error deleting quiz:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
