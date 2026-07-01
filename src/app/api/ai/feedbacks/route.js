// src/app/api/ai/feedbacks/route.js
import { NextResponse } from "next/server";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";

const getOpenAIClient = () => {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 15000, // 15 seconds timeout
  });
};

const ALLOWED_FEEDBACK_CLASSES = ["DS", "DOSEN"];

const PERFORMANCE_TEMPLATES = {
  LOW: `## 🔴 Low Performance Feedback

*Bayangkan Anda seorang koki junior yang baru belajar resep. Anda tahu bahan-bahannya, tapi masih bingung cara mengolahnya dengan benar sehingga sering terjadi kesalahan fatal. Umpan balik ini akan memandu Anda langkah demi langkah, seperti resep yang sangat detail, untuk memperbaiki masakan (kode) Anda.*
*Gunakan markdown rapi. Pisahkan paragraf dengan baris kosong agar mudah dibaca.*

### 1. Identifikasi Kesalahan
- Kutip kode yang salah 
- Jelaskan error message (jika ada).

### 2. Penjelasan Kesalahan
- Jelaskan secara teknis mengapa hal tersebut salah.
- Hubungkan dengan konsep OOP berikut (jelaskan hanya yang relevan):
  - Inheritance
  - Abstraction
  - Encapsulation
  - Polymorphism

### 3. Petunjuk Langkah Perbaikan
- Langkah 1: ...
- Langkah 2: ...
- Sertakan alasan di setiap langkah.

### 4. Contoh Perintah yang Benar
- Tulis kode Java yang sudah diperbaiki dalam blok 
- Pastikan kode dapat dijalankan tanpa error.
- Berikan opsi terpisah jika memang harus menggunakan beberapa file.

### 5. Hal yang Harus Dipelajari
- Poin 1: ...
- Poin 2: ...
- Poin 3: ...

### Referensi
- Encapsulation -> https://www.geeksforgeeks.org/encapsulation-in-java/
- Inheritance -> https://www.w3schools.com/java/java_inheritance.asp
- Abstraction -> https://www.tutorialspoint.com/java/java_abstraction.htm
- Polymorphism -> https://www.geeksforgeeks.org/polymorphism-in-java/
*Pilih referensi yang relevan dengan error.*`,
  MEDIUM: `## 🟡 Medium Performance Feedback

  *Bayangkan Anda seorang mekanik yang sudah bisa memperbaiki beberapa bagian mobil, tapi terkadang masih bingung saat menghadapi masalah yang lebih kompleks. Anda sudah punya dasar yang cukup, tapi butuh sedikit arahan untuk menghubungkan pengetahuan Anda dan menemukan solusi yang tepat. Umpan balik ini akan menjadi teman diskusi Anda.*
*Gunakan markdown rapi. Pisahkan paragraf dengan baris kosong agar mudah dibaca.*

### 1. Identifikasi Kesalahan
- Kutip kode yang salah menggunakan blok 

### 2. Penjelasan Kesalahan
- Jelaskan secara teknis penyebabnya.
- Kaitkan dengan konsep OOP berikut (hanya yang relevan):
  - Inheritance
  - Abstraction
  - Encapsulation
  - Polymorphism

### 3. Petunjuk Langkah Perbaikan
- Langkah 1: ...
- Langkah 2: ...
- Sertakan alasan atau tips singkat.

### 4. Contoh Perintah yang Benar
- Tulis kode Java yang sudah diperbaiki dalam blok 
- Pastikan kode dapat dijalankan tanpa error.
- Berikan opsi tambahan bila perlu pemisahan file.

### 5. Hal yang Harus Dipelajari
- Poin 1: ...
- Poin 2: ...
- Poin 3: ...

### Referensi
- Encapsulation -> https://www.geeksforgeeks.org/encapsulation-in-java/
- Inheritance -> https://www.w3schools.com/java/java_inheritance.asp
- Abstraction -> https://www.tutorialspoint.com/java/java_abstraction.htm
- Polymorphism -> https://www.geeksforgeeks.org/polymorphism-in-java/
*Pilih referensi yang relevan dengan error.*`,
  HIGH: `## 🟢 High Performance Feedback

  *Bayangkan Anda seorang arsitek berpengalaman. Anda sudah paham betul fondasi dan struktur bangunan (konsep OOP), namun butuh perspektif baru untuk membuat desain yang lebih inovatif dan efisien. Umpan balik ini tidak akan mengajari Anda dari nol, melainkan memberikan tantangan dan wawasan baru untuk memperkaya karya Anda.*
*Gunakan markdown rapi. Fokus pada wawasan mendalam dan variasi studi kasus.*

### 1. Identifikasi Kesalahan
- Kutip kode yang salah menggunakan blok 

### 2. Penjelasan Kesalahan
- Jelaskan inti masalah secara ringkas namun teknis.

### 3. Petunjuk Langkah Perbaikan
- Berikan rekomendasi strategis dengan mengaitkan konsep: Inheritance, Abstraction, Encapsulation, Polymorphism.
- Soroti trade-off atau alternatif solusi.

### 4. Berikan Contoh penerapan kode perbaikan error dengan studi kasus lain.

### 5. Hal yang Harus Dipelajari
- Poin 1: ...
- Poin 2: ...
- Poin 3: ...

### Referensi
- Encapsulation -> https://www.geeksforgeeks.org/encapsulation-in-java/
- Inheritance -> https://www.w3schools.com/java/java_inheritance.asp
- Abstraction -> https://www.tutorialspoint.com/java/java_abstraction.htm
- Polymorphism -> https://www.geeksforgeeks.org/polymorphism-in-java/
*Pilih referensi yang relevan dengan error.*`,
};
function buildPrompt({ performanceLevel, workspaceTitle, allFiles, instruction }) {
  const structure = PERFORMANCE_TEMPLATES[performanceLevel] ?? PERFORMANCE_TEMPLATES.MEDIUM;
  return `Anda adalah AI asisten untuk membantu menulis kode dalam bahasa Java. Jawab dalam Bahasa Indonesia dengan format markdown yang rapi. Sesuaikan kedalaman penjelasan dengan struktur berikut.

=== Konteks ===
- Workspace: ${workspaceTitle || "Untitled"}
- Tingkat performa pengguna: ${performanceLevel}

=== Kode Pengguna ===
${allFiles}

=== Instruksi atau Error Pengguna ===
${instruction}

${structure}
`;
}

