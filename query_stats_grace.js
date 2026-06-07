const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
const dayjs = require('dayjs');

async function run() {
  const userId = '0fcd6545-a57d-401d-bccf-fa93cc5a48b2'; // Grace Angellica
  const user = await p.users.findUnique({
    where: { id: userId },
    select: { kelas: true }
  });

  const [allQuizAttempts, allCodingSubmissions, allMatProgress] = await Promise.all([
    p.userQuizAttempt.findMany({ where: { user_id: userId } }),
    p.codingTaskSubmission.findMany({ where: { user_id: userId } }),
    p.userMaterialProgress.findMany({ where: { user_id: userId, completed_at: { not: null } } })
  ]);

  const [weeks, quizRecords, codingRecords, quizAttempts, codingSubmissions, matProgress, quizSchedules] = await Promise.all([
    p.week.findMany({
      orderBy: { order: 'asc' },
      take: 7,
      include: {
        material: { select: { slug: true, title: true } },
        quiz: { select: { id: true, title: true, time_limit: true } },
        codingTaskDefinition: {
          select: { 
            id: true, title: true,
            questions: {
              where: { OR: [{ className: user.kelas }, { className: null }] },
              select: { id: true }
            }
          }
        }
      }
    }),
    p.gamificationQuizRecord.findMany({ where: { user_id: userId } }),
    p.gamificationCodingRecord.findMany({ where: { user_id: userId } }),
    p.userQuizAttempt.findMany({ 
      where: { user_id: userId, status: "SUBMITTED" },
      orderBy: { created_at: 'desc' }
    }),
    p.codingTaskSubmission.findMany({
      where: { user_id: userId },
      include: { question: { include: { taskDefinition: { select: { title: true, week_id: true } } } } }
    }),
    p.userMaterialProgress.findMany({ 
      where: { user_id: userId },
      include: { material: { select: { title: true } } }
    }),
    p.quizSchedule.findMany({
      where: user.kelas ? { className: user.kelas } : {},
      include: { quiz: { select: { title: true } } }
    })
  ]);

  console.log("Grace's schedules count:", quizSchedules.length);
  quizSchedules.forEach(s => {
    console.log(`Schedule: ${s.quiz.title} (quizId: ${s.quizId}), deadline: ${s.deadline}`);
  });

  const events = {};
  quizSchedules.forEach(s => {
    if (s.deadline && s.quiz) {
      const d = new Date(s.deadline);
      const dateKey = d.getDate();
      if (!events[dateKey]) events[dateKey] = [];

      const attempt = quizAttempts.find(a => a.quiz_id === s.quizId);
      const record = quizRecords.find(r => r.quiz_id === s.quizId);
      const isDone = attempt && ["SUBMITTED", "COMPLETED"].includes(attempt.status);

      const nilai = isDone ? (attempt.score ?? 0) : "Belum tersedia";
      const score = isDone ? (record ? (record.quiz_score * 5) : (attempt.score ?? 0) * 5) : 0;

      events[dateKey].push({ 
        type: 'quiz', 
        label: s.quiz.title, 
        quizId: s.quizId,
        isDone,
        nilai,
        score,
        recordExists: !!record,
        recordScore: record ? record.quiz_score : null
      });
    }
  });

  console.log("Generated Quiz Events on Calendar for Grace:", JSON.stringify(events, null, 2));
}

run().catch(console.error).finally(() => p.$disconnect());
