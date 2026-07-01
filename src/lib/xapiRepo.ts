// src/lib/xapiRepo.ts

import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { XapiStatement } from "@/lib/xapi-helpers";
import { LOCAL_TIMESTAMP_EXTENSION, SESSION_ID_EXTENSION } from "@/lib/xapi-constants";

/**
 * Error khusus untuk validasi payload xAPI.
 */
export class XapiValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "XapiValidationError";
  }
}

/**
 * Alias tipe JSON yang aman untuk Prisma:
 * - Prisma.InputJsonValue  -> nilai JSON biasa
 * - Prisma.NullTypes.JsonNull -> JSON `null` (nilai JSON-nya null)
 * - Prisma.NullTypes.DbNull   -> SQL NULL (kolomnya NULL)
 */
type Jsonish = Prisma.InputJsonValue | Prisma.NullTypes.JsonNull | Prisma.NullTypes.DbNull;

/**
 * Struktur statement hasil normalisasi sebelum disimpan.
 */
type NormalizedStatement = {
  id: string;
  verbId: string;
  verbDisplay: Jsonish;
  objectId: string;
  objectType: string;
  activityType: string | null;
  activityDisplay: Jsonish;
  userId: string | null;
  sessionId?: string;
  timestamp: Date;
  localTimestamp: string | null;
  result: Jsonish;
  context: Jsonish;
  raw: Jsonish;
};

/**
 * Helper: konversi nilai unknown ke tipe JSON Prisma yang aman.
 * - undefined  -> DbNull (kolom SQL akan NULL)
 * - null       -> JsonNull (nilai JSON = null)
 * - lainnya    -> InputJsonValue (JSON valid)
 */
function asJson(value: unknown): Jsonish {
  if (value === undefined) return Prisma.DbNull;
  if (value === null) return Prisma.JsonNull;
  return value as Prisma.InputJsonValue;
}

/**
 * Validasi sederhana untuk UUID v4 (lowercase/uppercase diizinkan),
 * menerima juga format "urn:uuid:<uuid>" dan mengembalikan <uuid> lowercase.
 */
const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

function normalizeSessionUuid(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const withoutPrefix = trimmed.toLowerCase().startsWith("urn:uuid:") ? trimmed.slice(9) : trimmed;
  const candidate = withoutPrefix.trim();
  if (!uuidRegex.test(candidate)) return undefined;
  return candidate.toLowerCase();
}

/**
 * Membersihkan dan memvalidasi satu statement xAPI, siap untuk disimpan ke DB.
 */
function normalizeStatement(statement: XapiStatement, index: number, fallbackSessionId?: string): NormalizedStatement {
  if (!statement || typeof statement !== "object") {
    throw new XapiValidationError(`Statement at index ${index} harus berupa objek`);
  }

  // Id statement (gunakan yang dikirim klien bila ada; jika tidak, generate)
  const id = typeof statement.id === "string" && statement.id.trim().length > 0 ? statement.id.trim() : randomUUID();

  // Verb wajib punya id
  const verbId = statement?.verb?.id?.trim();
  if (!verbId) {
    throw new XapiValidationError(`Statement ${id} belum memiliki verb.id`);
  }

  // Object wajib punya id
  const objectId = statement?.object?.id?.trim();
  if (!objectId) {
    throw new XapiValidationError(`Statement ${id} belum memiliki object.id`);
  }

  // Timestamp: pakai dari klien jika valid, jika tidak pakai waktu server
  let timestamp = statement.timestamp ? new Date(statement.timestamp) : new Date();
  if (isNaN(timestamp.getTime())) {
    console.warn(`Invalid timestamp received for statement ${id}. Falling back to server time.`);
    timestamp = new Date();
  }

  // UserId dari actor.account.name (jika ada)
  const actor = (statement.actor as Record<string, any>) ?? {};
  const userId = typeof actor?.account?.name === "string" && actor.account.name.trim().length > 0 ? actor.account.name.trim() : null;

  // Ambil extension context (session id, local timestamp)
  const contextExtensions = (statement.context?.extensions as Record<string, any>) ?? {};
  const contextSessionRaw = contextExtensions[SESSION_ID_EXTENSION];
  const contextSessionId = typeof contextSessionRaw === "string" && contextSessionRaw.trim().length > 0 ? contextSessionRaw.trim() : undefined;

  const localTimestampRaw = contextExtensions[LOCAL_TIMESTAMP_EXTENSION];
  const localTimestamp = typeof localTimestampRaw === "string" && localTimestampRaw.trim().length > 0 ? localTimestampRaw.trim() : null;

  // Tentukan session id final (prioritaskan param fungsinya, lalu dari context)
  const sessionIdRaw = fallbackSessionId ?? contextSessionId;
  const sessionUuid = normalizeSessionUuid(sessionIdRaw);

  // Display verb (map bahasa) disimpan sebagai JSON
  const verbDisplay = statement.verb?.display ? asJson(statement.verb.display) : Prisma.DbNull;

  // Activity: type + display (name) dari object.definition
  const activityDefinition = statement.object?.definition ?? {};
  const activityType = typeof activityDefinition?.type === "string" && activityDefinition.type.trim().length > 0 ? activityDefinition.type.trim() : null;
  const activityDisplay = activityDefinition?.name ? asJson(activityDefinition.name) : Prisma.DbNull;

  // result & context sebagai JSON
  const result = statement.result !== undefined ? asJson(statement.result) : Prisma.DbNull;
  const context = statement.context !== undefined ? asJson(statement.context) : Prisma.DbNull;

  // Raw disimpan sebagai JSON utuh, namun kita pastikan id & timestamp konsisten
  const rawClone: XapiStatement = JSON.parse(JSON.stringify(statement));
  rawClone.id = id;
  rawClone.timestamp = timestamp.toISOString();
  const raw = asJson(rawClone);

  return {
    id,
    verbId,
    verbDisplay,
    objectId,
    objectType: statement.object.objectType ?? "Activity",
    activityType,
    activityDisplay,
    userId,
    sessionId: sessionUuid,
    timestamp,
    localTimestamp,
    result,
    context,
    raw,
  };
}

