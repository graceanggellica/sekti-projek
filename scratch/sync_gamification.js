const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
// We'll manually implement the logic here since we can't easily import from the engine in a scratch script without setup
// But we can just trigger a dummy update that calls the engine logic if we were in the app.
// Instead, let's just use the logic from gamification-engine.ts

async function syncAll() {
  console.log("Starting full gamification sync...");
  const students = await prisma.users.findMany({
    where: { role: 'MAHASISWA' },
    include: {
      mahasiswa: true
    }
  });

  for (const student of students) {
    const userId = student.id;
    console.log(`Syncing user: ${student.name} (${userId})`);

    // 1. Get all submissions
    const codingSubmissions = await prisma.codingTaskSubmission.findMany({
      where: { user_id: userId, status: 'GRADED' },
      include: { question: true }
    });

    const quizAttempts = await prisma.userQuizAttempt.findMany({
      where: { user_id: userId, status: 'SUBMITTED' }
    });

    // 2. Group coding by week
    const codingByWeek = {};
    for (const s of codingSubmissions) {
      const q = await prisma.codingTaskQuestion.findUnique({
        where: { id: s.question_id },
        include: { taskDefinition: true }
      });
      if (q?.taskDefinition) {
        const weekId = q.taskDefinition.week_id;
        if (!codingByWeek[weekId]) codingByWeek[weekId] = [];
        codingByWeek[weekId].push(s);
      }
    }

    // 3. Create GamificationCodingRecords
    for (const [weekIdStr, subms] of Object.entries(codingByWeek)) {
      const weekId = parseInt(weekIdStr);
      const avgGrade = subms.reduce((acc, s) => acc + (s.grade || 0), 0) / subms.length;
      const normalizedScore = avgGrade * 10;
      const consistency = Math.min(10, subms.length);
      const retryBonus = 5; // Default for sync
      const speedBonus = 5; // Default for sync

      const totalXp = normalizedScore + consistency + speedBonus + retryBonus;

      await prisma.gamificationCodingRecord.upsert({
        where: { user_id_week_id: { user_id: userId, week_id: weekId } },
        update: {
          total_score: Math.round(normalizedScore),
          consistency,
          speed_bonus: speedBonus,
          retry_effort: retryBonus,
          total_xp_earned: Math.round(totalXp)
        },
        create: {
          user_id: userId,
          week_id: weekId,
          total_score: Math.round(normalizedScore),
          consistency,
          speed_bonus: speedBonus,
          retry_effort: retryBonus,
          total_xp_earned: Math.round(totalXp)
        }
      });
    }

    // 4. Group Quizzes
    for (const attempt of quizAttempts) {
       await prisma.gamificationQuizRecord.upsert({
         where: { user_id_quiz_id: { user_id: userId, quiz_id: attempt.quiz_id } },
         update: {
           quiz_score: attempt.score || 0,
           speed_bonus: 5,
           participation: 5,
           total_xp_earned: (attempt.score || 0) + 10
         },
         create: {
           user_id: userId,
           quiz_id: attempt.quiz_id,
           quiz_score: attempt.score || 0,
           speed_bonus: 5,
           participation: 5,
           total_xp_earned: (attempt.score || 0) + 10
         }
       });
    }

    // 5. Final Recalculate (Trigger formula)
    // We'll just do it manually here to be sure
    const quizRecords = await prisma.gamificationQuizRecord.findMany({ where: { user_id: userId } });
    const codingRecords = await prisma.gamificationCodingRecord.findMany({ where: { user_id: userId } });

    const codingScoreSum = codingRecords.reduce((acc, r) => acc + r.total_score, 0);
    const quizScoreSum = quizRecords.reduce((acc, r) => acc + r.quiz_score, 0);
    const retrySum = codingRecords.reduce((acc, r) => acc + r.retry_effort, 0);
    const consistencySum = codingRecords.reduce((acc, r) => acc + r.consistency, 0);
    const speedCodingSum = codingRecords.reduce((acc, r) => acc + r.speed_bonus, 0);
    const speedQuizSum = quizRecords.reduce((acc, r) => acc + r.speed_bonus, 0);
    const participationSum = quizRecords.reduce((acc, r) => acc + r.participation, 0);

    const kognitif = (codingScoreSum + quizScoreSum + retrySum) / 3;
    const keaktifan = ((consistencySum + speedCodingSum) / 2 + (speedQuizSum + participationSum) / 2) / 2;
    const finalXp = Math.round((kognitif * 0.8) + (keaktifan * 0.2));

    await prisma.userGamification.upsert({
      where: { user_id: userId },
      update: { xp: finalXp, level: Math.floor(finalXp / 50) + 1, kognitif_score: kognitif, keaktifan_score: keaktifan },
      create: { user_id: userId, xp: finalXp, level: Math.floor(finalXp / 50) + 1, kognitif_score: kognitif, keaktifan_score: keaktifan }
    });
  }
  console.log("Sync completed!");
}

syncAll().catch(e => console.error(e)).finally(() => prisma.$disconnect());
