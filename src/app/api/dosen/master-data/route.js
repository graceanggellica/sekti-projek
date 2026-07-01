import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";

async function requireStaffUser() {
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

  const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
    throw Object.assign(new Error("Forbidden"), { status: 403 });
  }

  return user;
}

export async function GET() {
  try {
    await requireStaffUser();

    const [materials, videos, quizzes, weeks, feedbackForms] = await Promise.all([
      prisma.material.findMany({
        orderBy: { updated_at: "desc" },
        select: { slug: true, title: true, description: true, updated_at: true },
      }),
      prisma.video.findMany({
        orderBy: { updated_at: "desc" },
        select: { id: true, title: true, url: true, description: true, updated_at: true },
      }),
      prisma.quiz.findMany({
        orderBy: { created_at: "desc" },
        select: { id: true, title: true, time_limit: true, description: true },
      }),
      prisma.week.findMany({
        orderBy: [{ order: "asc" }, { id: "asc" }],
        select: { id: true, order: true, slug: true, title: true },
      }),
      prisma.weekFeedback.findMany({
        where: { note: "admin:form_link" },
        orderBy: { created_at: "desc" },
        select: { id: true, week_id: true, form_link: true, created_at: true },
      }),
    ]);

    return NextResponse.json({
      materials,
      videos,
      quizzes,
      weeks,
      feedbackForms,
    });
  } catch (error) {
    const status = error?.status || 500;
    if (status === 401 || status === 403) {
      return NextResponse.json({ error: error.message }, { status });
    }
    console.error("GET /api/dosen/master-data error:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}

