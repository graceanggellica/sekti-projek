const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function repair() {
  console.log("Starting full gamification REPAIR...");
  const users = await prisma.users.findMany({
    where: { role: 'MAHASISWA' }
  });

  for (const user of users) {
    const userId = user.id;
    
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
    console.log(`Repaired ${user.name}: XP ${finalXp}, Coding Sum ${codingScoreSum}`);
  }
  console.log("Repair completed!");
}

repair().catch(e => console.error(e)).finally(() => prisma.$disconnect());
