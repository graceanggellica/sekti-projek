// src/app/api/sessions/route.ts

import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Endpoint ini dipanggil oleh frontend setiap kali
 * sesi xAPI baru dibuat untuk pengguna yang login.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sessionId, userId } = body;

    // Validasi input dasar
    if (!sessionId || !userId) {
      return NextResponse.json({ error: "sessionId dan userId dibutuhkan" }, { status: 400 });
    }

    // Ambil informasi tambahan dari request
    const ip = req.headers.get("x-forwarded-for") ?? null;
    const userAgent = req.headers.get("user-agent");

    // Simpan data sesi baru ke database
    // Menggunakan `create` karena setiap sesi yang dibuat di frontend dianggap baru
    await prisma.session.create({
      data: {
        id: sessionId,
        user_id: userId,
        login_at: new Date(), // Waktu saat sesi dibuat
        user_agent: userAgent,
        ip: ip,
        // Atribut `device` dan `logout_at` bisa diisi nanti jika diperlukan
      },
    });

    return NextResponse.json({ ok: true, message: "Sesi berhasil dibuat" });
  } catch (error) {
    console.error("Error saat membuat sesi:", error);
    const detail = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: "Terjadi kesalahan pada server", detail }, { status: 500 });
  }
}

