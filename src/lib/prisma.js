import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

// Always use DATABASE_URL at runtime (pooler recommended for Supabase).
// `DIRECT_URL` is reserved for Prisma CLI (migrations/introspection) via schema.prisma.
const dbUrl = process.env.DATABASE_URL;

function createPrismaClient() {
  return new PrismaClient({
    log: ["warn", "error"],
    datasources: dbUrl ? { db: { url: dbUrl } } : undefined,
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * Jalankan query Prisma dengan retry otomatis jika koneksi terputus.
 * Gunakan ini untuk query di Server Components / layout yang rentan terhadap
 * "Server has closed the connection" dari Supabase pooler.
 */
export async function withPrismaRetry(fn, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn(prisma);
    } catch (err) {
      const isConnectionError =
        err?.code === "P1001" ||          // Connection refused
        err?.code === "P1002" ||          // Timeout
        err?.code === "P1008" ||          // Operations timed out
        err?.code === "P1017" ||          // Server closed connection
        err?.message?.includes("Server has closed the connection") ||
        err?.message?.includes("Connection refused") ||
        err?.message?.includes("connect ECONNREFUSED") ||
        err?.message?.includes("Engine is not yet connected");

      if (isConnectionError && attempt < retries) {
        console.warn(`[Prisma] Koneksi bermasalah (${err.message}), mencoba ulang... (percobaan ${attempt + 1}/${retries})`);
        // Reconnect
        try {
          await prisma.$disconnect();
          console.log("[Prisma] Berhasil disconnect.");
        } catch (_) { }

        try {
          await prisma.$connect();
          console.log("[Prisma] Berhasil reconnect.");
        } catch (e) {
          console.error("[Prisma] Gagal reconnect:", e.message);
        }

        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
}