/**
 * Menyimpan batch statement xAPI ke database.
 * - Upsert verb (id, display)
 * - Upsert activity (id, type, display)
 * - Upsert xapiStatement (id unik)
 * - Validasi referensi users dan session jika ada
 */
export async function saveXapiStatements(statements: XapiStatement[], sessionId?: string): Promise<string[]> {
  if (!Array.isArray(statements) || statements.length === 0) {
    throw new XapiValidationError("Payload statements harus berupa array dan tidak boleh kosong");
  }

  const normalizedSessionId = typeof sessionId === "string" && sessionId.trim().length > 0 ? sessionId.trim() : undefined;
  const normalized = statements.map((statement, index) => normalizeStatement(statement, index, normalizedSessionId));

  await prisma.$transaction(async (tx) => {
    for (const stmt of normalized) {
      // Validasi referensi user (jika tidak ada di DB, set null)
      let userRef: string | null = null;
      if (stmt.userId) {
        const user = await tx.users.findUnique({
          where: { id: stmt.userId },
          select: { id: true },
        });
        userRef = user ? stmt.userId : null;
      }

      // Validasi referensi session (jika tidak ada di DB, set null)
      let sessionRef: string | null = stmt.sessionId ?? null;
      if (sessionRef) {
        const session = await tx.session.findUnique({
          where: { id: sessionRef },
          select: { id: true },
        });
        sessionRef = session ? sessionRef : null;
      }

      // Upsert verb
      await tx.verb.upsert({
        where: { id: stmt.verbId },
        update: { display: stmt.verbDisplay },
        create: { id: stmt.verbId, display: stmt.verbDisplay },
      });

      // Upsert activity
      await tx.activity.upsert({
        where: { id: stmt.objectId },
        update: { type: stmt.activityType, display: stmt.activityDisplay },
        create: { id: stmt.objectId, type: stmt.activityType, display: stmt.activityDisplay },
      });

      // Upsert xapi statement utama
      await tx.xapiStatement.upsert({
        where: { id: stmt.id },
        update: {
          user_id: userRef,
          session_id: sessionRef,
          verb_id: stmt.verbId,
          object_id: stmt.objectId,
          object_type: stmt.objectType,
          timestamp: stmt.timestamp,
          localTimestamp: stmt.localTimestamp,
          result: stmt.result,
          context: stmt.context,
          raw: stmt.raw,
        },
        create: {
          id: stmt.id,
          user_id: userRef,
          session_id: sessionRef,
          verb_id: stmt.verbId,
          object_id: stmt.objectId,
          object_type: stmt.objectType,
          timestamp: stmt.timestamp,
          localTimestamp: stmt.localTimestamp,
          result: stmt.result,
          context: stmt.context,
          raw: stmt.raw,
        },
      });
    }
  });

  return normalized.map((stmt) => stmt.id);
}

