// scripts/send-sample-xapi.ts
import { buildActorFromUser, loginStatement, fetchTransport } from "@/lib/xapi-helpers";

const actor = buildActorFromUser({
  id: "user-123",
  email: "mahasiswa@example.com",
  name: "Tes Mahasiswa",
});

async function main() {
  // 1) rakit statement login
  const stmt = loginStatement(actor, "session-abc");
  // 2) kirim ke endpoint /api/xapi (pakai URL absolut)
  const transport = fetchTransport("http://localhost:3000/api/xapi");
  await transport([stmt]);
  console.log("✅ Statement terkirim. ID:", stmt.id);
}

main().catch((e) => {
  console.error("❌ Gagal kirim:", e);
  process.exit(1);
});

