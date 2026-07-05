// src/app/api/weeks/[id]/feedback/route.js

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

// (Your authorizeDosen function remains unchanged)
async function authorizeDosen() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: { get: (name) => cookieStore.get(name)?.value },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
    throw new Error("Forbidden");
  }
}

export async function GET(request, context) {
  try {
    await authorizeDosen();

    // --- FIX IS HERE ---
    // Resolve the params promise before accessing its properties.
    const params = await Promise.resolve(context.params);
    const { id } = params;
    // --- END OF FIX ---

    if (!id) {
      return NextResponse.json({ error: "Parameter ID materi diperlukan" }, { status: 400 });
    }

    // The rest of your logic is perfectly fine and does not need to change.
    let week = null;
    const n = Number(id);
    if (Number.isFinite(n)) {
      week = await prisma.week.findFirst({
        where: { OR: [{ order: n }, { id: n }] },
        select: { id: true, title: true, slug: true },
      });
    }
    if (!week && typeof id === "string") {
      week = await prisma.week.findUnique({
        where: { slug: id },
        select: { id: true, title: true, slug: true },
      });
    }

    if (!week) {
      return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });
    }

    // Fetching all students and mapping feedback remains the same.
    const allStudents = await prisma.users.findMany({
      where: { role: "MAHASISWA" },
      include: { mahasiswa: true },
      orderBy: { mahasiswa: { nim: "asc" } },
    });

    const feedbacks = await prisma.weekFeedback.findMany({
      where: { week_id: week.id },
      select: { id: true, user_id: true, note: true, screenshot_url: true, created_at: true },
      // screenshot_data_url dikecualikan — kolom base64 besar, sumber egress
    });

    const feedbackMap = new Map();
    feedbacks.forEach((fb) => feedbackMap.set(fb.user_id, fb));

    const normalizeScreenshot = (url, dataUrl) => {
      if (url) return url;
      if (!dataUrl) return null;
      const trimmed = String(dataUrl).trim();
      if (trimmed.length === 0) return null;
      return trimmed.startsWith("data:") ? trimmed : `data:image/png;base64,${trimmed}`;
    };

    const studentFeedbackData = allStudents.map((student) => {
      const feedback = feedbackMap.get(student.id);
      return {
        student: {
          id: student.id,
          name: student.name || "Unknown User",
          nim: student.mahasiswa?.nim || null,
          kelas: student.mahasiswa?.className || "N/A",
        },
        status: feedback ? "COMPLETED" : "NOT_STARTED",
        feedbackId: feedback?.id || null,
        note: feedback?.note || null,
        screenshotUrl: normalizeScreenshot(feedback?.screenshot_url, null),
        submittedAt: feedback?.created_at || null,
      };
    });

    const completedCount = feedbacks.length;
    const statistics = {
      totalSubmissions: completedCount,
      notStarted: allStudents.length - completedCount,
      totalStudents: allStudents.length,
      submissionsWithNotes: feedbacks.filter((fb) => fb.note && fb.note.trim() !== "").length,
      submissionsWithScreenshots: feedbacks.filter((fb) => fb.screenshot_url || fb.screenshot_data_url).length,
    };

    return NextResponse.json({
      week: { slug: week.slug, title: week.title },
      studentFeedbackData,
      statistics,
    });
  } catch (err) {
    const message = err.message || "Gagal mengambil data feedback";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
