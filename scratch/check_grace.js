const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({ where: { name: { contains: 'Grace Angellica' } }, include: { UserGamification: true } });
  console.log("User:", user);

  if (user) {
    const attempts = await prisma.userQuizAttempt.findMany({ where: { user_id: user.id } });
    console.log("Quiz Attempts:", attempts);
    
    const records = await prisma.gamificationQuizRecord.findMany({ where: { user_id: user.id } });
    console.log("Gamif Quiz Records:", records);
  }

  const weeks = await prisma.week.findMany({ take: 1, include: { quiz: true } });
  console.log("Week sample:", weeks);
}
main().catch(console.error).finally(() => prisma.$disconnect());
