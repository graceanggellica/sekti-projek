// src/app/api/progress/route.js
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";

export async function POST(req) {
  try {
    const body = await req.json();
    const { material_slug } = body || {};
    const action = String(body?.action || "").toLowerCase();
    const last_slide = body?.last_slide;
    const total_slides = body?.total_slides;
    if (!material_slug || typeof material_slug !== "string")
      return new Response(JSON.stringify({ error: "material_slug wajib" }), { status: 400 });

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

    const user_id = user.id;
    const last = Number.isFinite(last_slide) ? last_slide : 0;
    const total = Number.isFinite(total_slides) ? total_slides : 0;

    // Load current row to enforce monotonic + completion guard
    let existing = null;
    try {
      existing = await prisma.userMaterialProgress.findUnique({
        where: { user_id_material_slug: { user_id, material_slug } },
        select: { last_slide: true, total_slides: true, /* may not exist pre-migration */ completed_at: true },
      });
    } catch {
      // Fallback pre-migration: query without completed_at
      existing = await prisma.userMaterialProgress.findUnique({
        where: { user_id_material_slug: { user_id, material_slug } },
        select: { last_slide: true, total_slides: true },
      }).catch(() => null);
    }

    const isCompleted = Boolean(existing?.completed_at);

    if (action === "complete") {
      // Mark as completed explicitly by user action
      const nowIdx = Math.max(0, Number(existing?.last_slide ?? 0));
      const nowTotal = Math.max(0, Number(existing?.total_slides ?? total));
      const effectiveTotal = Math.max(nowTotal, total);
      const finalIdx = effectiveTotal > 0 ? Math.max(nowIdx, effectiveTotal - 1) : nowIdx;

      try {
        await prisma.userMaterialProgress.upsert({
          where: { user_id_material_slug: { user_id, material_slug } },
          create: { user_id, material_slug, last_slide: finalIdx, total_slides: effectiveTotal, completed_at: new Date() },
          update: { last_slide: finalIdx, total_slides: effectiveTotal, completed_at: new Date() },
        });
        return new Response(JSON.stringify({ ok: true, completed: true }), { status: 200 });
      } catch (e) {
        // Fallback for pre-migration client: ignore unknown arg error by writing without completed_at
        await prisma.userMaterialProgress.upsert({
          where: { user_id_material_slug: { user_id, material_slug } },
          create: { user_id, material_slug, last_slide: finalIdx, total_slides: effectiveTotal },
          update: { last_slide: finalIdx, total_slides: effectiveTotal },
        });
        return new Response(JSON.stringify({ ok: true, completed: true, note: "completed_at_not_persisted" }), { status: 200 });
      }
    }

    // Normal progress update: monotonic and no-op when completed
    if (isCompleted) return new Response(JSON.stringify({ ok: true, completed: true }), { status: 200 });

    const newLast = Math.max(Number(existing?.last_slide ?? 0), last);
    const newTotal = Math.max(Number(existing?.total_slides ?? 0), total);

    // Only update if something increases
    if (existing && newLast === existing.last_slide && newTotal === existing.total_slides) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    await prisma.userMaterialProgress.upsert({
      where: { user_id_material_slug: { user_id, material_slug } },
      create: { user_id, material_slug, last_slide: newLast, total_slides: newTotal },
      update: { last_slide: newLast, total_slides: newTotal },
    });

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    console.error("POST /api/progress error:", err);
    return new Response(
      JSON.stringify({ error: err?.message || "Gagal menyimpan progress" }),
      { status: 500 }
    );
  }
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const slugParam = searchParams.get("material_slug");
    const material_slug = typeof slugParam === "string" && slugParam.trim() ? slugParam : null;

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

    if (!material_slug) {
      let rows = [];
      try {
        rows = await prisma.userMaterialProgress.findMany({
          where: { user_id: user.id },
          select: {
            material_slug: true,
            last_slide: true,
            total_slides: true,
            updated_at: true,
            completed_at: true,
          },
        });
      } catch {
        try {
          rows = await prisma.userMaterialProgress.findMany({
            where: { user_id: user.id },
            select: {
              material_slug: true,
              last_slide: true,
              total_slides: true,
              updated_at: true,
            },
          });
        } catch {
          rows = [];
        }
      }

      const payload = Array.isArray(rows)
        ? rows.map((row) => ({
            material_slug: row.material_slug,
            last_slide: Number.isFinite(row.last_slide) ? row.last_slide : 0,
            total_slides: Number.isFinite(row.total_slides) ? row.total_slides : 0,
            updated_at: row.updated_at || null,
            completed: Boolean(row.completed_at),
          }))
        : [];

      return new Response(
        JSON.stringify({
          progress: payload,
          progresses: payload,
        }),
        { status: 200 }
      );
    }

    let row = null;
    try {
      row = await prisma.userMaterialProgress.findUnique({
        where: { user_id_material_slug: { user_id: user.id, material_slug } },
        select: { last_slide: true, total_slides: true, updated_at: true, /* may be absent pre-migration */ completed_at: true },
      });
    } catch {
      row = await prisma.userMaterialProgress.findUnique({
        where: { user_id_material_slug: { user_id: user.id, material_slug } },
        select: { last_slide: true, total_slides: true, updated_at: true },
      }).catch(() => null);
    }

    // Robustly compute completion via raw SQL so it works even if Prisma client
    // hasn't been regenerated yet (Windows file lock, etc.).
    let completedFlag = false;
    try {
      const rs = await prisma.$queryRaw`
        SELECT completed_at
        FROM "user_material_progress"
        WHERE user_id = ${user.id} AND material_slug = ${material_slug}
        LIMIT 1
      `;
      if (Array.isArray(rs) && rs.length > 0 && rs[0] && (rs[0].completed_at != null)) {
        completedFlag = true;
      }
    } catch {}

    return new Response(
      JSON.stringify({
        progress: row
          ? { last_slide: row.last_slide, total_slides: row.total_slides, updated_at: row.updated_at, completed: completedFlag || Boolean(row?.completed_at) }
          : null,
      }),
      { status: 200 }
    );
  } catch (err) {
    console.error("GET /api/progress error:", err);
    return new Response(
      JSON.stringify({ error: err?.message || "Gagal mengambil progress" }),
      { status: 500 }
    );
  }
}

