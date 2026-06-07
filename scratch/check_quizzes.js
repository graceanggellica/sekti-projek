const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const quizzes = await prisma.quiz.findMany({
      select: { id: true, title: true, time_limit: true }
    });
    console.log('Quizzes:', JSON.stringify(quizzes, null, 2));
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

check();
