const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const res = await prisma.gamificationCodingRecord.findFirst({
    where: { user: { name: { contains: 'Maria Ingewati' } }, week_id: 1 }
  });
  console.log(JSON.stringify(res, null, 2));
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
