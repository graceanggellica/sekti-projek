const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const records = await prisma.gamificationQuizRecord.findMany({
      where: { quiz_id: '1' },
      orderBy: { created_at: 'desc' },
      take: 5
    });
    console.log('Gamification Records:', JSON.stringify(records, null, 2));
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

check();
