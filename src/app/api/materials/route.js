// src/app/api/materials/route.js
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

export async function GET() {
  try {
    const rows = await prisma.material.findMany({ orderBy: { created_at: 'asc' } });
    const materials = rows.map((m) => ({
      slug: m.slug,
      title: m.title,
      description: m.description || '',
      type: 'Material',
      pdfUrl: m.pdfUrl || null,
      deckFile: m.deckFile || null,
      total: m.totalSlides || 0,
    }));
    return Response.json({ materials }, { status: 200 });
  } catch (err) {
    console.error("GET /api/materials error:", err);
    return Response.json({ error: 'Gagal membaca materials dari DB' }, { status: 500 });
  }
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function ensureUniqueSlug(base) {
  let s = base || 'material';
  let i = 1;
  while (true) {
    const found = await prisma.material.findUnique({ where: { slug: s }, select: { slug: true } });
    if (!found) return s;
    i += 1;
    s = `${base}-${i}`;
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const slugInput = String(body?.slug || '').trim();
    const title = String(body?.title || '').trim();
    const description = body?.description != null ? String(body.description) : null;
    const deckFile = body?.deckFile != null ? String(body.deckFile) : null;
    const pdfUrl = body?.pdfUrl != null ? String(body.pdfUrl) : null;
    const totalSlides = body?.totalSlides != null ? Number(body.totalSlides) : null;
    if (!title) return Response.json({ error: 'title wajib' }, { status: 400 });

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { cookies: { async get(name){ return cookieStore.get(name)?.value; } } }
    );
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return Response.json({ error: error.message }, { status: 401 });
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Optional: role check via users table
    try {
      const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
      if (!me || !['DOSEN', 'ADMIN'].includes(String(me.role))) return Response.json({ error: 'Forbidden' }, { status: 403 });
    } catch {}

    // Generate slug if not provided
    let slug = slugInput;
    if (!slug) {
      const base = slugify(title) || 'material';
      slug = await ensureUniqueSlug(base);
    }

    const created = await prisma.material.upsert({
      where: { slug },
      update: { title, description, deckFile, pdfUrl, totalSlides },
      create: { slug, title, description, deckFile, pdfUrl, totalSlides },
    });
    return Response.json({ material: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/materials error:', err);
    return Response.json({ error: err?.message || 'Gagal membuat material' }, { status: 500 });
  }
}

