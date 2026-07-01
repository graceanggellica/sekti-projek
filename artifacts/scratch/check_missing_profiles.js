
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.users.findMany({
    where: { role: 'MAHASISWA' },
    include: { mahasiswa: true }
  });

  const missingProfile = users.filter(u => !u.mahasiswa);
  console.log('Students without profile:', missingProfile.length);
  missingProfile.slice(0, 5).forEach(u => console.log(`- ${u.name} (${u.email})`));
}

main().catch(console.error).finally(() => prisma.$disconnect());


