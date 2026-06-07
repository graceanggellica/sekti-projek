const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const weeks = await prisma.week.count();
  const quizzes = await prisma.quiz.count();
  const tasks = await prisma.codingTaskDefinition.count();
  const schedules = await prisma.quizSchedule.findMany({
    select: { className: true, quizId: true }
  });

  console.log(JSON.stringify({
    weeks,
    quizzes,
    tasks,
    schedulesCount: schedules.length,
    schedules
  }, null, 2));
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
