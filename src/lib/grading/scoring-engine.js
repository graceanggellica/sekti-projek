import { prisma } from "@/lib/prisma";
import OpenAI from "openai";

let openai;
function getOpenAIClient() {
  if (!openai) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 15000, // 15 seconds timeout
    });
  }
  return openai;
}

const GLOT_API_URL = process.env.GLOT_API_URL || "https://compile.sekti.web.id/run";
const GLOT_ACCESS_TOKEN = process.env.GLOT_ACCESS_TOKEN || "tokensaya";

/**
 * Melakukan penilaian otomatis pada submission coding task.
 * Komponen Penilaian:
 * 1. Correctness (5 poin) - Berdasarkan Test Cases
 * 2. Logic (3 poin) - Berdasarkan analisis AI / Perbandingan Output
 * 3. Structure (2 poin) - Berdasarkan analisis struktur kode oleh AI
 */
export async function gradeSubmission(submissionId) {
  try {
    // 1. Ambil data submission, soal, dan proyek
    const submission = await prisma.codingTaskSubmission.findUnique({
      where: { id: submissionId },
      include: {
        question: true,
        project: {
          include: {
            workspaces: true
          }
        },
        user: {
          include: {
            mahasiswa: true
          }
        }
      }
    });

    if (!submission) {
      throw new Error("Submission not found");
    }

    const { question, project, user } = submission;
    
    // Siapkan file kode
    const files = [];
    project.workspaces.forEach(w => {
      let contentObj = { files: {} };
      try {
        contentObj = typeof w.code_content === 'string'
          ? JSON.parse(w.code_content)
          : (w.code_content || { files: {} });
      } catch (e) {
        console.error("Gagal parse code_content:", e);
      }
      
      const fileNames = Object.keys(contentObj.files || {});
      if (fileNames.length > 0) {
        fileNames.forEach(fileName => {
          files.push({
            name: fileName,
            content: contentObj.files[fileName] || ""
          });
        });
      } else {
        // Fallback jika tidak berupa JSON terstruktur
        files.push({
          name: w.title.endsWith(".java") ? w.title : `${w.title}.java`,
          content: w.code_content || ""
        });
      }
    });

    if (files.length === 0) {
      throw new Error("No code files found in the project");
    }

    const testCases = (question.test_cases || []);
    
    // ==========================================
    // 1. PENILAIAN CORRECTNESS (5 POIN)
    // ==========================================
    let correctnessScore = 0;
    let passedCount = 0;
    let partialCount = 0;
    let anyOutputCount = 0;

    if (testCases.length > 0) {
      console.log(`Running ${testCases.length} test cases for submission ${submissionId}`);
      for (const tc of testCases) {
        const result = await runTestCase(files, tc);
        if (result.passed === true) {
          passedCount++;
        } else if (result.passed === "partial") {
          partialCount++;
        }
        
        if (result.hasOutput) {
          anyOutputCount++;
        }
      }
      
      // Hitung skor:
      // - Lulus sempurna: 5 poin per test case (proporsional)
      // - Lulus sebagian (partial): 3 poin per test case
      // - Tidak lulus tapi ada output: minimal dapat 1 poin (grace score) jika semua test case menghasilkan output
      
      const perfectScore = (passedCount / testCases.length) * 5;
      const partialScore = (partialCount / testCases.length) * 3;
      
      correctnessScore = perfectScore + partialScore;
      
      // Jika skor masih sangat rendah tapi ada output, beri skor minimal lebih tinggi (permintaan user)
      if (correctnessScore < 2 && anyOutputCount > 0) {
        correctnessScore = (anyOutputCount / testCases.length) * 3.5; // Beri sekitar 3.5 poin jika ada output (lebih adil)
      }
      
      correctnessScore = Math.min(5, correctnessScore);
    } else {
      // Jika tidak ada test case, beri poin penuh sementara
      correctnessScore = 5; 
    }

    // ==========================================
    // 2. LOGIC (3 POIN) & 3. STRUCTURE (2 POIN)
    // ==========================================
    console.log(`Evaluating Logic & Structure with AI for submission ${submissionId}`);
    const aiEvaluation = await evaluateWithAI(files, question, user.mahasiswa?.className || "IT");
    
    const logicScore = Math.min(3, aiEvaluation.logicScore || 0);
    const structureScore = Math.min(2, aiEvaluation.structureScore || 0);
    const aiFeedback = aiEvaluation.feedback;

    // Total skor maksimal 10 per soal
    let totalScorePerQuestion = correctnessScore + logicScore + structureScore;

    // INTELLIGENT ADJUSTMENT: 
    // Jika AI bilang logika sangat baik (>= 2/3) tapi automated test rendah (< 5) 
    // dan ada output, kemungkinan besar masalahnya adalah kunci jawaban yang terlalu kaku 
    // (misal: perbedaan nama atau tanda baca). Kita bantu koreksi nilainya.
    if (logicScore >= 2 && correctnessScore < 5 && anyOutputCount > 0) {
      console.log(`Adjusting correctness score for submission ${submissionId} based on perfect AI logic evaluation`);
      // Naikkan ke maksimal 5.0 jika logika benar
      correctnessScore = Math.max(correctnessScore, 5.0);
      totalScorePerQuestion = correctnessScore + logicScore + structureScore;
    }
    
    // Update data ke database
    const updatedSubmission = await prisma.codingTaskSubmission.update({
      where: { id: submissionId },
      data: {
        score_correctness: correctnessScore,
        score_logic: logicScore,
        score_structure: structureScore,
        grade: Math.round(totalScorePerQuestion), // Skala 0-10 (Total poin maksimal 10)
        feedback: aiFeedback,
        status: "GRADED",
        graded_at: new Date()
      }
    });

    return updatedSubmission;

  } catch (error) {
    console.error("Scoring Engine Error:", error);
    // Simpan error ke feedback jika gagal total
    await prisma.codingTaskSubmission.update({
      where: { id: submissionId },
      data: {
        status: "SUBMITTED",
        feedback: `Terjadi kesalahan saat penilaian otomatis: ${error.message}`
      }
    }).catch(console.error);
    
    throw error;
  }
}

