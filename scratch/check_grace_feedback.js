const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({ where: { name: { contains: 'Grace Angellica' } } });
  if (!user) return console.log("User not found");

  const subms = await prisma.codingTaskSubmission.findMany({
    where: { user_id: user.id },
    include: { question: true }
  });

  console.log(`--- Feedback for ${user.name} ---`);
  subms.forEach(s => {
    console.log(`- Question: ${s.question.title}`);
    console.log(`  Grade: ${s.grade}`);
    console.log(`  Feedback: ${s.feedback || 'No feedback'}`);
    console.log(`  Correctness: ${s.score_correctness}, Logic: ${s.score_logic}`);
  });
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
