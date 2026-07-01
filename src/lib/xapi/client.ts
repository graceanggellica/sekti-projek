// src/lib/xapi/client.ts

import type { XapiStatement } from "@/lib/xapi-helpers";

/**
 * Mengirim satu atau lebih statement xAPI ke server dari sisi klien.
 * Didesain untuk fire-and-forget.
 */
export function sendXapiStatement(statements: Omit<XapiStatement, "id" | "timestamp"> | Omit<XapiStatement, "id" | "timestamp">[]) {
  const statementArray = Array.isArray(statements) ? statements : [statements];
  if (statementArray.length === 0) return;

  const payload = JSON.stringify({ statements: statementArray });

  // 1. Coba gunakan navigator.sendBeacon jika tersedia (lebih stabil untuk fire-and-forget)
  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    try {
      const blob = new Blob([payload], { type: "application/json" });
      const success = navigator.sendBeacon("/api/xapi", blob);
      if (success) return;
    } catch (e) {
      // Beacon gagal, lanjut ke fetch
    }
  }

  // 2. Fallback ke fetch dengan penanganan error yang sangat agresif agar tidak muncul overlay
  try {
    fetch("/api/xapi", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: payload,
      // keepalive: true ditiadakan karena sering menyebabkan TypeError budget di beberapa browser
    }).catch(() => {
      // Abaikan semua error asinkron (jaringan, dll)
    });
  } catch (error) {
    // Abaikan semua error sinkron
  }
}

