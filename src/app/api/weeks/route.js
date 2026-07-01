// src/app/api/weeks/route.js
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("course_id");

    let query = {
      include: {
        material: true,
        quiz: {
          include: {
            schedules: true, // <-- ADDED: Include quiz schedules
          },
        },
        video: true,
        feedbacks: true,
        feedbackLinks: true,
        codingTaskDefinition: true, // <-- ADDED: Include coding task definition (back relation)
      },
      orderBy: [{ order: "asc" }, { id: "asc" }],
    };

    // Note: Week model currently has no course_id; ignore filtering for now

    const weeks = await prisma.week.findMany(query);

    const data = (weeks || []).map((w) => ({
      id: w.id,
      order: w.order,
      slug: w.slug,
      title: w.title,
      description: w.description,
      created_at: w.created_at,
      updated_at: w.updated_at,
      // course fields removed (no relation in schema)
      material: w.material
        ? {
          slug: w.material.slug,
          title: w.material.title,
          description: w.material.description,
          deckFile: w.material.deckFile,
          pdfUrl: w.material.pdfUrl,
          totalSlides: w.material.totalSlides,
        }
        : null,
      quiz: w.quiz
        ? {
          id: w.quiz.id,
          title: w.quiz.title,
          description: w.quiz.description,
          schedules: w.quiz.schedules || [], // <-- ADDED: Include schedules
        }
        : null,
      video: w.video
        ? {
          id: w.video.id,
          title: w.video.title,
          description: w.video.description,
          url: w.video.url,
          durationSec: w.video.durationSec,
        }
        : null,
      feedbacks: Array.isArray(w.feedbacks) ? w.feedbacks.map((f) => ({ id: f.id, form_link: f.form_link })) : [],
      feedbackLinks: Array.isArray(w.feedbackLinks)
        ? w.feedbackLinks.map((link) => ({
          id: link.id,
          title: link.title,
          url: link.url,
          description: link.description,
          class_name: link.class_name,
          is_active: link.is_active,
        }))
        : [],
      // <-- ADDED: Coding Task Definition
      codingTask: w.codingTaskDefinition
        ? {
          id: w.codingTaskDefinition.id,
          title: w.codingTaskDefinition.title,
          description: w.codingTaskDefinition.description,
          deadline: w.codingTaskDefinition.deadline ?? null,
        }
        : null,
      // -- END ADDED FIELDS
    }));

    return Response.json({ weeks: data }, { status: 200 });
  } catch (err) {
    console.error("GET /api/weeks error:", err);
    return Response.json({ error: err?.message || "Gagal mengambil weeks" }, { status: 500 });
  }
}

// Create or update a Week (upsert)
export async function POST(req) {
  try {
    const body = await req.json();
    const order = body?.order != null ? Number(body.order) : null;
    const slug = (body?.slug || "").trim() || null;
    const title = (body?.title || "").trim();
    const description = body?.description != null ? String(body.description) : null;
    const material_slug = body?.material_slug != null ? String(body.material_slug) : null;
    const quiz_id = body?.quiz_id != null ? String(body.quiz_id) : null;
    const video_id = body?.video_id != null ? String(body.video_id) : null;
    const course_id = body?.course_id != null ? String(body.course_id) : null;

    if (!title) return Response.json({ error: "title wajib" }, { status: 400 });

    // Authn + basic role check (DOSEN/ADMIN only)
    const cookieStore = cookies();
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
    if (error) return Response.json({ error: error.message }, { status: 401 });
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
    if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // Jika course_id disediakan, verifikasi course exists dan dimiliki oleh dosen yang sedang login
    if (course_id) {
      const course = await prisma.course.findUnique({
        where: { id: course_id },
        include: { dosen: true },
      });

      if (!course) {
        return Response.json({ error: "Course not found" }, { status: 404 });
      }

      // Jika user adalah dosen, pastikan course dimiliki oleh dosen tersebut
      if (me.role === "DOSEN") {
        const dosenProfile = await prisma.dosen.findUnique({
          where: { user_id: user.id },
        });

        if (!dosenProfile || course.dosen_id !== dosenProfile.id) {
          return Response.json({ error: "You do not have permission to add weeks to this course" }, { status: 403 });
        }
      }
    }

    // If slug provided, upsert by slug; else create new week
    let week;
    if (slug) {
      week = await prisma.week.upsert({
        where: { slug },
        update: { order, title, description, material_slug, quiz_id, video_id },
        create: { order, slug, title, description, material_slug, quiz_id, video_id },
        include: { material: true, quiz: true, video: true },
      });
    } else {
      week = await prisma.week.create({
        data: { order, title, description, material_slug, quiz_id, video_id },
        include: { material: true, quiz: true, video: true },
      });
    }

    return Response.json({ week }, { status: 201 });
  } catch (err) {
    console.error("POST /api/weeks error:", err);
    return Response.json({ error: err?.message || "Gagal membuat/memperbarui week" }, { status: 500 });
  }
}

