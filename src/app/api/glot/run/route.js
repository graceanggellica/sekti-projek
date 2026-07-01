// src/app/api/glot/run/route.js
import { NextResponse } from "next/server";

const GLOT_API_URL = process.env.GLOT_API_URL || "https://compile.sekti.web.id/run";
const testCases = [
  { input: "2 3", expected: "5" },
  { input: "5 5", expected: "10" },
];
const GLOT_ACCESS_TOKEN = process.env.GLOT_ACCESS_TOKEN || "tokensaya"; // Replace with your actual token

export async function POST(request) {
  try {
    const body = await request.json();

    // Validate the request body
    if (!body.image || !body.payload || !body.payload.files) {
      return NextResponse.json({ error: "Invalid request body. Missing image, payload, or files." }, { status: 400 });
    }

    // Validate that files array is not empty
    if (!Array.isArray(body.payload.files) || body.payload.files.length === 0) {
      return NextResponse.json({ error: "Files array is required and cannot be empty." }, { status: 400 });
    }

    // Validate each file has name and content
    for (const file of body.payload.files) {
      if (!file.name || !file.content) {
        return NextResponse.json({ error: "Each file must have a name and content." }, { status: 400 });
      }
    }

    // Prepare the request to Glot API
    const glotRequest = {
      image: body.image,
      payload: {
        language: body.payload.language || "java",
        command: body.payload.command, // Allow custom command
        files: body.payload.files.map((file) => ({
          name: file.name,
          content: file.content,
        })),
      },
    };

    console.log("Sending request to Glot API:", {
      url: GLOT_API_URL,
      filesCount: glotRequest.payload.files.length,
      language: glotRequest.payload.language,
      requestBody: JSON.stringify(glotRequest),
    });

    // Make request to Glot API
    const response = await fetch(GLOT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Access-Token": GLOT_ACCESS_TOKEN,
      },
      body: JSON.stringify(glotRequest),
    });

    const responseData = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("Glot API error:", {
        status: response.status,
        statusText: response.statusText,
        data: responseData,
      });

      // Jika request ke Glot gagal di level HTTP, tetap coba lempar ke AI feedback
      try {
        const origin = new URL(request.url).origin;
        const filesSummary = Array.isArray(body.payload?.files) ? body.payload.files.map((file) => `// File: ${file.name}\n${file.content}`).join("\n\n") : "";
        const instruction = `Tolong jelaskan kegagalan eksekusi berikut dan sarankan perbaikan kode.\nHTTP Status: ${response.status} ${response.statusText}\nDetail: ${JSON.stringify(responseData)}`;
        const aiRes = await fetch(`${origin}/api/ai/feedbacks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspaceTitle: body.payload?.language ? `Run ${body.payload.language}` : "Run Glot",
            allFiles: filesSummary,
            instruction,
          }),
        });
        const aiJson = await aiRes.json().catch(() => ({}));
        return NextResponse.json(
          {
            stdout: responseData.stdout || "",
            stderr: responseData.stderr || (responseData.error ? String(responseData.error) : ""),
            exitCode: responseData.exitCode ?? -1,
            aiFeedback: aiJson.feedback || aiJson.error || "AI feedback tidak tersedia",
            httpError: `${response.status} ${response.statusText}`,
          },
          { status: 200 }
        );
      } catch (aiError) {
        console.error("Gagal memanggil AI feedback:", aiError);
        return NextResponse.json(
          {
            error: responseData.error || `Glot API returned ${response.status}: ${response.statusText}`,
            details: responseData,
          },
          { status: response.status }
        );
      }
    }

    const hasRuntimeError = Boolean((typeof responseData.exitCode === "number" && responseData.exitCode !== 0) || (typeof responseData.stderr === "string" && responseData.stderr.trim() !== "") || responseData.error);

    if (hasRuntimeError) {
      return NextResponse.json({
        stdout: responseData.stdout || "",
        stderr: responseData.stderr || "",
        error: responseData.error || "Eksekusi gagal",
        exitCode: responseData.exitCode ?? 1,
      });
    }

    // Return the response from Glot API ketika sukses
    // ================= AUTO SCORING =================
    let passed = 0;

    const testPromises = testCases.map(async (testCase) => {
      const testRequest = {
        image: body.image,
        payload: {
          language: body.payload.language,
          files: body.payload.files,
          stdin: testCase.input,
        },
      };

      try {
        const res = await fetch(GLOT_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Access-Token": GLOT_ACCESS_TOKEN,
          },
          body: JSON.stringify(testRequest),
        });

        const data = await res.json();
        const output = (data.stdout || "").trim();

        if (output === testCase.expected) {
          return 1;
        }
      } catch (err) {
        console.error("Test case error:", err);
      }
      return 0;
    });

    const testResults = await Promise.all(testPromises);
    passed = testResults.reduce((acc, curr) => acc + curr, 0);

    // Hitung skor (5-3-2)
    const scoreCorrectness = (passed / testCases.length) * 5;

    let scoreLogic = 0;
    if (passed === testCases.length) scoreLogic = 3;
    else if (passed > 0) scoreLogic = 2;

    const scoreStructure = 2; // sementara full

    const finalScore = scoreCorrectness + scoreLogic + scoreStructure;

    // ================= RETURN FINAL =================
    return NextResponse.json({
      stdout: responseData.stdout || "",
      stderr: responseData.stderr || "",
      error: responseData.error || null,
      exitCode: responseData.exitCode || 0,

      // 🔥 tambahan scoring
      score: finalScore,
      passed: passed,
      total: testCases.length,
    });
  } catch (error) {
    console.error("Error in Glot API route:", error);

    // Handle network errors, timeout, etc.
    if (error.name === "AbortError") {
      return NextResponse.json({ error: "Request to Glot API timed out" }, { status: 408 });
    }

    if (error.code === "ECONNREFUSED" || error.code === "UND_ERR_CONNECT_TIMEOUT") {
      return NextResponse.json(
        { 
          error: "Cannot connect to Glot API server. The execution server might be down or unreachable.",
          message: error.message 
        }, 
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: "Internal server error while executing code",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

