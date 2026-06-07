const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({
    where: { name: { contains: 'Grace Angellica' } }
  });
  if (!user) return console.log("User not found");
  
  console.log(`User: ${user.name} (ID: ${user.id})`);
  
  const gamif = await prisma.userGamification.findUnique({
    where: { user_id: user.id }
  });
  console.log("Gamification Table:", JSON.stringify(gamif, null, 2));
  
  const codingRecords = await prisma.gamificationCodingRecord.findMany({
    where: { user_id: user.id }
  });
  console.log(`Coding Records: ${codingRecords.length}`);
  codingRecords.forEach(r => console.log(`- Week ${r.week_id}: Score ${r.total_score}`));
  
  const subms = await prisma.codingTaskSubmission.findMany({
    where: { user_id: user.id },
    select: { question_id: true, status: true, grade: true }
  });
  console.log(`Submissions: ${subms.length}`);
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
