const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const quizRecCount = await prisma.gamificationQuizRecord.count();
  const codeRecCount = await prisma.gamificationCodingRecord.count();
  
  console.log('GamificationQuizRecord Count:', quizRecCount);
  console.log('GamificationCodingRecord Count:', codeRecCount);

  if (quizRecCount > 0) {
    const sample = await prisma.gamificationQuizRecord.findFirst();
    console.log('Quiz Record Sample:', sample);
  }
  
  if (codeRecCount > 0) {
    const sample = await prisma.gamificationCodingRecord.findFirst();
    console.log('Coding Record Sample:', sample);
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
