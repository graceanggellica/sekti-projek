// src/lib/xapi/server.ts

import { prisma } from "@/lib/prisma";
import { saveXapiStatements } from "@/lib/xapiRepo"; // Kita gunakan ulang repo yang sudah ada
import type { XapiStatement, XapiActor } from "@/lib/xapi-helpers";
import * as statements from "@/lib/xapi/statements";

/**
 * Mengirim statement xAPI dari lingkungan server (API Route, Server Action).
 * Langsung menyimpan ke database.
 * @param statement - Objek statement xAPI (tanpa id, timestamp, dan actor).
 * @param actor - Objek Aktor yang melakukan aksi.
 * @param sessionId - ID Sesi terkait.
 */
async function sendStatement(statement: Omit<XapiStatement, "id" | "timestamp" | "actor">, actor: XapiActor, sessionId?: string) {
  try {
    const fullStatement: XapiStatement = {
      ...statement,
      actor,
      timestamp: new Date().toISOString(),
    };
    await saveXapiStatements([fullStatement], sessionId);
  } catch (error) {
    console.error("xAPI Server Error:", error);
  }
}

// --- Kumpulan fungsi pelacakan sisi server ---

export async function trackQuizAttemptedOnServer(actor: XapiActor, quizId: string, quizName: string, attemptId: string, sessionId?: string) {
  const statement = statements.quizAttemptedStatement(actor, quizId, quizName, attemptId, sessionId);
  await sendStatement(statement, actor, sessionId);
}

// Tambahkan fungsi server-side tracking lainnya di sini

