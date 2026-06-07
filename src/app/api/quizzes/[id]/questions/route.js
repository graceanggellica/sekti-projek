// src/app/api/quizzes/[id]/questions/route.js
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// Deterministic seeded RNG + shuffle so each user gets a stable but unique order.
function xfnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(arr, rand) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function GET(req, { params }) {
  try {
    const resolvedParams = await params;
    const id = Array.isArray(resolvedParams?.id) ? resolvedParams.id[0] : resolvedParams?.id;
    if (!id) return Response.json({ error: "quiz id wajib" }, { status: 400 });

    // Auth: use user id to seed order per user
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

    const { searchParams } = new URL(req.url);
    const doShuffle = String(searchParams.get("shuffle") || "true").toLowerCase() !== "false"; // default true

    // Read questions and answers without exposing correctness
    const qrows = await prisma.$queryRaw`
      SELECT q.id AS question_id,
             q.question_text,
             COALESCE(q.answer_type, 'multiple_choice') AS answer_type
      FROM "questions" q
      WHERE q.quiz_id = ${id}
      ORDER BY q.id ASC
    `;

    if (!Array.isArray(qrows) || qrows.length === 0)
      return Response.json({ quizId: id, questions: [] }, { status: 200 });

    const ids = qrows.map((r) => r.question_id);
    const arows = await prisma.$queryRaw`
      SELECT a.id AS answer_id,
             a.question_id,
             a.answer_text
      FROM "answers" a
      WHERE a.question_id = ANY(${ids})
      ORDER BY a.id ASC
    `;

    const answersByQ = new Map();
    for (const a of arows) {
      const list = answersByQ.get(a.question_id) || [];
      list.push({ id: a.answer_id, text: a.answer_text });
      answersByQ.set(a.question_id, list);
    }

    let questions = qrows.map((r) => ({
      id: r.question_id,
      type: r.answer_type,
      text: r.question_text,
      answers: answersByQ.get(r.question_id) || [],
    }));

    if (doShuffle) {
      const seed = xfnv1a(`${user.id}|${id}`);
      const rand = mulberry32(seed);
      questions = seededShuffle(questions, rand).map((q) => ({
        ...q,
        answers: seededShuffle(q.answers, rand),
      }));
    }

    return Response.json({ quizId: id, questions }, { status: 200 });
  } catch (err) {
    return Response.json({ error: err?.message || "Gagal mengambil pertanyaan" }, { status: 500 });
  }
}
