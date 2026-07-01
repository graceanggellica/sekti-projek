import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma'; // Pastikan path sesuai dengan lokasi Prisma client

export async function POST(request) {
  try {
    const { projectId, userId } = await request.json(); // Ambil data dari request body

    if (!projectId || !userId) {
      return NextResponse.json({ error: 'Project ID dan User ID wajib diisi' }, { status: 400 });
    }

    // Update atau buat record submission
    const submission = await prisma.codingTaskSubmission.upsert({
      where: { project_id: projectId },
      update: {
        status: 'SUBMITTED',
        submitted_at: new Date(),
        updated_at: new Date(),
      },
      create: {
        project_id: projectId,
        user_id: userId,
        status: 'SUBMITTED',
        submitted_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      },
    });

    return NextResponse.json({ success: true, submission });
  } catch (error) {
    console.error('Error submitting project:', error);
    return NextResponse.json({ error: 'Gagal menyimpan submission' }, { status: 500 });
  }
}

