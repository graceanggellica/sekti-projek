const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fullSync() {
  console.log("Starting ROBUST full sync...");
  const users = await prisma.users.findMany({ where: { role: 'MAHASISWA' } });
  const weeks = await prisma.week.findMany({ include: { codingTaskDefinition: { include: { questions: true } } } });

  for (const user of users) {
    const userId = user.id;
    console.log(`Processing ${user.name}...`);

    // 1. Update Weekly Coding Records
    const codingSubmissions = await prisma.codingTaskSubmission.findMany({
      where: { user_id: userId, status: { in: ['SUBMITTED', 'GRADED'] } }
    });

    for (const w of weeks) {
      if (w.codingTaskDefinition) {
        const taskDef = w.codingTaskDefinition;
        const allQIds = taskDef.questions.map(q => q.id);
        const subms = codingSubmissions.filter(s => allQIds.includes(s.question_id));
        
        const submittedQIds = new Set(subms.map(s => s.question_id));
        const isCompleted = allQIds.length > 0 && allQIds.every(id => submittedQIds.has(id));

        if (isCompleted) {
          // Calculate average grade (0-10) and scale to 0-100
          const avgGrade = subms.reduce((acc, s) => acc + (s.grade || 0), 0) / subms.length;
          const totalScore = Math.round(avgGrade * 10);
          
          await prisma.gamificationCodingRecord.upsert({
            where: { user_id_week_id: { user_id: userId, week_id: w.id } },
            update: { total_score: totalScore, total_xp_earned: Math.round(totalScore * 1.1) },
            create: { user_id: userId, week_id: w.id, total_score: totalScore, total_xp_earned: Math.round(totalScore * 1.1) }
          });
        }
      }
    }

    // 2. Update UserGamification (Full Repair)
    const quizRecords = await prisma.gamificationQuizRecord.findMany({ where: { user_id: userId } });
    const codingRecords = await prisma.gamificationCodingRecord.findMany({ where: { user_id: userId } });
    const materialProgress = await prisma.userMaterialProgress.findMany({
      where: { user_id: userId, completed_at: { not: null } }
    });

    const codingScoreSum = codingRecords.reduce((acc, r) => acc + r.total_score, 0);
    const quizScoreSum = quizRecords.reduce((acc, r) => acc + r.quiz_score, 0);
    const retrySum = codingRecords.reduce((acc, r) => acc + r.retry_effort || 0, 0);
    const consistencySum = codingRecords.reduce((acc, r) => acc + r.consistency || 0, 0);
    const speedCodingSum = codingRecords.reduce((acc, r) => acc + r.speed_bonus || 0, 0);
    const speedQuizSum = quizRecords.reduce((acc, r) => acc + r.speed_bonus || 0, 0);
    
    const quizParticipationSum = quizRecords.reduce((acc, r) => acc + r.participation || 0, 0);
    const materialParticipationSum = materialProgress.length * 10;
    const participationSum = quizParticipationSum + materialParticipationSum;

    const kognitif = (codingScoreSum + quizScoreSum + retrySum) / 3;
    const keaktifan = ((consistencySum + speedCodingSum) / 2 + (speedQuizSum + participationSum) / 2) / 2;
    const finalXp = Math.round((kognitif * 0.8) + (keaktifan * 0.2));

    await prisma.userGamification.upsert({
      where: { user_id: userId },
      update: {
        xp: finalXp,
        level: Math.floor(finalXp / 50) + 1,
        kognitif_score: kognitif,
        keaktifan_score: keaktifan,
        coding_score_sum: codingScoreSum,
        quiz_score_sum: quizScoreSum,
        consistency_sum: consistencySum,
        speed_coding_sum: speedCodingSum,
        retry_sum: retrySum,
        speed_quiz_sum: speedQuizSum,
        participation_sum: participationSum,
        last_updated_at: new Date()
      },
      create: {
        user_id: userId,
        xp: finalXp,
        level: Math.floor(finalXp / 50) + 1,
        kognitif_score: kognitif,
        keaktifan_score: keaktifan,
        coding_score_sum: codingScoreSum,
        quiz_score_sum: quizScoreSum,
        consistency_sum: consistencySum,
        speed_coding_sum: speedCodingSum,
        retry_sum: retrySum,
        speed_quiz_sum: speedQuizSum,
        participation_sum: participationSum
      }
    });
  }
  console.log("ROBUST sync completed!");
}

fullSync().catch(e => console.error(e)).finally(() => prisma.$disconnect());
