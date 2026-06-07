// src/app/api/ai/complete/route.js
import { NextResponse } from "next/server";
import { Copilot } from "monacopilot";

const copilot = new Copilot(process.env.OPENAI_API_KEY, {
  provider: "openai",
  model: process.env.OPENAI_MODEL || "gpt-3.5-turbo",
});

export async function POST(request) {
  try {
    const body = await request.json();

    // Membuat request ke OpenAI API menggunakan monacopilot Copilot class
    const response = await copilot.complete({
      body,
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error("OpenAI completion error:", error);
    return NextResponse.json(
      { error: "Failed to get AI completion", details: error.message },
      { status: 500 }
    );
  }
}
