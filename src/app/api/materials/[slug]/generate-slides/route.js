// src/app/api/materials/[slug]/generate-slides/route.js
export const runtime = "nodejs";

import { NextResponse } from 'next/server';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { prisma } from '@/lib/prisma';

async function authorizeDosenOrAdmin() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw { message: 'Unauthorized', status: 401 };
  }

  const me = await prisma.users.findUnique({
    where: { id: user.id },
    select: { role: true },
  });
  if (!me || !['DOSEN', 'ADMIN'].includes(String(me.role))) {
    throw { message: 'Forbidden', status: 403 };
  }

  return user;
}

function ensureScriptPath() {
  const scriptPath = path.join(process.cwd(), 'scripts', 'generate-material-slides.mjs');
  return scriptPath;
}

export async function POST(request, context) {
  try {
    await authorizeDosenOrAdmin();

    const params = await Promise.resolve(context?.params);
    let slug = params?.slug;
    if (Array.isArray(slug)) slug = slug[0];
    if (!slug) {
      return NextResponse.json({ error: 'Parameter slug diperlukan' }, { status: 400 });
    }

    const material = await prisma.material.findUnique({
      where: { slug },
      select: { slug: true, title: true, pdfUrl: true },
    });
    if (!material) {
      return NextResponse.json({ error: 'Materi tidak ditemukan' }, { status: 404 });
    }
    if (!material.pdfUrl) {
      return NextResponse.json({ error: 'Materi belum memiliki PDF untuk digenerasikan' }, { status: 409 });
    }

    let regenerate = true;
    try {
      const body = await request.json();
      if (typeof body?.regenerate === 'boolean') regenerate = body.regenerate;
    } catch (_) {}

    const scriptPath = ensureScriptPath();
    const nodePath = process.execPath;
    const args = [scriptPath, '--slug', slug];
    if (regenerate) args.push('--regenerate');

    const child = spawn(nodePath, args, {
      cwd: process.cwd(),
      env: process.env,
      stdio: 'ignore',
      detached: true,
    });

    child.unref();

    return NextResponse.json(
      {
        message: 'Proses generate slides dimulai',
        slug,
        regenerate,
      },
      { status: 202 }
    );
  } catch (err) {
    const status = err?.status || 500;
    const message = err?.message || 'Gagal memulai proses generate slides';
    console.error('POST /api/materials/[slug]/generate-slides error:', err);
    return NextResponse.json({ error: message }, { status });
  }
}
