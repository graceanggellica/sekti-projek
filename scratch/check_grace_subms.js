const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { name: { contains: 'Grace Angellica' } }
  });
  
  const subms = await prisma.codingTaskSubmission.findMany({
    where: { user_id: user.id },
    include: { question: { include: { taskDefinition: true } } }
  });
  
  console.log(`Submissions for ${user.name}:`);
  subms.forEach(s => {
    console.log(`- Task: ${s.question.taskDefinition.title}, Q: ${s.question.title}, Grade: ${s.grade}, Status: ${s.status}`);
  });
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
