const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const q = await prisma.codingTaskQuestion.findFirst({
    where: { title: { contains: 'Program Output Teks di Java' } }
  });
  console.log(JSON.stringify(q, null, 2));
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
