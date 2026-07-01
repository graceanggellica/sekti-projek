// src/app/api/feedbacks/admin/route.js
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

// Set/update a public feedback form link for a week (DOSEN/ADMIN)
// Body: { week_key: string | number (id/order/slug), form_link: string }
export async function POST(req) {
  try {
    const body = await req.json();
    const weekKeyRaw = body?.week_key;
    const form_link = body?.form_link ? String(body.form_link) : '';
    const weekKey = weekKeyRaw != null ? String(weekKeyRaw).trim() : '';

    if (!weekKey) return Response.json({ error: 'week_key wajib' }, { status: 400 });
    if (!form_link) return Response.json({ error: 'form_link wajib' }, { status: 400 });

    // AuthN + role check
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: { async get(name) { return cookieStore.get(name)?.value; } },
      }
    );
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return Response.json({ error: error.message }, { status: 401 });
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
    if (!me || !['DOSEN', 'ADMIN'].includes(String(me.role))) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Resolve week by id/order/slug
    let weekId = null;
    const n = Number(weekKey);
    if (Number.isFinite(n)) {
      const byOrderOrId = await prisma.week.findFirst({
        where: { OR: [{ order: n }, { id: n }] },
        select: { id: true },
      });
      if (byOrderOrId?.id != null) weekId = byOrderOrId.id;
    }
    if (weekId == null) {
      const bySlug = await prisma.week.findUnique({ where: { slug: weekKey }, select: { id: true } });
      if (bySlug?.id != null) weekId = bySlug.id;
    }
    if (weekId == null) return Response.json({ error: 'Week tidak ditemukan' }, { status: 404 });

    // Store or update a WeekFeedback row that carries only the form link (as meta)
    // We attribute it to the current user as creator/owner of this setting
    const created = await prisma.weekFeedback.create({
      data: {
        user_id: user.id,
        week_id: weekId,
        form_link,
        screenshot_url: null,
        screenshot_data_url: null,
        note: 'admin:form_link',
      },
      select: { id: true },
    });

    return Response.json({ ok: true, feedback: { id: created.id } }, { status: 201 });
  } catch (err) {
    console.error('POST /api/feedbacks/admin error:', err);
    return Response.json({ error: err?.message || 'Gagal menyimpan feedback meta' }, { status: 500 });
  }
}


