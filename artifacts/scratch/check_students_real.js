
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.users.findMany({
    where: { role: 'MAHASISWA' },
    include: { UserGamification: true }
  });

  console.log('Students found:', users.length);
  users.forEach(u => {
    const xp = u.UserGamification ? u.UserGamification.xp : 'NO RECORD';
    console.log(`- ${u.name} (${u.role}): ${xp} XP`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());


