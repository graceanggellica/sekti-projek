const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const task = await prisma.codingTaskDefinition.findFirst({
    where: { title: 'Class and Object' },
    include: { questions: true }
  });
  console.log(`Class and Object questions: ${task.questions.length}`);
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
