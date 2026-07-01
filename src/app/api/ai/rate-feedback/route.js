// File: src/app/api/ai/rate-feedback/route.js (UPDATED)

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request) {
  // Anda bisa menambahkan validasi user/sesi di sini nanti
  // const session = await getServerSession(authOptions);
  // if (!session) {
  //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  // }

  try {
    const { feedbackId, assistId, rating, comment, type } = await request.json();

    // Validasi rating
    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ 
        error: "Rating must be between 1 and 5" 
      }, { status: 400 });
    }

    // Backward compatibility: jika hanya feedbackId yang dikirim (tanpa type)
    if (feedbackId && !type) {
      const updatedFeedback = await prisma.aiAutomatedFeedback.update({
        where: {
          id: feedbackId,
          // Anda juga bisa menambahkan `user_id: session.user.id` di sini
          // untuk memastikan user hanya bisa memberi rating pada feedback-nya sendiri
        },
        data: {
          rating: parseInt(rating, 10),
          comment: comment || null,
        },
      });

      return NextResponse.json({ 
        success: true, 
        feedback: updatedFeedback,
        type: "feedback" 
      });
    }

    // New logic: Handle berdasarkan type
    if (type === "feedback" || (!type && feedbackId)) {
      if (!feedbackId) {
        return NextResponse.json({ 
          error: "Feedback ID is required for feedback rating" 
        }, { status: 400 });
      }

      const updatedFeedback = await prisma.aiAutomatedFeedback.update({
        where: {
          id: feedbackId,
          // Anda juga bisa menambahkan `user_id: session.user.id` di sini
        },
        data: {
          rating: parseInt(rating, 10),
          comment: comment || null,
        },
      });

      return NextResponse.json({ 
        success: true, 
        feedback: updatedFeedback,
        type: "feedback",
        message: "Feedback rating submitted successfully"
      });

    } else if (type === "assist") {
      if (!assistId) {
        return NextResponse.json({ 
          error: "Assist ID is required for assist rating" 
        }, { status: 400 });
      }

      const updatedAssist = await prisma.aiAssist.update({
        where: {
          id: assistId,
          // Anda juga bisa menambahkan `user_id: session.user.id` di sini
        },
        data: {
          rating: parseInt(rating, 10),
          comment: comment || null,
        },
      });

      return NextResponse.json({ 
        success: true, 
        assist: updatedAssist,
        type: "assist",
        message: "Assist rating submitted successfully"
      });

    } else {
      return NextResponse.json({ 
        error: "Invalid request. Either feedbackId or assistId with proper type must be provided" 
      }, { status: 400 });
    }

  } catch (error) {
    console.error("Error updating rating:", error);

    // Handle Prisma errors
    if (error.code === 'P2025') {
      return NextResponse.json({ 
        error: "Record not found" 
      }, { status: 404 });
    }

    return NextResponse.json({ 
      error: "Internal server error",
      message: error.message 
    }, { status: 500 });
  }
}

