import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(request, { params }) {
    try {
        const { id } = await params;
        const body = await request.json();
        const { deadline } = body;

        const updated = await prisma.codingTaskDefinition.update({
            where: { id },
            data: { deadline: deadline ? new Date(deadline) : null },
        });

        return NextResponse.json({ success: true, deadline: updated.deadline });
    } catch (error) {
        console.error("PATCH coding-task-definitions error:", error);
        return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
    }
}