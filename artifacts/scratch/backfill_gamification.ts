
import { PrismaClient } from '@prisma/client';
import { calculateLevel } from '../../src/lib/gamification-engine';

const prisma = new PrismaClient();

async function backfill() {
  console.log('Starting gamification backfill...');

  // 1. Backfill Quiz Records
  const attempts = await prisma.userQuizAttempt.findMany({
    where: { status: 'SUBMITTED' },
    include: { quiz: true }
  });

  console.log(`Found ${attempts.length} submitted quiz attempts.`);

  for (const attempt of attempts) {
    // Check if record already exists to avoid duplicates
    const existing = await prisma.gamification_quiz_records.findFirst({
      where: { 
        user_id: attempt.user_id,
        quiz_id: attempt.quiz_id
      }
    });

    if (!existing) {
      const quizScore = attempt.score || 0;
      
      // Calculate speed bonus if possible
      let speedBonus = 0;
      if (attempt.started_at && attempt.finished_at) {
        const timeSpent = (attempt.finished_at.getTime() - attempt.started_at.getTime()) / 1000;
        // Mock time limit if not in quiz model, or assume 30 mins
        const timeLimit = 30 * 60; 
        if (timeSpent < timeLimit) {
          speedBonus = Math.round(((timeLimit - timeSpent) / timeLimit) * 5);
        }
      }

      await prisma.gamification_quiz_records.create({
        data: {
          user_id: attempt.user_id,
          quiz_id: attempt.quiz_id,
          quiz_score: quizScore,
          speed_bonus: speedBonus,
          participation: 5, // Assume participation for submitted quizzes
          total_xp_earned: quizScore + speedBonus + 5,
          created_at: attempt.finished_at || attempt.created_at
        }
      });
    }
  }

  // 2. Backfill Coding Records (if any have scores)
  const submissions = await prisma.codingTaskSubmission.findMany({
    where: { total_score: { not: null } },
    include: { question: { include: { taskDefinition: true } } }
  });

  console.log(`Found ${submissions.length} graded coding submissions.`);

  for (const sub of submissions) {
    const weekId = sub.question?.taskDefinition?.week_id;
    if (!weekId) continue;

    const existing = await prisma.gamificationCodingRecord.findFirst({
      where: {
        user_id: sub.user_id,
        week_id: weekId
      }
    });

    if (!existing) {
      const score = (sub.total_score || 0) * 10; // Scale 0-10 to 0-100
      await prisma.gamificationCodingRecord.create({
        data: {
          user_id: sub.user_id,
          week_id: weekId,
          total_score: score,
          consistency: 5, // Mock value
          speed_bonus: 5, // Mock value
          retry_effort: 5, // Mock value
          total_xp_earned: score + 15,
          created_at: sub.submitted_at || sub.created_at
        }
      });
    }
  }

  // 3. Recalculate all users
  const users = await prisma.users.findMany({
    where: { role: 'MAHASISWA' }
  });

  console.log(`Recalculating XP for ${users.length} users...`);

  for (const user of users) {
    const quizRecords = await prisma.gamification_quiz_records.findMany({ where: { user_id: user.id } });
    const codingRecords = await prisma.gamificationCodingRecord.findMany({ where: { user_id: user.id } });

    const codingScoreSum = codingRecords.reduce((acc, r) => acc + r.total_score, 0);
    const quizScoreSum = quizRecords.reduce((acc, r) => acc + r.quiz_score, 0);
    const consistencySum = codingRecords.reduce((acc, r) => acc + r.consistency, 0);
    const speedCodingSum = codingRecords.reduce((acc, r) => acc + r.speed_bonus, 0);
    const retrySum = codingRecords.reduce((acc, r) => acc + r.retry_effort, 0);
    const speedQuizSum = quizRecords.reduce((acc, r) => acc + r.speed_bonus, 0);
    const participationSum = quizRecords.reduce((acc, r) => acc + r.participation, 0);

    const kognitif = (codingScoreSum + quizScoreSum) / 2;
    const keaktifan = consistencySum + speedCodingSum + retrySum + speedQuizSum + participationSum;
    const finalXp = Math.round((kognitif * 0.8) + (keaktifan * 0.2));

    await prisma.userGamification.upsert({
      where: { user_id: user.id },
      update: {
        xp: finalXp,
        level: calculateLevel(finalXp),
        kognitif_score: kognitif,
        keaktifan_score: keaktifan,
        updated_at: new Date()
      },
      create: {
        user_id: user.id,
        xp: finalXp,
        level: calculateLevel(finalXp),
        kognitif_score: kognitif,
        keaktifan_score: keaktifan
      }
    });
  }

  console.log('Backfill complete!');
}

backfill()
  .catch(console.error)
  .finally(() => prisma.$disconnect());


