const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const attempts = await prisma.userQuizAttempt.findMany({
      where: { quiz_id: '1', status: 'SUBMITTED' },
      orderBy: { finished_at: 'desc' },
      take: 1
    });
    console.log('Attempts:', JSON.stringify(attempts, null, 2));
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

check();
