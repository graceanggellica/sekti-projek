// src/app/api/xapi/route.ts

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { saveXapiStatements, XapiValidationError } from "@/lib/xapiRepo";
import type { XapiStatement } from "@/lib/xapi-helpers";

// Fungsi OPTIONS tetap sama
export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: { Allow: "POST" } });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { statements } = body as { statements?: unknown };

    if (!Array.isArray(statements) || statements.length === 0) {
      return NextResponse.json({ error: "Field statements harus berupa array berisi data" }, { status: 400 });
    }

    // sessionId dari body tidak lagi menjadi prioritas utama,
    // karena sudah dimasukkan dalam context.extensions oleh client.
    // Fungsi `saveXapiStatements` akan mengekstraknya dari sana.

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

