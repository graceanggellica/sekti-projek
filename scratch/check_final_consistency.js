const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkSubmissions(userName) {
  const user = await prisma.users.findFirst({ where: { name: { contains: userName } } });
  if (!user) return console.log(`${userName} not found`);

  const subms = await prisma.codingTaskSubmission.findMany({
    where: { user_id: user.id },
    include: { question: { include: { taskDefinition: true } } }
  });

  console.log(`--- Submissions for ${user.name} ---`);
  subms.forEach(s => {
    console.log(`- Task: ${s.question.taskDefinition.title} (Week ${s.question.taskDefinition.week_id})`);
    console.log(`  Grade: ${s.grade}, Status: ${s.status}`);
  });
  
  const records = await prisma.gamificationCodingRecord.findMany({ where: { user_id: user.id } });
  console.log(`--- Gamification Records for ${user.name} ---`);
  records.forEach(r => console.log(`- Week ${r.week_id}: Score ${r.total_score}`));
}

async function main() {
  await checkSubmissions("Maria Ingewati");
  await checkSubmissions("Grace Angellica");
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
