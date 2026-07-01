// src/app/api/profile/mahasiswa/route.js
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { prisma } from '@/lib/prisma';

export async function PUT(req) {
  try {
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
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 401 });
    if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

    const body = await req.json();
    const dataUser = {
      name: body?.full_name || undefined,
      email: body?.email || undefined,
    };
    const dataMhs = {
      nim: String(body?.nim || '').trim() || undefined,
      major: body?.major ?? null,
      semester: body?.semester != null ? Number(body.semester) : null,
      className: body?.className ?? null,
      faculty: body?.faculty ?? null,
      phone: body?.phone ?? null,
      avatarDataUrl: body?.avatarDataUrl ?? null,
      user_id: user.id,
    };
    if (!dataMhs.nim) {
      return new Response(JSON.stringify({ error: 'NIM wajib' }), { status: 400 });
    }

    await prisma.users.update({ where: { id: user.id }, data: dataUser });
    await prisma.mahasiswa.upsert({
      where: { user_id: user.id },
      create: dataMhs,
      update: {
        nim: dataMhs.nim,
        major: dataMhs.major,
        semester: dataMhs.semester,
        className: dataMhs.className,
        faculty: dataMhs.faculty,
        phone: dataMhs.phone,
        avatarDataUrl: dataMhs.avatarDataUrl,
      },
    });

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    const code = err?.code || err?.meta?.target;
    if (code === 'P2002') {
      return new Response(JSON.stringify({ error: 'NIM sudah terpakai' }), { status: 400 });
    }
    return new Response(JSON.stringify({ error: err?.message || 'Gagal menyimpan' }), { status: 500 });
  }
}

