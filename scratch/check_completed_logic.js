const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.users.findFirst({ where: { name: { contains: 'Maria Ingewati' } } });
  const userId = user.id;

  const codingRecords = await prisma.gamificationCodingRecord.findMany({ where: { user_id: userId } });
  const codingSubmissions = await prisma.codingTaskSubmission.findMany({
    where: { user_id: userId },
    include: { question: { include: { taskDefinition: true } } }
  });
  const weeks = await prisma.week.findMany({
    include: { codingTaskDefinition: { include: { questions: true } } },
    orderBy: { id: 'asc' }
  });

  const completedTasks = [];
  weeks.forEach(w => {
    if (w.codingTaskDefinition) {
      const taskDef = w.codingTaskDefinition;
      const allQIds = taskDef.questions.map(q => q.id);
      const submitted = codingSubmissions.filter(s => 
        allQIds.includes(s.question_id) && ["SUBMITTED", "GRADED"].includes(s.status)
      );
      
      if (allQIds.length > 0 && submitted.length === allQIds.length) {
        const gamifRecord = codingRecords.find(r => r.week_id === w.id);
        const avgGrade = Math.round(submitted.reduce((sum, s) => sum + (s.grade ?? 0), 0) / submitted.length);
        
        completedTasks.push({
          id: `coding-${w.id}`,
          type: "code",
          title: taskDef.title,
          week: w.id,
          score: gamifRecord ? gamifRecord.total_score : (avgGrade * 10),
          cognitive: gamifRecord ? Math.round(gamifRecord.total_score) : (avgGrade * 10),
          active: gamifRecord ? gamifRecord.speed_bonus : 0
        });
      }
    }
  });

  console.log(JSON.stringify(completedTasks, null, 2));
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
