// src/app/api/ai/complete/route.js
import { NextResponse } from "next/server";
import { Copilot } from "monacopilot";

// Force dynamic agar tidak dieksekusi saat build time
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    // Inisialisasi di dalam handler agar tidak error saat build
    const copilot = new Copilot(process.env.OPENAI_API_KEY, {
      provider: "openai",
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    });

    const body = await request.json();
    const response = await copilot.complete({ body });
    return NextResponse.json(response);
  } catch (error) {
    console.error("OpenAI completion error:", error);
    return NextResponse.json(
      { error: "Failed to get AI completion", details: error.message },
      { status: 500 }
    );
  }
}
