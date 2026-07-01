import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET semua jadwal untuk coding task definition
export async function GET(request) {
    try {
        console.log("prisma =", prisma);
        console.log("codingTaskSchedule =", prisma.codingTaskSchedule);

        const { searchParams } = new URL(request.url);
        const codingTaskDefinitionId = searchParams.get("coding_task_definition_id");

        const schedules = await prisma.codingTaskSchedule.findMany({
            where: {
                coding_task_definition_id: codingTaskDefinitionId,
            },
        });

        return NextResponse.json({ schedules });
    } catch (error) {
        console.error("ERROR GET:", error);

        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }
}

// POST buat jadwal baru
export async function POST(request) {
    try {
        const body = await request.json();
        const { coding_task_definition_id, class_name, start_time, deadline } = body;

        if (!coding_task_definition_id || !class_name || !start_time || !deadline) {
            return NextResponse.json({ error: "Semua field wajib diisi" }, { status: 400 });
        }

        const schedule = await prisma.codingTaskSchedule.upsert({
            where: { coding_task_definition_id_class_name: { coding_task_definition_id, class_name } },
            update: { start_time: new Date(start_time), deadline: new Date(deadline) },
            create: { coding_task_definition_id, class_name, start_time: new Date(start_time), deadline: new Date(deadline) },
        });

        return NextResponse.json({ schedule }, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

