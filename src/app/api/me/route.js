// src/app/api/me/route.js
import { createRouteClient } from "@/lib/supabaseRouteClient";
import { prisma, withPrismaRetry } from "@/lib/prisma";

export async function GET() {
  try {
    const supabase = await createRouteClient();

    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser();
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 401 });
    if (!authUser) return new Response(JSON.stringify({ user: null }), { status: 200 });

    const core = await withPrismaRetry((db) =>
      db.users.findUnique({
        where: { id: authUser.id },
        select: { id: true, name: true, email: true, role: true, kelas: true, github: true },
      })
    );
    if (!core) return new Response(JSON.stringify({ user: null }), { status: 200 });

    let roleProfile = null;
    if (core.role === "MAHASISWA") {
      roleProfile = await withPrismaRetry((db) =>
        db.mahasiswa.findUnique({
          where: { user_id: authUser.id },
          // avatarDataUrl dikecualikan — kolom base64 besar, sumber egress
          select: { nim: true, major: true, semester: true, className: true, faculty: true, phone: true },
        })
      );
    } else if (core.role === "DOSEN") {
      roleProfile = await withPrismaRetry((db) =>
        db.dosen.findUnique({
          where: { user_id: authUser.id },
          // avatarDataUrl dikecualikan — kolom base64 besar, sumber egress
          select: { nidn: true, jabatan: true, departemen: true, phone: true },
        })
      );
    }

    const payload = {
      id: core.id,
      email: core.email,
      name: core.name,
      role: core.role.toLowerCase(),
      kelas: core.kelas,
      github: core.github,
      full_name: core.name ?? authUser?.user_metadata?.name ?? null,
      avatarDataUrl: null, // Kolom dikosongkan untuk mengurangi egress
      phone: roleProfile?.phone ?? null,
      nim: roleProfile?.nim ?? null,
      major: roleProfile?.major ?? null,
      semester: roleProfile?.semester ?? null,
      className: roleProfile?.className ?? null,
      faculty: roleProfile?.faculty ?? null,
      nidn: roleProfile?.nidn ?? null,
      jabatan: roleProfile?.jabatan ?? null,
      departemen: roleProfile?.departemen ?? null,
    };

    return new Response(JSON.stringify({ user: payload }), { status: 200 });
  } catch (err) {
    console.error("GET /api/me error:", err);
    return new Response(JSON.stringify({ error: err?.message || "failed" }), { status: 500 });
  }
}

