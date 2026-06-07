import { prisma } from "./src/lib/prisma.js";

async function count() {
  const c = await prisma.users.count({
    where: { role: 'MAHASISWA' }
  });
  console.log("TOTAL_MAHASISWA:", c);
}

count().finally(() => prisma.$disconnect());