export async function POST(request) {
  try {
    const { workspaceTitle, allFiles, instruction, userClass, userId, projectId, submissionCount } = await request.json();

    if (!userId || !projectId) {
      return NextResponse.json({ error: "Missing required fields: userId and projectId" }, { status: 400 });
    }
    if (!allFiles || !instruction) {
      return NextResponse.json({ error: "Missing required fields: allFiles and instruction" }, { status: 400 });
    }
    if (!userClass) {
      return NextResponse.json({ error: "User class information required" }, { status: 400 });
    }

    const normalizedClass = String(userClass).trim().toUpperCase();
    if (!ALLOWED_FEEDBACK_CLASSES.includes(normalizedClass)) {
      return NextResponse.json(
        {
          error: "AI Feedback feature is not available for your class.",
          message: "Fitur AI Feedback tidak tersedia untuk peran atau kelas Anda.",
        },
        { status: 403 }
      );
    }

    const [metricRow, userRow, eqMetricsRow] = await Promise.all([
      prisma.userMetrics.findUnique({
        where: { user_id: userId },
        select: { performance: true },
      }),
      prisma.users.findUnique({
        where: { id: userId },
        select: { performance: true },
      }),
      prisma.eqMetrics.findUnique({
        where: { user_id: userId },
        select: { performance: true },
      }),
    ]);

    const performanceLevel = (
      eqMetricsRow?.performance ||
      metricRow?.performance ||
      userRow?.performance ||
      "MEDIUM"
    ).toUpperCase();

    const prompt = buildPrompt({
      performanceLevel,
      workspaceTitle,
      allFiles,
      instruction,
    });

    const client = getOpenAIClient();
    const primaryModel = "gpt-4o-mini";

    const completion = await client.chat.completions.create({
      model: primaryModel,
      messages: [
        {
          role: "system",
          content: "You are an expert Java programming instructor specializing in Object-Oriented Programming concepts. Always provide structured, educational feedback in Indonesian language with proper markdown formatting.",
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 2000,
      temperature: 0.7,
    });

    const feedbackContent = completion.choices[0]?.message?.content;
    if (!feedbackContent) {
      throw new Error("No response from AI");
    }

    let performanceResult = null;
    try {
      console.log("Calling ML Service for user:", userId);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000); // 4 seconds timeout

      const mlServiceResponse = await fetch(`${process.env.ML_SERVICE_URL}/classify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: userId,
          error_snapshot: instruction,
          submission_count: submissionCount || 1,
          project_id: projectId,
          code_snapshot: { files: allFiles },
        }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (mlServiceResponse.ok) {
        const mlData = await mlServiceResponse.json();
        performanceResult = mlData.performance;
        console.log(`ML Service classified user ${userId} as: ${performanceResult}`);
      } else {
        const errorBody = await mlServiceResponse.text();
        console.error(`ML service returned an error: ${mlServiceResponse.status} ${errorBody}`);
      }
    } catch (mlError) {
      console.error("Critical error calling ML Service:", mlError.message || mlError);
    }

    const [savedFeedback] = await prisma.$transaction([
      prisma.aiAutomatedFeedback.create({
        data: {
          user_id: userId,
          project_id: projectId,
          error_snapshot: instruction,
          code_snapshot: { files: allFiles },
          feedback_content: feedbackContent,
        },
      }),
      ...(performanceResult
        ? [
            prisma.users.update({
              where: { id: userId },
              data: {
                performance: performanceResult.toUpperCase(),
              },
            }),
          ]
        : []),
    ]);

    return NextResponse.json({
      feedback: savedFeedback.feedback_content,
      feedbackId: savedFeedback.id,
      usage: completion.usage,
      userClass: normalizedClass,
      performanceStatus: performanceResult ? "updated" : "not_updated",
      performanceLevelUsed: performanceLevel,
    });
  } catch (error) {
    console.error("Error in /api/ai/feedbacks:", error);
    if (error.code === "insufficient_quota") {
      return NextResponse.json({ error: "OpenAI API quota exceeded. Please check your billing." }, { status: 429 });
    }
    return NextResponse.json({ error: "Failed to process AI feedback", message: error.message }, { status: 500 });
  }
}

