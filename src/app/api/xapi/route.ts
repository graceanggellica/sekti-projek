// src/app/api/xapi/route.ts

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// ⚠️  xAPI DINONAKTIFKAN sementara untuk mengurangi egress Supabase.
// Untuk mengaktifkan kembali: uncomment import di bawah, dan ganti isi POST
// dengan kode yang ada di komentar blok "KODE ASLI" di bawah ini.
//
// import { saveXapiStatements, XapiValidationError } from "@/lib/xapiRepo";
// import type { XapiStatement } from "@/lib/xapi-helpers";

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: { Allow: "POST" } });
}

export async function POST(req: NextRequest) {
  // xAPI dinonaktifkan — langsung return ok tanpa menyimpan ke database
  // agar tidak membebani egress Supabase
  try {
    const body = await req.json();
    const { statements } = body as { statements?: unknown };
    const count = Array.isArray(statements) ? statements.length : 0;
    return NextResponse.json({ ok: true, count, ids: [], disabled: true });
  } catch {
    return NextResponse.json({ ok: true, count: 0, ids: [], disabled: true });
  }
}

/* ─────────────────────────────────────────────────────────────────
   KODE ASLI (simpan untuk diaktifkan kembali nanti):

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { statements } = body as { statements?: unknown };

    if (!Array.isArray(statements) || statements.length === 0) {
      return NextResponse.json({ error: "Field statements harus berupa array berisi data" }, { status: 400 });
    }

    const savedIds = await saveXapiStatements(statements as XapiStatement[]);
    return NextResponse.json({ ok: true, count: savedIds.length, ids: savedIds });
  } catch (error) {
    if (error instanceof XapiValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Body tidak dapat di-parse sebagai JSON" }, { status: 400 });
    }
    console.error("xAPI POST error:", error);
    const detail = process.env.NODE_ENV !== "production" && error instanceof Error ? error.message : undefined;
    return NextResponse.json(detail ? { error: "Terjadi kesalahan pada server", detail } : { error: "Terjadi kesalahan pada server" }, { status: 500 });
  }
}
───────────────────────────────────────────────────────────────── */

