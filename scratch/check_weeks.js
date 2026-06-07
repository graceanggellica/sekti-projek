const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const weeks = await prisma.week.findMany({
    orderBy: { id: 'asc' }
  });
  weeks.forEach(w => console.log(`ID: ${w.id}, Order: ${w.order}`));
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