/**
 * Menjalankan test case tunggal menggunakan Glot API
 */
async function runTestCase(files, testCase) {
  try {
    const glotRequest = {
      image: "glot/java:latest",
      payload: {
        language: "java",
        files: files,
        stdin: testCase.input || ""
      }
    };

    const response = await fetch(GLOT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Access-Token": GLOT_ACCESS_TOKEN,
      },
      body: JSON.stringify(glotRequest),
    });

    if (!response.ok) return false;

    const data = await response.json();
    const stdout = (data.stdout || "").trim();
    const stderr = (data.stderr || "").trim();
    const expected = (testCase.expected || "").trim();

    // Jika ada error kompilasi/runtime, otomatis gagal
    if (stderr && !stdout) return { passed: false, hasOutput: false, error: true };

    // Normalisasi: hapus carriage return, trim setiap baris, hapus baris kosong di akhir
    const normalize = (s) => 
      s.replace(/\r\n/g, "\n")
       .split("\n")
       .map(line => line.trimEnd())
       .filter((line, i, arr) => line !== "" || i < arr.findLastIndex(l => l !== ""))
       .join("\n")
       .trim();

    const normalizedStdout = normalize(stdout);
    const normalizedExpected = normalize(expected);

    // 1. Cek Exact Match (setelah normalisasi)
    if (normalizedStdout === normalizedExpected) {
      return { passed: true, hasOutput: true };
    }

    // 2. Cek Partial Match (jika output mengandung apa yang diharapkan, atau sebaliknya)
    // Ini membantu untuk soal yang outputnya panjang atau ada tambahan teks dekoratif
    if (normalizedStdout && normalizedExpected && 
       (normalizedStdout.includes(normalizedExpected) || normalizedExpected.includes(normalizedStdout))) {
      return { passed: "partial", hasOutput: true };
    }

    return { passed: false, hasOutput: stdout.length > 0 };
  } catch (err) {
    console.error("Glot execution error during grading:", err);
    return { passed: false, hasOutput: false, error: true };
  }
}

/**
 * Melakukan evaluasi kualitatif menggunakan OpenAI
 */
async function evaluateWithAI(files, question, className) {
  const codeContent = files.map(f => `--- File: ${f.name} ---\n${f.content}`).join("\n\n");
  
  const systemPrompt = `Anda adalah instruktur pemrograman Java yang ahli. Tugas Anda adalah menilai submisi mahasiswa berdasarkan instruksi soal.
Jawab hanya dalam format JSON dengan struktur: 
{
  "logicScore": number (0-3),
  "structureScore": number (0-2),
  "feedback": "string (Penjelasan detail dalam Bahasa Indonesia)"
}`;

  const userPrompt = `
Konteks Kelas: ${className}
Judul Soal: ${question.title}
Instruksi Soal:
${question.instructions}

Jawaban Referensi (Dosen):
${question.reference_code || "Tidak tersedia"}

Output yang Diharapkan (Dosen):
${question.expected_output || "Tidak tersedia"}

Kode Mahasiswa:
${codeContent}

Penilaian:
1. Logic (Maks 3): Evaluasi apakah algoritma dan logika OOP sudah benar. Bandingkan dengan Jawaban Referensi jika tersedia.
2. Structure (Maks 2): Evaluasi kerapihan, penamaan variabel, dan struktur kode.
Sertakan umpan balik konstruktif dalam Bahasa Indonesia.
`;

  try {
    const client = getOpenAIClient();
    const primaryModel = "gpt-4o-mini";
    const fallbackModel = "gpt-4o-mini";

    let completion;
    
    try {
      completion = await client.chat.completions.create({
        model: primaryModel,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.2
      });
    } catch (firstError) {
      console.warn(`Primary AI model (${primaryModel}) failed, trying fallback ${fallbackModel}...`, firstError.message);
      completion = await client.chat.completions.create({
        model: fallbackModel,
        messages: [
          { role: "system", content: systemPrompt + " (PASTIKAN HANYA MENGEMBALIKAN JSON)" },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.2
      });
    }

    const content = completion.choices[0].message.content;
    return JSON.parse(content);
  } catch (err) {
    console.error("AI Grading Final Error:", {
      message: err.message,
      code: err.code,
      type: err.type
    });
    
    let userFeedback = "Gagal mendapatkan penilaian AI otomatis.";
    if (err.code === "insufficient_quota") {
      userFeedback = "Kuota API OpenAI habis. Mohon hubungi administrator.";
    } else if (err.message.includes("api_key")) {
      userFeedback = "API Key OpenAI tidak valid atau belum dikonfigurasi.";
    } else {
      userFeedback = `Gagal penilaian AI: ${err.message}`;
    }

    return {
      logicScore: 0,
      structureScore: 0,
      feedback: userFeedback
    };
  }
}

