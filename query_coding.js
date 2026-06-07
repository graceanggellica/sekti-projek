const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function run() {
  const userId = '0fcd6545-a57d-401d-bccf-fa93cc5a48b2'; // Grace Angellica
  const codingSubmissions = await p.codingTaskSubmission.findMany({
    where: { user_id: userId },
    include: { question: { include: { taskDefinition: true } } }
  });
  console.log("Grace's Coding Submissions:");
  codingSubmissions.forEach(s => {
    console.log(`- Task: ${s.question.taskDefinition.title}, Grade: ${s.grade}`);
  });

  const codingRecords = await p.gamificationCodingRecord.findMany({
    where: { user_id: userId }
  });
  console.log("Grace's Gamification Coding Records:", codingRecords);
}

run().catch(console.error).finally(() => p.$disconnect());
