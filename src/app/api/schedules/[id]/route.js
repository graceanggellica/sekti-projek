// src/app/api/schedules/[id]/route.js

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createRouteClient } from "@/lib/supabaseRouteClient";

async function authorizeDosen() {
  const supabase = await createRouteClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Unauthorized");
  }

  const me = await prisma.users.findUnique({
    where: { id: user.id },
    select: { role: true },
  });

  if (!me) {
    throw new Error("Unauthorized");
  }

  const role = String(me.role).toUpperCase();
  if (!["DOSEN", "ADMIN"].includes(role)) {
    throw new Error("Forbidden");
  }
}

// PATCH /api/schedules/[id] - Memperbarui jadwal
export async function PATCH(request, context) {
  try {
    await authorizeDosen();

    const params = await Promise.resolve(context.params);
    const id = params?.id;
    console.log(`[PATCH /api/schedules/${id}] Hit!`);
    if (!id) return NextResponse.json({ error: "Schedule ID wajib" }, { status: 400 });

    const body = await request.json();
    const { className, start_time, deadline } = body;

    const updateData = {};
    if (className !== undefined) updateData.className = className;
    if (start_time !== undefined) updateData.start_time = new Date(start_time);
    if (deadline !== undefined) updateData.deadline = new Date(deadline);

    // Dapatkan data schedule untuk memastikan ID benar (handle whitespace duka lara di data lama)
    const existing = await prisma.quizSchedule.findUnique({ where: { id } });
    const targetId = existing ? id : (await prisma.quizSchedule.findFirst({ where: { id: { startsWith: id.trim() } } }))?.id || id;

    const updatedSchedule = await prisma.quizSchedule.update({
      where: { id: targetId },
      data: updateData,
    });

    return NextResponse.json({ schedule: updatedSchedule }, { status: 200 });
  } catch (error) {
    const message = error.message || "Gagal memperbarui jadwal";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;
    console.error(`PATCH /api/schedules/[id] error:`, error);
    return NextResponse.json({ error: message }, { status });
  }
}

// DELETE /api/schedules/[id] - Menghapus jadwal
export async function DELETE(request, context) {
  try {
    await authorizeDosen();

    const params = await Promise.resolve(context.params);
    const id = params?.id;
    console.log(`[DELETE /api/schedules/${id}] Hit!`);
    const existing = await prisma.quizSchedule.findUnique({ where: { id } });
    const targetId = existing ? id : (await prisma.quizSchedule.findFirst({ where: { id: { startsWith: id.trim() } } }))?.id || id;

    await prisma.quizSchedule.delete({ where: { id: targetId } });

    return NextResponse.json({ message: "Jadwal berhasil dihapus" }, { status: 200 });
  } catch (error) {
    const message = error.message || "Gagal menghapus jadwal";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;
    console.error(`DELETE /api/schedules/[id] error:`, error);
    return NextResponse.json({ error: message }, { status });
  }
}
