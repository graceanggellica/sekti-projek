// src/app/api/quizzes/[id]/submit/route.js
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export async function POST(req, { params }) {
  try {
    const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
    if (!id) return Response.json({ error: "quiz id wajib" }, { status: 400 });

    const body = await req.json();
    const answers = Array.isArray(body?.answers) ? body.answers : [];
    // answers: [{ question_id: number, answer_id: number }]

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          async get(name) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return Response.json({ error: error.message }, { status: 401 });
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // Load correct answers for submitted question_ids
    const qids = answers.map((a) => Number(a.question_id)).filter((n) => Number.isFinite(n));
    if (qids.length === 0) return Response.json({ error: "jawaban kosong" }, { status: 400 });

    const correctRows = await prisma.$queryRaw`
      SELECT a.question_id, a.id AS answer_id
      FROM "answers" a
      JOIN "questions" q ON q.id = a.question_id
      WHERE q.quiz_id = ${id} AND a.is_correct = true AND a.question_id = ANY(${qids})
    `;

    const correctByQ = new Map();
    for (const r of correctRows) correctByQ.set(Number(r.question_id), Number(r.answer_id));

    let correct = 0;
    for (const a of answers) {
      const qid = Number(a.question_id);
      const ans = Number(a.answer_id);
      if (Number.isFinite(qid) && Number.isFinite(ans) && correctByQ.get(qid) === ans) correct += 1;
    }

    const total = qids.length;
    const score = total > 0 ? Math.round((correct / total) * 100) : 0;

    // Store attempt using raw SQL because Prisma Client generation might be locked by dev server
    try {
      await prisma.$executeRaw`
        INSERT INTO "user_quiz_attempts" (user_id, quiz_id, status, score, "correct", "total", user_answers, started_at, finished_at)
        VALUES (${user.id}, ${id}, 'SUBMITTED', ${score}, ${correct}, ${total}, ${JSON.stringify(answers)}::jsonb, ${body?.startedAt ? new Date(body.startedAt) : null}, NOW())
      `;
    } catch (dbErr) {
      console.error("Raw SQL Insert failed:", dbErr);
      // Fallback to normal create if raw fails (maybe column exists but raw SQL is wrong)
      await prisma.userQuizAttempt.create({
        data: {
          user_id: user.id,
          quiz_id: id,
          status: "SUBMITTED",
          score,
          correct,
          total,
          started_at: body?.startedAt ? new Date(body.startedAt) : null,
          finished_at: new Date(),
        },
      });
    }

    return Response.json({ ok: true, score, correct, total }, { status: 200 });
  } catch (err) {
    return Response.json({ error: err?.message || "Gagal submit kuis" }, { status: 500 });
  }
}

