// src/app/api/codingTasks/[id]/route.js

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createRouteClient } from "@/lib/supabaseRouteClient";

async function authorizeDosen() {
  const supabase = await createRouteClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
    throw new Error("Forbidden");
  }
}

// Helper untuk menormalkan ClassType
function normalizeClassType(value) {
  if (typeof value !== "string") return null;
  const upper = value.toUpperCase();
  if (["IT", "DS"].includes(upper)) return upper;
  return null;
}

// PATCH /api/codingTasks/[id] - Memperbarui CodingTaskDefinition dan Question
export async function PATCH(request, context) {
  try {
    await authorizeDosen();

    const params = await context.params;
    const rawId = params?.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!id) {
      return NextResponse.json({ error: "Task ID wajib" }, { status: 400 });
    }

    const body = await request.json();
    const { title, description, questions } = body;

    // Tambahkan validasi: Cek apakah ID terlihat seperti UUID (minimal cek panjang)
    // Jika tidak, tolak dengan error 400 sebelum memanggil Prisma
    if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(id)) {
      return NextResponse.json({ error: "ID Tugas tidak valid (bukan UUID)" }, { status: 400 });
    }

    const existingTask = await prisma.codingTaskDefinition.findUnique({ where: { id } });
    if (!existingTask) {
      return NextResponse.json({ error: "Coding Task tidak ditemukan" }, { status: 404 });
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;

    // Mulai transaksi untuk memastikan konsistensi update
    const result = await prisma.$transaction(async (tx) => {
      // 1. Update Task Definition
      const updatedTask = await tx.codingTaskDefinition.update({
        where: { id },
        data: updateData,
        select: { id: true, title: true, description: true },
      });

      // 2. Update/Upsert/Delete Questions jika disediakan
      if (Array.isArray(questions)) {
        const incomingQuestionIds = questions.map((q) => q.id).filter((id) => id);

        // Hapus pertanyaan lama yang tidak ada di list baru
        await tx.codingTaskQuestion.deleteMany({
          where: {
            task_definition_id: id,
            id: { notIn: incomingQuestionIds }, // Hanya hapus yang ID-nya tidak ada di list baru
          },
        });

        // Upsert (Create/Update) pertanyaan secara paralel
        await Promise.all(
          questions.map((q) => {
            const data = {
              task_definition_id: id,
              title: q.title,
              instructions: q.instructions,
              question_order: q.order,
              className: normalizeClassType(q.className),
              test_cases: q.test_cases,
              reference_code: q.reference_code,
              expected_output: q.expected_output,
            };

            if (q.id) {
              return tx.codingTaskQuestion.update({
                where: { id: q.id },
                data: data,
              });
            } else {
              return tx.codingTaskQuestion.create({
                data: data,
              });
            }
          })
        );
      }

      // Ambil definisi tugas yang sudah lengkap (questions)
      const finalTask = await tx.codingTaskDefinition.findUnique({
        where: { id },
        include: {
          questions: {
            orderBy: { question_order: "asc" },
          },
        },
      });

      return finalTask;
    }, { timeout: 15000 });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = error.message || "Gagal menyimpan task";
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;
    console.error(`PATCH /api/codingTasks/[id] error:`, error);
    return NextResponse.json({ error: message }, { status });
  }
}
