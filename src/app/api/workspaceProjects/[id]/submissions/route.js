import { NextResponse } from 'next/server';
import { prisma } from "@/lib/prisma"; // Sesuaikan path ke Prisma client (misalnya, '@/lib/prisma' atau lokasi lain)

export async function GET(request, { params }) {
  const { id } = await params;

  try {
    const submission = await prisma.codingTaskSubmission.findFirst({
      where: {
        project_id: id,
        status: { in: ['SUBMITTED', 'GRADED'] },
      },
      include: {
        question: true
      }
    });

    return NextResponse.json({ 
      hasSubmissions: !!submission,
      submission: submission ? {
        id: submission.id,
        status: submission.status,
        grade: submission.grade,
        scoreCorrectness: submission.score_correctness,
        scoreLogic: submission.score_logic,
        scoreStructure: submission.score_structure,
        submittedAt: submission.submitted_at,
        gradedAt: submission.graded_at,
        feedback: submission.feedback,
        is_final: submission.is_final,
        isFinal: submission.is_final,
        attempts: submission.attempts,
        question: submission.question
      } : null
    });
  } catch (error) {
    console.error('Error checking submissions for project ID', id, ':', error);
    return NextResponse.json({ hasSubmissions: false, submission: null }, { status: 500 });
  }
}
