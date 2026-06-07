require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const count = await prisma.gamificationCodingRecord.count();
    console.log('Success! GamificationCodingRecord count:', count);
    
    const countQuiz = await prisma.gamificationQuizRecord.count();
    console.log('Success! GamificationQuizRecord count:', countQuiz);
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
