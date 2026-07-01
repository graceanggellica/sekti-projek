// src/app/api/feedbacks/route.js
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient as createSbClient } from '@supabase/supabase-js';

// Create feedback entry: expects week_key (slug or number), optional form_link, and either screenshot_url or screenshot_data_url
export async function POST(req) {
  try {
    const body = await req.json();
    const weekKey = String(body?.week_key || '').trim();
    const form_link = body?.form_link ? String(body.form_link) : null;
    const screenshot_url = body?.screenshot_url ? String(body.screenshot_url) : null;
    const screenshot_data_url = body?.screenshot_data_url ? String(body.screenshot_data_url) : null;
    const note = body?.note ? String(body.note) : null;

    if (!weekKey) return Response.json({ error: 'week_key wajib' }, { status: 400 });
    if (!screenshot_url && !screenshot_data_url) return Response.json({ error: 'bukti screenshot wajib' }, { status: 400 });

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          async get(name) { return cookieStore.get(name)?.value; },
        },
      }
    );
    const admin = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createSbClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
      : null;
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return Response.json({ error: error.message }, { status: 401 });
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Resolve week by slug/order/id
    // Resolve week id: try Prisma, then Supabase REST
    let weekId = null;
    try {
      const n = Number(weekKey);
      if (Number.isFinite(n) && prisma?.week?.findFirst) {
        const row = await prisma.week.findFirst({ where: { OR: [{ order: n }, { id: n }] }, select: { id: true } });
        if (row?.id != null) weekId = row.id;
      }
      if (weekId == null && prisma?.week?.findUnique) {
        const row = await prisma.week.findUnique({ where: { slug: weekKey }, select: { id: true } });
        if (row?.id != null) weekId = row.id;
      }
    } catch {}
    if (weekId == null && admin) {
      const n = Number(weekKey);
      if (Number.isFinite(n)) {
        // Try by id
        const byId = await admin.from('weeks').select('id').eq('id', n).limit(1).maybeSingle();
        if (byId?.data?.id != null) weekId = byId.data.id;
        // Try by order
        if (weekId == null) {
          const byOrder = await admin.from('weeks').select('id').eq('order', n).limit(1).maybeSingle();
          if (byOrder?.data?.id != null) weekId = byOrder.data.id;
        }
        // Try slug pattern week-<n>
        if (weekId == null) {
          const bySlug = await admin.from('weeks').select('id').eq('slug', `week-${n}`).limit(1).maybeSingle();
          if (bySlug?.data?.id != null) weekId = bySlug.data.id;
        }
        // If still not found: create minimal Week skeleton so feedback can be attached (dev convenience)
        if (weekId == null) {
          const { data: created } = await admin
            .from('weeks')
            .insert([{ order: n, slug: `week-${n}`, title: `Week ${n}`, description: null }])
            .select('id')
            .single();
          if (created?.id != null) weekId = created.id;
        }
      } else {
        const bySlug = await admin.from('weeks').select('id').eq('slug', weekKey).limit(1).maybeSingle();
        if (bySlug?.data?.id != null) weekId = bySlug.data.id;
      }
    }
    if (weekId == null) return Response.json({ error: 'Week tidak ditemukan' }, { status: 404 });

    // Insert: try Prisma, else Supabase REST (service role)
    let createdId = null;
    try {
      if (prisma?.weekFeedback?.create) {
        const row = await prisma.weekFeedback.create({
          data: { user_id: user.id, week_id: weekId, form_link, screenshot_url, screenshot_data_url, note },
          select: { id: true },
        });
        createdId = row?.id;
      }
    } catch {}
    if (!createdId) {
      if (!admin) return Response.json({ error: 'Service role tidak tersedia untuk fallback insert' }, { status: 500 });
      const { data, error: insErr } = await admin
        .from('week_feedbacks')
        .insert([{ user_id: user.id, week_id: weekId, form_link, screenshot_url, screenshot_data_url, note }])
        .select('id')
        .single();
      if (insErr) return Response.json({ error: insErr.message || 'Gagal menyimpan feedback' }, { status: 500 });
      createdId = data?.id || null;
    }

    return Response.json({ ok: true, feedback: { id: createdId } }, { status: 201 });
  } catch (err) {
    console.error("POST /api/feedbacks error:", err);
    return Response.json({ error: err?.message || 'Gagal menyimpan feedback' }, { status: 500 });
  }
}

