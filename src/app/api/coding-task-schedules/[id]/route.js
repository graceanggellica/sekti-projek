import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PATCH update jadwal
export async function PATCH(request, { params }) {
    try {
        const { id } = await params;
        const body = await request.json();
        const { class_name, start_time, deadline } = body;

        const updated = await prisma.codingTaskSchedule.update({
            where: { id },
            data: {
                ...(class_name && { class_name }),
                ...(start_time && { start_time: new Date(start_time) }),
                ...(deadline && { deadline: new Date(deadline) }),
            },
        });

        return NextResponse.json({ schedule: updated });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// DELETE hapus jadwal
export async function DELETE(request, { params }) {
    try {
        const { id } = await params;
        await prisma.codingTaskSchedule.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}