// src/app/api/quizAttempts/route.js
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";

function mapStatus(input) {
  const s = String(input || "").toLowerCase();
  if (s === "completed" || s === "submitted") return "SUBMITTED";
  if (s === "timeout" || s === "timeup") return "TIMEOUT";
  if (s === "canceled" || s === "cancelled") return "CANCELED";
  return "DRAFT";
}

export async function POST(req) {
  try {
    const body = await req.json();
    const quiz_id = String(body?.quiz_id || "");
    if (!quiz_id) return new Response(JSON.stringify({ error: "quiz_id wajib" }), { status: 400 });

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

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 401 });
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    const payload = {
      user_id: user.id,
      quiz_id,
      status: mapStatus(body?.status),
      score: Number.isFinite(body?.score) ? body.score : null,
      correct: Number.isFinite(body?.correct) ? body.correct : null,
      total: Number.isFinite(body?.total) ? body.total : null,
      started_at: body?.startedAt ? new Date(body.startedAt) : null,
      finished_at: new Date(),
    };

    await prisma.userQuizAttempt.create({ data: payload });
    return new Response(JSON.stringify({ ok: true }), { status: 201 });
  } catch (err) {
    console.error("POST /api/quizAttempts error:", err);
    return new Response(
      JSON.stringify({ error: err?.message || "Gagal menyimpan attempt" }),
      { status: 500 }
    );
  }
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const quiz_id = String(searchParams.get("quiz_id") || "");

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

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 401 });
    if (!user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });

    // If quiz_id provided: return attempt(s) for that quiz
    if (quiz_id) {
      const mode = searchParams.get("mode");
      if (mode === "all") {
        const allAttempts = await prisma.userQuizAttempt.findMany({
          where: { user_id: user.id, quiz_id },
          orderBy: { created_at: "desc" },
        });
        return new Response(JSON.stringify({ attempts: allAttempts }), { status: 200 });
      }

      let latest = await prisma.userQuizAttempt.findFirst({
        where: { user_id: user.id, quiz_id, status: "SUBMITTED" },
        orderBy: { created_at: "desc" },
      });
      if (!latest) {
        latest = await prisma.userQuizAttempt.findFirst({
          where: { user_id: user.id, quiz_id },
          orderBy: { created_at: "desc" },
        });
      }
      return new Response(JSON.stringify({ attempt: latest || null }), { status: 200 });
    }

    // Else: return latest submitted attempt per quiz (fallback to any latest)
    const attemptsAll = await prisma.userQuizAttempt.findMany({
      where: { user_id: user.id },
      orderBy: { created_at: "desc" },
    });

    const byQuiz = new Map();
    for (const a of attemptsAll) {
      const key = a.quiz_id;
      if (!key) continue;
      const existing = byQuiz.get(key);
      // Pick first encountered submitted; else keep first encountered
      if (!existing) {
        byQuiz.set(key, a);
      } else if (a.status === "SUBMITTED" && existing.status !== "SUBMITTED") {
        byQuiz.set(key, a);
      }
    }

    return new Response(
      JSON.stringify({ attempts: Array.from(byQuiz.values()) }),
      { status: 200 }
    );
  } catch (err) {
    console.error("GET /api/quizAttempts error:", err);
    return new Response(
      JSON.stringify({ error: err?.message || "Gagal mengambil attempt" }),
      { status: 500 }
    );
  }
}

