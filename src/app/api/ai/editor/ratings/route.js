import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import { createServerClient } from "@supabase/ssr";

// autentikasi mirip route lain (Next terbaru: cookies() async)
async function getAuthenticatedSession() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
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
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw Object.assign(new Error("Tidak Terautentikasi"), { status: 401 });
  return { user };
}

export async function POST(req) {
  try {
    const { user } = await getAuthenticatedSession();
    const { stars, comment, content, projectId, source } = await req.json();

    if (!content || typeof content !== "string") {
      return NextResponse.json({ error: "content wajib ada" }, { status: 400 });
    }
    if (!projectId) {
      return NextResponse.json({ error: "projectId wajib ada" }, { status: 400 });
    }

    const n = Number(stars);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      return NextResponse.json({ error: "stars harus integer 1..5" }, { status: 400 });
    }

    // pastikan project ada
    const project = await prisma.workspaceProject.findUnique({ where: { id: projectId } });
    if (!project) return NextResponse.json({ error: "Project tidak ditemukan" }, { status: 404 });

    // hash konten agar bisa "find-or-create" tanpa bergantung ke AiChat
    const src = source === "RUN_ERROR" || source === "MANUAL_PROMPT" ? source : "MANUAL_PROMPT";
    const contentHash = crypto.createHash("sha256").update(`${src}|${projectId}|${content}`).digest("hex");

    // find-or-create feedback entry
    let feedback = await prisma.editorAiFeedback.findUnique({ where: { content_hash: contentHash } });
    if (!feedback) {
      feedback = await prisma.editorAiFeedback.create({
        data: {
          user_id: user.id,
          project_id: projectId,
          content_md: content,
          content_hash: contentHash,
          source: src,
        },
      });
    }

    // upsert rating per (feedback_id, user_id)
    const rating = await prisma.editorAiFeedbackRating.upsert({
      where: {
        uniq_feedback_user: { feedback_id: feedback.id, user_id: user.id },
      },
      update: { stars: n, comment: comment ?? null },
      create: { feedback_id: feedback.id, user_id: user.id, stars: n, comment: comment ?? null },
    });

    return NextResponse.json({ ok: true, ratingId: rating.id }, { status: 200 });
  } catch (err) {
    const status = err?.status || 500;
    return NextResponse.json({ error: err.message || "Internal error" }, { status });
  }
}

