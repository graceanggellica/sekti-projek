const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const task = await prisma.codingTaskDefinition.findFirst({
    where: { title: { contains: 'Introduction to OOP' } },
    include: { questions: true }
  });
  
  if (!task) {
    console.log("Task not found");
    return;
  }
  
  console.log(`Task: ${task.title} (ID: ${task.id})`);
  const qIds = task.questions.map(q => q.id);
  
  const subms = await prisma.codingTaskSubmission.findMany({
    where: { 
      question_id: { in: qIds },
      user: { name: { contains: "Maria Ingewati" } }
    },
    include: { user: true }
  });
  
  console.log(`Found ${subms.length} submissions for Maria Ingewati`);
  subms.forEach(s => {
    console.log(`- Q_ID: ${s.question_id}, Grade: ${s.grade}, Status: ${s.status}`);
  });
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
