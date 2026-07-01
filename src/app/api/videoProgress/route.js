// src/app/api/videoProgress/route.js
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const videoParam = searchParams.get("video_id");
    const video_id = typeof videoParam === "string" && videoParam.trim() ? videoParam : null;

    const cookieStore = await cookies();
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: {
        async get(name) {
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

    if (!video_id) {
      let rows = [];
      try {
        rows = await prisma.userVideoProgress.findMany({
          where: { user_id: user.id },
          select: { video_id: true, completed_at: true, updated_at: true },
        });
      } catch {
        try {
          rows = await prisma.$queryRaw`
            SELECT video_id, completed_at, updated_at
            FROM "user_video_progress"
            WHERE user_id = ${user.id}
          `;
        } catch {
          rows = [];
        }
      }

      const payload = Array.isArray(rows)
        ? rows.map((row) => ({
            video_id: row.video_id,
            completed: Boolean(row.completed_at),
            updated_at: row.updated_at || null,
          }))
        : [];

      return Response.json({ progresses: payload, progress: null }, { status: 200 });
    }

    // Prefer Prisma model; fallback to raw in case client isn't regenerated
    let completed = false;
    let updated_at = null;
    try {
      const row = await prisma.userVideoProgress.findUnique({
        where: { user_id_video_id: { user_id: user.id, video_id } },
        select: { completed_at: true, updated_at: true },
      });
      if (row) {
        completed = Boolean(row.completed_at);
        updated_at = row.updated_at;
      }
    } catch {
      const rs = await prisma.$queryRaw`
        SELECT completed_at, updated_at
        FROM "user_video_progress"
        WHERE user_id = ${user.id} AND video_id = ${video_id}
        LIMIT 1
      `;
      if (Array.isArray(rs) && rs[0]) {
        completed = rs[0].completed_at != null;
        updated_at = rs[0].updated_at || null;
      }
    }

    return Response.json({ progress: { completed, updated_at } }, { status: 200 });
  } catch (err) {
    return Response.json({ error: err?.message || "Gagal mengambil progress video" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const video_id = String(body?.video_id || "");
    const action = String(body?.action || "").toLowerCase();
    if (!video_id) return Response.json({ error: "video_id wajib" }, { status: 400 });

    const cookieStore = await cookies();
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: {
        async get(name) {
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

    if (action === "complete") {
      // Idempotent upsert
      try {
        await prisma.userVideoProgress.upsert({
          where: { user_id_video_id: { user_id: user.id, video_id } },
          create: { user_id: user.id, video_id, completed_at: new Date() },
          update: { completed_at: new Date() },
        });
      } catch {
        await prisma.$executeRaw`
          INSERT INTO "user_video_progress" (user_id, video_id, completed_at)
          VALUES (${user.id}, ${video_id}, NOW())
          ON CONFLICT (user_id, video_id) DO UPDATE SET completed_at = EXCLUDED.completed_at
        `;
      }
      return Response.json({ ok: true, completed: true }, { status: 200 });
    }

    return Response.json({ error: "action tidak dikenal" }, { status: 400 });
  } catch (err) {
    return Response.json({ error: err?.message || "Gagal menyimpan progress video" }, { status: 500 });
  }
}

