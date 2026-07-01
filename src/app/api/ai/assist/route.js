// src/app/api/ai/assist/route.js (REPLACE EXISTING FILE)
import { NextResponse } from "next/server";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";

const getOpenAIClient = () => {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 15000, // 15 seconds timeout
  });
};

const ALLOWED_ASSIST_CLASSES = ["DS", "DOSEN", "IT"];

export async function POST(request) {
  try {
    const { code, instruction, userClass, userId, projectId } = await request.json();

    // Validasi user ID
    if (!userId) {
      return NextResponse.json({ error: "Missing required field: userId" }, { status: 400 });
    }

    // Validasi user class
    if (!userClass) {
      return NextResponse.json({ error: "User class information required" }, { status: 400 });
    }

    // PEMBATASAN KELAS - IZINKAN DS, DOSEN, DAN IT MENGGUNAKAN AI ASSIST
    const normalizedClass = String(userClass).trim().toUpperCase();

    if (!ALLOWED_ASSIST_CLASSES.includes(normalizedClass)) {
      return NextResponse.json(
        {
          error: "AI Assist feature is not available for your class.",
          message: "Fitur AI Assist tidak tersedia untuk peran atau kelas Anda.",
          userClass: normalizedClass,
          allowedClasses: ALLOWED_ASSIST_CLASSES,
        },
        { status: 403 }
      );
    }

    const usesStructuredPrompt = normalizedClass === "DS" || normalizedClass === "DOSEN";

    // Validasi instruction
    if (!instruction || instruction.trim() === "") {
      return NextResponse.json({ error: "Missing required field: instruction" }, { status: 400 });
    }

    let prompt = "";
    let systemMessage = "";

    if (usesStructuredPrompt) {
      // PROMPTING TERSTRUKTUR UNTUK KELAS DS
      systemMessage =
        "You are an expert Java programming instructor specializing in Object-Oriented Programming concepts. Always provide structured, educational assistance in Indonesian language with proper markdown formatting. Focus on helping students understand programming concepts clearly with practical examples.";

      prompt = `
Anda adalah asisten AI untuk mahasiswa yang sedang belajar Pemrograman dengan bahasa Java.
Berikan bantuan berdasarkan kode dan pertanyaan mahasiswa dengan format markdown yang rapi.

Kode saat ini:
\`\`\`java
${code || "// Tidak ada kode"}
\`\`\`

Pertanyaan/Instruksi mahasiswa: ${instruction}

Struktur jawaban HARUS mengikuti format ini:

## 📋 Analisis Pertanyaan
[Ringkas apa yang diminta mahasiswa]

## 💡 Solusi/Jawaban
[Berikan solusi atau jawaban langsung untuk pertanyaan tersebut]

## 📝 Penjelasan Detail
[Jelaskan secara detail dengan konsep OOP jika relevan:
- **Inheritance** jika berkaitan dengan pewarisan
- **Encapsulation** jika berkaitan dengan enkapsulasi  
- **Abstraction** jika berkaitan dengan abstraksi
- **Polymorphism** jika berkaitan dengan polimorfisme]

## 🔧 Contoh Implementasi
[Jika diperlukan, berikan contoh kode Java yang benar dengan format \`\`\`java]

## 🎯 Tips & Best Practices
[Berikan saran pengembangan atau hal yang perlu diperhatikan]

### 📚 Referensi Belajar:
- Encapsulation → https://www.geeksforgeeks.org/encapsulation-in-java/
- Inheritance → https://www.w3schools.com/java/java_inheritance.asp
- Abstraction → https://www.tutorialspoint.com/java/java_abstraction.htm
- Polymorphism → https://www.geeksforgeeks.org/polymorphism-in-java/

*Pilih referensi sesuai dengan topik yang dibahas.*
`;
    } else if (normalizedClass === "IT") {
      // DEFAULT OPENAI UNTUK KELAS IT
      systemMessage = "You are a helpful Java programming assistant. Provide clear and concise help with Java programming questions and code issues in Indonesian language.";

      prompt = `
Saya sedang belajar Java dan butuh bantuan dengan kode berikut:

Kode saat ini:
\`\`\`java
${code || "// Tidak ada kode"}
\`\`\`

Pertanyaan: ${instruction}

Mohon berikan bantuan yang jelas dan mudah dipahami.
`;
    }

    const client = getOpenAIClient();
    const primaryModel = "gpt-4o-mini";

    const completion = await client.chat.completions.create({
      model: primaryModel,
      messages: [
        {
          role: "system",
          content: systemMessage,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 2000,
      temperature: 0.7,
    });

    const assistResponse = completion.choices[0]?.message?.content;

    if (!assistResponse) {
      throw new Error("No response from AI");
    }

    // Simpan AI Assist ke database (optional)
    let savedAssist = null;
    if (projectId) {
      try {
        savedAssist = await prisma.aiAssist.create({
          data: {
            user_id: userId,
            project_id: projectId,
            code_snapshot: code || "",
            instruction: instruction,
            response_content: assistResponse,
          },
        });
      } catch (dbError) {
        console.error("Failed to save AI assist to database:", dbError);
        // Lanjut tanpa error jika database save gagal
      }
    }

    return NextResponse.json({
      response: assistResponse,
      assistId: savedAssist?.id || null,
      usage: completion.usage,
      userClass: normalizedClass,
      promptType: usesStructuredPrompt ? "structured" : "default",
    });
  } catch (error) {
    console.error("AI Assist API Error:", error);

    if (error.code === "insufficient_quota") {
      return NextResponse.json(
        {
          error: "OpenAI API quota exceeded. Please check your billing.",
          message: "Kuota API OpenAI habis. Silakan hubungi administrator.",
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to get AI assistance",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

