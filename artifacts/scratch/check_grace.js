
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const grace = await prisma.users.findMany({
    where: { name: { contains: 'Grace', mode: 'insensitive' } }
  });
  console.log('Grace users:', JSON.stringify(grace, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());


