const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const schedules = await prisma.quizSchedule.findMany();
  console.log('Schedules count:', schedules.length);
  console.log('Classes with schedules:', [...new Set(schedules.map(s => s.className))]);

  const quizzes = await prisma.quiz.findMany({
    select: { id: true, title: true, className: true }
  });
  console.log('Quizzes:', JSON.stringify(quizzes, null, 2));

  const sampleUsers = await prisma.users.findMany({
    take: 5,
    select: { id: true, email: true, kelas: true }
  });
  console.log('Sample Users:', JSON.stringify(sampleUsers, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
