
// Test what the dashboard-stats API would return for a student with data
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function simulateDashboardStats(userId) {
  const user = await prisma.users.findUnique({ where: { id: userId }, select: { kelas: true } });
  if (!user) return console.log('User not found');

  // Gamification
  const [realGamif, quizAttemptsForXP, matProgressForXP] = await Promise.all([
    prisma.userGamification.findUnique({ where: { user_id: userId } }),
    prisma.userQuizAttempt.findMany({ where: { user_id: userId, status: 'SUBMITTED' } }),
    prisma.userMaterialProgress.findMany({ where: { user_id: userId, completed_at: { not: null } } })
  ]);

  let gamificationStats;
  if (realGamif && (realGamif.xp > 0 || realGamif.level > 1)) {
    gamificationStats = { xp: realGamif.xp, level: realGamif.level, kognitif_score: realGamif.kognitif_score, keaktifan_score: realGamif.keaktifan_score };
  } else {
    const bestQuizScores = {};
    quizAttemptsForXP.forEach(a => {
      if (!bestQuizScores[a.quiz_id] || (a.score ?? 0) > bestQuizScores[a.quiz_id]) bestQuizScores[a.quiz_id] = a.score ?? 0;
    });
    const quizXP = Object.values(bestQuizScores).reduce((sum, s) => sum + Math.round(s), 0);
    const matXP = matProgressForXP.length * 50;
    const totalXP = quizXP + matXP;
    const level = Math.max(1, Math.floor(totalXP / 100) + 1);
    const avgQuiz = Object.values(bestQuizScores).length > 0
      ? Object.values(bestQuizScores).reduce((a, b) => a + b, 0) / Object.values(bestQuizScores).length : 0;
    gamificationStats = { xp: totalXP, level, kognitif_score: Math.round(avgQuiz), keaktifan_score: matProgressForXP.length * 10 };
  }

  console.log('=== GAMIFICATION STATS:', JSON.stringify(gamificationStats, null, 2));

  // Tasks
  const weeks = await prisma.week.findMany({
    orderBy: { order: 'asc' }, take: 7,
    include: {
      material: { select: { slug: true, title: true } },
      quiz: { select: { id: true, title: true } },
      codingTaskDefinition: { select: { id: true, title: true, questions: { where: { OR: [{ className: user.kelas }, { className: null }] }, select: { id: true } } } }
    }
  });

  const [quizAttempts, matProgress] = await Promise.all([
    prisma.userQuizAttempt.findMany({ where: { user_id: userId, status: 'SUBMITTED' } }),
    prisma.userMaterialProgress.findMany({ where: { user_id: userId } })
  ]);

  const completedTasks = [], uncompletedTasks = [];
  weeks.forEach(w => {
    const weekNum = w.order || w.id;
    if (w.quiz) {
      const attempt = quizAttempts.find(a => a.quiz_id === w.quiz.id);
      if (attempt) completedTasks.push({ type: 'quiz', title: w.quiz.title, week: weekNum, score: attempt.score });
      else uncompletedTasks.push({ type: 'quiz', title: w.quiz.title, week: weekNum });
    }
    if (w.material) {
      const prog = matProgress.find(p => p.material_slug === w.material.slug);
      if (prog?.completed_at) completedTasks.push({ type: 'read', title: w.material.title, week: weekNum, score: 100 });
      else uncompletedTasks.push({ type: 'read', title: w.material.title, week: weekNum });
    }
  });

  console.log('\n=== COMPLETED TASKS:', completedTasks.length);
  completedTasks.forEach(t => console.log(`  [${t.type}] Week ${t.week}: "${t.title}" - Score: ${t.score}`));
  console.log('\n=== UNCOMPLETED TASKS:', uncompletedTasks.length);
  uncompletedTasks.forEach(t => console.log(`  [${t.type}] Week ${t.week}: "${t.title}"`));
}

async function main() {
  // Get first student with quiz attempts
  const userWithData = await prisma.users.findFirst({
    where: { role: 'MAHASISWA', quizAttempts: { some: { status: 'SUBMITTED' } } },
    select: { id: true, name: true }
  });
  if (!userWithData) return console.log('No student with data found');
  console.log('Testing for student:', userWithData.name);
  await simulateDashboardStats(userWithData.id);
}

main().catch(console.error).finally(() => prisma.$disconnect());