// Optional: list current user's feedback for a given week_key
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const rawWeekKey = searchParams.get('week_key');
    const weekKey = typeof rawWeekKey === 'string' ? rawWeekKey.trim() : '';
    const meta = String(searchParams.get('meta') || '').trim();

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          async get(name) { return cookieStore.get(name)?.value; },
        },
      }
    );
    const admin = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createSbClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
      : null;
    const { data: { user }, error } = await supabase.auth.getUser();
    const hasWeekKey = Boolean(weekKey);

    if (!hasWeekKey) {
      if (meta) return Response.json({ error: 'week_key wajib' }, { status: 400 });
      if (error) return Response.json({ error: error.message }, { status: 401 });
      if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

      let items = [];
      try {
        if (prisma?.weekFeedback?.findMany) {
          items = await prisma.weekFeedback.findMany({
            where: { user_id: user.id },
            orderBy: { created_at: 'desc' },
            select: {
              id: true,
              week_id: true,
              created_at: true,
              form_link: true,
              screenshot_url: true,
            },
          });
        }
      } catch {}
      if ((!Array.isArray(items) || items.length === 0) && admin) {
        const { data } = await admin
          .from('week_feedbacks')
          .select('id, week_id, created_at, form_link, screenshot_url')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        items = Array.isArray(data) ? data : [];
      }

      const payload = Array.isArray(items)
        ? items
            .filter((row) => row && row.week_id != null)
            .map((row) => ({
              id: row.id,
              week_id: row.week_id,
              week_key: String(row.week_id),
              created_at: row.created_at || null,
              form_link: row.form_link || null,
              screenshot_url: row.screenshot_url || null,
            }))
        : [];

      return Response.json({ feedbacks: payload }, { status: 200 });
    }

    if (!meta) {
      // For normal list of current user's feedbacks, require auth
      if (error) return Response.json({ error: error.message }, { status: 401 });
      if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!weekKey) return Response.json({ error: 'week_key wajib' }, { status: 400 });

    // Resolve week
    // Resolve week id using Prisma or Supabase REST
    let weekId = null;
    try {
      const n = Number(weekKey);
      if (Number.isFinite(n) && prisma?.week?.findFirst) {
        const row = await prisma.week.findFirst({ where: { OR: [{ order: n }, { id: n }] }, select: { id: true } });
        if (row?.id != null) weekId = row.id;
      }
      if (weekId == null && prisma?.week?.findUnique) {
        const row = await prisma.week.findUnique({ where: { slug: weekKey }, select: { id: true } });
        if (row?.id != null) weekId = row.id;
      }
    } catch {}
    if (weekId == null && admin) {
      const n = Number(weekKey);
      if (Number.isFinite(n)) {
        const byId = await admin.from('weeks').select('id').eq('id', n).limit(1).maybeSingle();
        if (byId?.data?.id != null) weekId = byId.data.id;
        if (weekId == null) {
          const byOrder = await admin.from('weeks').select('id').eq('order', n).limit(1).maybeSingle();
          if (byOrder?.data?.id != null) weekId = byOrder.data.id;
        }
        if (weekId == null) {
          const bySlug = await admin.from('weeks').select('id').eq('slug', `week-${n}`).limit(1).maybeSingle();
          if (bySlug?.data?.id != null) weekId = bySlug.data.id;
        }
      } else {
        const bySlug = await admin.from('weeks').select('id').eq('slug', weekKey).limit(1).maybeSingle();
        if (bySlug?.data?.id != null) weekId = bySlug.data.id;
      }
    }
    if (weekId == null) return Response.json({ error: 'Week tidak ditemukan' }, { status: 404 });

    // Meta: get a public/default form_link for this week (any row with non-null form_link)
    if (meta === 'form_link') {
      try {
        // Prefer Prisma
        if (prisma?.weekFeedback?.findFirst) {
          const row = await prisma.weekFeedback.findFirst({
            where: { week_id: weekId, NOT: { form_link: null } },
            orderBy: { created_at: 'desc' },
            select: { form_link: true },
          });
          return Response.json({ form_link: row?.form_link || null }, { status: 200 });
        }
      } catch {}
      if (!admin) return Response.json({ form_link: null }, { status: 200 });
      const { data } = await admin
        .from('week_feedbacks')
        .select('form_link')
        .eq('week_id', weekId)
        .not('form_link', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1);
      const link = Array.isArray(data) && data[0] ? data[0].form_link : null;
      return Response.json({ form_link: link || null }, { status: 200 });
    }

    let items = [];
    try {
      if (prisma?.weekFeedback?.findMany) {
        items = await prisma.weekFeedback.findMany({
          where: { user_id: user.id, week_id: weekId },
          orderBy: { created_at: 'desc' },
          select: { id: true, created_at: true, form_link: true, screenshot_url: true },
        });
      }
    } catch {}
    if (!Array.isArray(items) || items.length === 0) {
      if (!admin) return Response.json({ feedbacks: [] }, { status: 200 });
      const { data } = await admin
        .from('week_feedbacks')
        .select('id, created_at, form_link, screenshot_url')
        .eq('user_id', user.id)
        .eq('week_id', weekId)
        .order('created_at', { ascending: false });
      items = Array.isArray(data) ? data : [];
    }

    return Response.json({ feedbacks: items }, { status: 200 });
  } catch (err) {
    console.error("GET /api/feedbacks error:", err);
    return Response.json({ error: err?.message || 'Gagal mengambil feedback' }, { status: 500 });
  }
}

