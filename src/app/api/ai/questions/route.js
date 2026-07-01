// src/app/api/ai/questions/route.js (NEW FILE - untuk pertanyaan manual)
import { NextResponse } from "next/server";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";

const getOpenAIClient = () => {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 15000, // 15 seconds timeout
  });
};

export async function POST(request) {
  try {
    const { studentQuestion, userClass, userId, projectId } = await request.json();

    if (!userId) {
      return NextResponse.json({ error: "Missing required field: userId" }, { status: 400 });
    }

    if (!userClass) {
      return NextResponse.json({ error: "User class information required" }, { status: 400 });
    }

    // PEMBATASAN KELAS - HANYA DS YANG BISA MENGGUNAKAN AI QUESTIONS
    if (userClass !== "DS") {
      return NextResponse.json(
        {
          error: "AI Question feature is not available for your class.",
          message: "Fitur AI Question tidak tersedia untuk kelas Anda.",
          userClass: userClass,
          allowedClass: "DS",
        },
        { status: 403 }
      );
    }

    if (!studentQuestion || studentQuestion.trim() === "") {
      return NextResponse.json({ error: "Missing required field: studentQuestion" }, { status: 400 });
    }

    const prompt = `
Anda adalah asisten AI untuk mahasiswa yang sedang belajar Pemrograman dengan bahasa Java.
Tugas Anda:
1. Identifikasi kategori pertanyaan mahasiswa (Error/Kode, Konsep OOP, Implementasi, Perbandingan).
2. Jawablah pertanyaan dengan struktur berikut:

## 1. Kategori Pertanyaan
[Tentukan apakah ini Error/Kode, Konsep OOP, Implementasi, atau Perbandingan]

## 2. Inti Pertanyaan
[Ringkas pertanyaan mahasiswa dalam 1-2 kalimat]

## 3. Jawaban Inti
[Jawaban singkat dan langsung untuk pertanyaan tersebut]

## 4. Penjelasan Lengkap
[Penjelasan detail dengan contoh kode Java jika diperlukan. Gunakan format \`\`\`java untuk kode.]
- Sertakan konsep OOP yang relevan:
  * **Inheritance** jika berkaitan dengan pewarisan
  * **Encapsulation** jika berkaitan dengan enkapsulasi
  * **Abstraction** jika berkaitan dengan abstraksi
  * **Polymorphism** jika berkaitan dengan polimorfisme

## 5. Langkah Lanjutan untuk Mahasiswa
- **Langkah 1:** [Apa yang harus dipelajari/dipraktikkan selanjutnya]
- **Langkah 2:** [Konsep atau topik terkait yang perlu dipahami]
- **Langkah 3:** [Saran latihan atau implementasi]

### Referensi Belajar:
- Encapsulation → https://www.geeksforgeeks.org/encapsulation-in-java/
- Inheritance → https://www.w3schools.com/java/java_inheritance.asp
- Abstraction → https://www.tutorialspoint.com/java/java_abstraction.htm
- Polymorphism → https://www.geeksforgeeks.org/polymorphism-in-java/

*Pilih referensi sesuai dengan topik yang dibahas.*

Pertanyaan mahasiswa: 
"""${studentQuestion}"""
`;

    const client = getOpenAIClient();
    const primaryModel = "gpt-4o-mini";

    const completion = await client.chat.completions.create({
      model: primaryModel,
      messages: [
        {
          role: "system",
          content: "You are an expert Java programming instructor specializing in Object-Oriented Programming concepts. Always provide structured, educational answers in Indonesian language with proper markdown formatting. Focus on helping students understand concepts clearly with practical examples.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 2000,
      temperature: 0.7,
    });

    const answerContent = completion.choices[0]?.message?.content;

    if (!answerContent) {
      throw new Error("No response from AI");
    }

    // Optional: Save to database jika mau disimpan
    let savedAnswer = null;
    if (projectId) {
      try {
        savedAnswer = await prisma.aiQuestionAnswer.create({
          data: {
            user_id: userId,
            project_id: projectId,
            question: studentQuestion,
            answer_content: answerContent,
          },
        });
      } catch (dbError) {
        console.error("Failed to save question to database:", dbError);
        // Lanjut tanpa error jika database save gagal
      }
    }

    return NextResponse.json({
      answer: answerContent,
      answerId: savedAnswer?.id || null,
      usage: completion.usage,
      userClass: userClass,
    });
  } catch (error) {
    console.error("AI Question API Error:", error);
    
    if (error.code === "insufficient_quota") {
      return NextResponse.json(
        { 
          error: "OpenAI API quota exceeded. Please check your billing.",
          message: "Kuota API OpenAI habis. Silakan hubungi administrator."
        }, 
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to get AI answer",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

