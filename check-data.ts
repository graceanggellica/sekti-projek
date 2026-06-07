import { prisma } from "./src/lib/prisma.js";

async function check() {
  const users = await prisma.users.findMany({
    where: { role: 'MAHASISWA' },
    select: { name: true, email: true },
    take: 5
  });
  console.log("FIRST_5_MAHASISWA:", JSON.stringify(users, null, 2));
}

check().finally(() => prisma.$disconnect());
