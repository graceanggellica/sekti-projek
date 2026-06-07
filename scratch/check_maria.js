const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { name: { contains: "Maria Ingewati" } },
    include: {
      UserGamification: true,
      GamificationCodingRecord: true,
      GamificationQuizRecord: true
    }
  });
  
  if (user) {
    console.log(`User: ${user.name} (${user.id})`);
    console.log(`- XP: ${user.UserGamification?.xp || 0}`);
    console.log(`- Coding Records: ${JSON.stringify(user.GamificationCodingRecord, null, 2)}`);
    console.log(`- Quiz Records: ${user.GamificationQuizRecord.length}`);
  } else {
    console.log("User not found");
  }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
