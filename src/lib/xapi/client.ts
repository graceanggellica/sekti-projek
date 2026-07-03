// src/lib/xapi/client.ts

// ⚠️ xAPI DINONAKTIFKAN TOTAL — fungsi ini adalah no-op.
// Tidak ada network request yang dikirim ke /api/xapi dari manapun.
// Untuk mengaktifkan kembali: restore file ini dari git
// (git checkout src/lib/xapi/client.ts)

import type { XapiStatement } from "@/lib/xapi-helpers";

/**
 * Mengirim statement xAPI ke server.
 * ⚠️ Saat ini DINONAKTIFKAN — tidak melakukan apa-apa.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function sendXapiStatement(_statements: Omit<XapiStatement, "id" | "timestamp"> | Omit<XapiStatement, "id" | "timestamp">[]) {
  // no-op: xAPI dinonaktifkan sementara untuk mengurangi egress Supabase
  return;
}

