const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { name: { contains: 'Maria Ingewati' } },
    include: { UserGamification: true }
  });
  
  if (user && user.UserGamification) {
    const r = user.UserGamification;
    const codingScore = r.coding_score_sum || 0;
    const quizScore = r.quiz_score_sum || 0;
    const retry = r.retry_sum || 0;
    const kognitif = (codingScore + quizScore + retry) / 3;
    
    console.log(`Maria Ingewati: XP ${r.xp}, Kognitif ${kognitif}, Coding Sum ${codingScore}`);
  }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
