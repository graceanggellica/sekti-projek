// src/app/api/videos/route.js
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

// GET /api/videos - Mendapatkan semua video
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const weekId = searchParams.get('week_id');

    let query = {
      orderBy: { created_at: 'asc' },
      include: { week: true }
    };
    
    if (weekId) {
      query.where = { week_id: weekId };
    }

    const videos = await prisma.video.findMany(query);

    return NextResponse.json({ videos });
  } catch (error) {
    console.error('Error fetching videos:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

function genIdFromUrl(url) {
  try {
    const u = new URL(url);
    const v = u.searchParams.get('v');
    if (v) return `vid-${v}`;
    const path = u.pathname.split('/').filter(Boolean);
    if (path.length) return `vid-${path[path.length - 1]}`;
  } catch {}
  return `vid-${Math.random().toString(36).slice(2, 10)}`;
}

export async function POST(req) {
  try {
    const body = await req.json();
    let id = String(body?.id || '').trim();
    const title = String(body?.title || '').trim();
    const url = String(body?.url || '').trim();
    const description = body?.description != null ? String(body.description) : null;
    const durationSec = body?.durationSec != null ? Number(body.durationSec) : null;
    const week_id = body?.week_id;
    
    if (!title || !url) return NextResponse.json({ error: 'title dan url wajib' }, { status: 400 });
    if (!id) id = genIdFromUrl(url);

    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { cookies: { get(name){ return cookieStore.get(name)?.value; } } }
    );
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return NextResponse.json({ error: error.message }, { status: 401 });
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
    if (!me || !['DOSEN', 'ADMIN'].includes(String(me.role))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    // Jika week_id disediakan, verifikasi week exists dan dimiliki oleh dosen yang sedang login
    if (week_id) {
      const week = await prisma.week.findUnique({
        where: { id: week_id },
        include: { course: true }
      });

      if (!week) {
        return NextResponse.json({ error: 'Week not found' }, { status: 404 });
      }

      // Jika user adalah dosen, pastikan week terkait dengan course yang dimiliki oleh dosen tersebut
      if (me.role === "DOSEN") {
        const dosenProfile = await prisma.dosen.findUnique({
          where: { user_id: user.id }
        });

        if (!dosenProfile) {
          return NextResponse.json({ error: 'Dosen profile not found' }, { status: 403 });
        }

        if (week.course && week.course.dosen_id !== dosenProfile.id) {
          return NextResponse.json({ error: 'You do not have permission to add videos to this week' }, { status: 403 });
        }
      }
    }

    // Buat atau update video
    const data = { 
      title, 
      url, 
      description, 
      durationSec 
    };

    // Tambahkan relasi week jika week_id disediakan
    if (week_id) {
      data.week = {
        connect: { id: week_id }
      };
    }

    const video = await prisma.video.upsert({
      where: { id },
      update: data,
      create: { id, ...data },
    });
    
    return NextResponse.json({ video }, { status: 201 });
  } catch (err) {
    console.error('POST /api/videos error:', err);
    return NextResponse.json({ error: err?.message || 'Gagal membuat video' }, { status: 500 });
  }
}

