const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const task = await prisma.codingTaskDefinition.findFirst({
    where: { title: { contains: 'Introduction to OOP' } },
    include: { questions: true }
  });
  console.log(`Task: ${task.title}, Questions: ${task.questions.length}`);
  
  const subms = await prisma.codingTaskSubmission.findMany({
    where: { 
      question_id: { in: task.questions.map(q => q.id) },
      user: { name: { contains: "Maria Ingewati" } }
    }
  });
  console.log(`Maria's submissions: ${subms.length}`);
  subms.forEach(s => console.log(`- Q_ID: ${s.question_id}, Status: ${s.status}`));
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
