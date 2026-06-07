const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const weeks = await prisma.week.findMany({
    include: {
      quiz: {
        include: {
          schedules: true,
        },
      },
      codingTaskDefinition: true,
    },
    orderBy: { order: 'asc' }
  });

  console.log("Detailed Week Info:");
  weeks.forEach((w, i) => {
    console.log(`[W${i + 1}] Title: ${w.title}`);
    if (w.quiz) {
      const scheduledClasses = w.quiz.schedules.map(s => s.className);
      console.log(` - Quiz: ${w.quiz.title} (ID: ${w.quiz.id})`);
      console.log(`   Scheduled for: ${scheduledClasses.join(', ') || 'NONE'}`);
    } else {
      console.log(` - Quiz: NONE`);
    }
    
    if (w.codingTaskDefinition) {
      console.log(` - Task: ${w.codingTaskDefinition.title}`);
    } else {
      console.log(` - Task: NONE`);
    }
  });

  const itStudents = await prisma.mahasiswa.findMany({
    where: { className: 'IT' },
    take: 1
  });
  const dsStudents = await prisma.mahasiswa.findMany({
    where: { className: 'DS' },
    take: 1
  });
  
  console.log("\nSample Students:");
  if (itStudents[0]) console.log(` - IT student user_id: ${itStudents[0].user_id}`);
  if (dsStudents[0]) console.log(` - DS student user_id: ${dsStudents[0].user_id}`);
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
