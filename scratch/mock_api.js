const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function mockApi(userName) {
  const user = await prisma.users.findFirst({ where: { name: { contains: userName } } });
  if (!user) return console.log("User not found");
  const userId = user.id;

  const [codingRecords, codingSubmissions, weeks] = await Promise.all([
    prisma.gamificationCodingRecord.findMany({ where: { user_id: userId } }),
    prisma.codingTaskSubmission.findMany({
      where: { user_id: userId },
      include: { question: { include: { taskDefinition: true } } }
    }),
    prisma.week.findMany({
      include: { codingTaskDefinition: { include: { questions: true } } },
      orderBy: { id: 'asc' }
    })
  ]);

  const completedTasks = [];
  for (const w of weeks) {
    if (w.codingTaskDefinition) {
      const taskDef = w.codingTaskDefinition;
      const allQIds = taskDef.questions.map(q => q.id);
      const submitted = codingSubmissions.filter(s => allQIds.includes(s.question_id) && ["SUBMITTED", "GRADED"].includes(s.status));
      const isCompleted = allQIds.length > 0 && submitted.length === allQIds.length;
      
      if (isCompleted) {
        const gamifRecord = codingRecords.find(r => r.week_id === w.id);
        const avgGrade = submitted.length > 0 ? Math.round(submitted.reduce((sum, s) => sum + (s.grade ?? 0), 0) / submitted.length) : 0;
        
        completedTasks.push({
          title: taskDef.title,
          week: w.id,
          score: gamifRecord ? gamifRecord.total_score : avgGrade,
          cognitive: gamifRecord ? Math.round(gamifRecord.total_score) : avgGrade,
          foundRecord: !!gamifRecord
        });
      }
    }
  }
  console.log(JSON.stringify(completedTasks, null, 2));
}

mockApi("Maria Ingewati").catch(e => console.error(e)).finally(() => prisma.$disconnect());
