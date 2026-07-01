import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabaseRouteClient";

async function authorizeDosen() {
  const supabase = await createRouteClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role).toUpperCase())) throw new Error("Forbidden");
}

// Handler untuk GET /api/schedules?quizId=...&className=...
// Digunakan oleh frontend untuk mengecek jadwal kuis suatu kelas
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const quizId = searchParams.get("quizId");
    const className = searchParams.get("className");

    if (!quizId || !className) {
      return NextResponse.json({ error: "quizId and className are required" }, { status: 400 });
    }

    const schedule = await prisma.quizSchedule.findFirst({
      where: {
        quizId: quizId,
        className: className,
      },
    });

    if (!schedule) {
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 });
    }

    return NextResponse.json({ schedule }, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch schedule:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// Handler untuk POST /api/schedules
// Digunakan untuk membuat jadwal baru (misalnya dari halaman admin)
export async function POST(request) {
  try {
    await authorizeDosen();
    const body = await request.json();
    const { quizId, className, start_time, deadline } = body;

    // Validasi input dasar
    if (!quizId || !className || !start_time || !deadline) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Buat jadwal baru di database
    const newSchedule = await prisma.quizSchedule.create({
      data: {
        quizId,
        className,
        start_time: new Date(start_time), // Pastikan format tanggal valid
        deadline: new Date(deadline),
      },
    });

    return NextResponse.json({ schedule: newSchedule }, { status: 201 });
  } catch (error) {
    const message = error.message || "Internal Server Error";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;
    console.error("Failed to create schedule:", error);
    return NextResponse.json({ error: message }, { status });
  }
}

