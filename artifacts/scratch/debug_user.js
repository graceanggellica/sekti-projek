
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { role: 'MAHASISWA' },
    include: { UserGamification: true }
  });
  console.log('User sample:', JSON.stringify(user, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());


