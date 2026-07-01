import { NextResponse } from "next/server";
import { gradeSubmission } from "@/lib/grader";

export async function POST(request) {
  try {
    const body = await request.json();
    const { code, test_cases } = body;

    if (!code) {
      return NextResponse.json({ error: "Code is required" }, { status: 400 });
    }

    if (!Array.isArray(test_cases)) {
      return NextResponse.json({ error: "test_cases must be an array" }, { status: 400 });
    }

    const results = await gradeSubmission(code, test_cases);

    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    console.error("Error in /api/codingTasks/run:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

