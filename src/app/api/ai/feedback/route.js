// src/app/api/ai/feedback/route.js
import { NextResponse } from "next/server";

const BACKEND_URL = "http://127.0.0.1:8000/ai-chat";

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      type,
      code,
      errorMessage,
      cursorLine,
      question,
      filename,
      history = [],
      language: reqLanguage,
      userClass,
      userLevel,
      image,
      images,
    } = body;

    if (!type) {
      return NextResponse.json(
        { error: "Missing required field: type" },
        { status: 400 }
      );
    }

    // Detect language from filename if provided, otherwise fallback to reqLanguage or java
    let language = reqLanguage || "java";
    if (filename) {
      const ext = filename.split('.').pop()?.toLowerCase();
      if (ext === 'py') language = "python";
      else if (ext === 'js' || ext === 'jsx') language = "javascript";
      else if (ext === 'ts' || ext === 'tsx') language = "typescript";
      else if (ext === 'java') language = "java";
      else if (ext === 'c') language = "c";
      else if (ext === 'cpp') language = "cpp";
    }

    let prompt = "";

    // Konteks Siswa (Konsep MCP: Menyediakan informasi latar belakang agar AI lebih cerdas)
    const contextPrefix = `
KONTEKS SISTEMA (MCP-Inspired):
- Siswa Kelas: ${userClass || "Umum"}
- Level Kemampuan: ${userLevel || "Pemula (SMK)"}
- Riwayat Chat: ${history.length > 0 ? "Ada (Gunakan informasi dari pesan sebelumnya jika relevan)" : "Baru"}
- Tujuan: Membimbing siswa secara scaffolding (memberi petunjuk, bukan langsung jawaban jadi kecuali diminta).
---
`;

    // =========================
    // ERROR FEEDBACK
    // =========================
    if (type === "error") {
      prompt = `
Kamu adalah tutor pemrograman ${language}.
Jelaskan error berikut dengan bahasa Indonesia, singkat tapi jelas.

Error:
${errorMessage || "Unknown error"}

Kode:
${code || "// tidak ada kode"}

Jawab:
1. Penyebab error
2. Cara memperbaiki
3. Contoh perbaikan (WAJIB berikan KODE LENGKAP satu file utuh dari awal sampai akhir yang sudah diperbaiki, agar mahasiswa bisa langsung menerapkannya tanpa menghilangkan bagian kode lainnya).
`;
    }

    else if (type === "inline") {
      prompt = `
Kamu adalah LINTER SINTAKS untuk bahasa ${language}.
Tugasmu: Analisis kode berikut baris-demi-baris dengan sangat cermat, temukan kesalahan sintaksis, salah ketik keyword, dan tanda baca yang hilang atau salah posisi.

CONTOH DETEKSI:
- Typo keyword: 'privat' -> 'private', 'pubic' -> 'public', 'statik' -> 'static', 'Sistem' -> 'System', dll.
- Kurang tanda titik koma (;) di akhir pernyataan.
- Kurang tanda kurung tutup ')' atau buka '(' di pemanggilan method atau ekspresi.
- Kurang atau kelebihan tanda kurung kurawal '{' atau '}' pembuka/penutup block.
- Kesalahan penulisan string (misalnya tanda kutip ganda tidak ditutup atau ada titik koma nyasar di dalam kurung).

ATURAN KETAT:
1. HANYA kembalikan JSON array. JANGAN ADA TEKS LAIN (tanpa \`\`\`json atau penjelasan markdown lainnya).
2. Jika ada typo atau error, temukan dan beri pesan error.
3. Gunakan nomor baris yang paling TEPAT (tunjuk baris tempat kesalahan itu terjadi).
4. MAKSIMAL 1 error per baris. Jangan duplikat pesan untuk baris yang sama.
5. Pesan error HARUS sangat spesifik, jelas, dan akurat dalam bahasa Indonesia sesuai jenis kesalahan aslinya. JANGAN menggeneralisasi semua error sebagai "kurang titik koma"!
   Contoh pesan yang akurat:
   - "Kurang tanda titik koma (;) di akhir baris"
   - "Kurang tanda kurung tutup ')'"
   - "Kurang tanda kurung kurawal tutup '}'"
   - "Salah ketik: kata kunci 'pubic' seharusnya ditulis 'public'"
   - "Kelebihan tanda titik koma (;) di dalam tanda kurung"
   - "Tanda kutip ganda (\") untuk String belum ditutup"

KODE:
${code}

FORMAT RESPONS (WAJIB):
[{"line": nomor, "message": "pesan"}]
`;
    }

    // =========================
    // OUTPUT ERROR
    // =========================
    else if (type === "output") {
      prompt = `
Saya mendapat error berikut pada bahasa ${language}:

${errorMessage}

Kode:
${code}

Jelaskan penyebab dan cara memperbaikinya dengan singkat dalam bahasa Indonesia.
`;
    }

    // =========================
    // AGENTIC AUTO-FIX
    // =========================
    else if (type === "fix") {
      prompt = `
Kamu adalah Agent AI untuk bahasa ${language}.
Kode ini mengalami error berikut:
${errorMessage}

Kode saat ini:
${code}

Tugasmu adalah MEMPERBAIKI KODE tersebut agar bisa berjalan tanpa error.
ATURAN KETAT:
1. Kembalikan HANYA KODE YANG SUDAH DIPERBAIKI.
2. JANGAN sertakan penjelasan apapun.
3. JANGAN gunakan block markdown (seperti \`\`\`java atau \`\`\`), cukup langsung kodenya saja secara raw text.
4. JANGAN potong kodenya, kembalikan kodenya utuh dari awal sampai akhir.
`;
    }

    // =========================
    // CHAT
    // =========================
    else if (type === "chat") {
      if (!question) {
        return NextResponse.json(
          { error: "Missing required field: question" },
          { status: 400 }
        );
      }

      prompt = `
${contextPrefix}
Kamu adalah tutor ${language} yang ramah dan suportif. 
Gunakan riwayat percakapan di bawah ini untuk memahami konteks pertanyaan sebelumnya.

RIWAYAT PERCAKAPAN:
${history.map(h => `${h.role === 'user' ? 'Siswa' : 'Asisten'}: ${h.content}`).join('\n')}

PERTANYAAN BARU DARI SISWA:
${question}

KODE SAAT INI:
${code || "tidak ada"}

POSISI KURSOR SISWA:
Baris ${cursorLine || "Tidak diketahui"} (Gunakan ini sebagai referensi jika siswa bertanya tentang baris tertentu).

Jawablah dengan jelas, beri semangat, dan sesuaikan bahasa untuk tingkat ${userLevel || "SMK"}.
Edukasi siswa mengapa baris tersebut salah dan bagaimana logika yang benar.
`;
    }

    else {
      return NextResponse.json(
        { error: "Invalid type" },
        { status: 400 }
      );
    }

    // =========================
    // CALL BACKEND (FastAPI)
    // =========================
    const aiRes = await fetch(BACKEND_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ 
        message: prompt,
        image: image || null,
        images: images || null
      }),
    });

    const aiData = await aiRes.json();

    if (!aiData.reply) {
      throw new Error("No response from AI backend");
    }

    return NextResponse.json({
      response: aiData.reply,
      type,
    });

  } catch (error) {
    console.error("AI Feedback API Error:", error);

    return NextResponse.json(
      {
        error: "Failed to get AI feedback",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

