const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.users.findMany({
    where: { role: 'MAHASISWA' },
    include: {
      UserGamification: true,
      GamificationCodingRecord: true,
      GamificationQuizRecord: true
    }
  });
  
  users.forEach(u => {
    console.log(`User: ${u.name} (${u.id})`);
    console.log(`- XP: ${u.UserGamification?.xp || 0}`);
    console.log(`- Coding Records: ${u.GamificationCodingRecord.length}`);
    console.log(`- Quiz Records: ${u.GamificationQuizRecord.length}`);
    if (u.GamificationCodingRecord.length > 0) {
       console.log(`  - Latest Coding Score: ${u.GamificationCodingRecord[0].total_score}`);
    }
    console.log('---');
  });
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
