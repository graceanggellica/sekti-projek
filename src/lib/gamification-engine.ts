import { prisma } from "@/lib/prisma";

/**
 * Calculates user level based on XP.
 * Standard: 50 XP per level.
 * Level 1: 0-49
 * Level 2: 50-99
 * etc.
 */
export function calculateLevel(xp: number): number {
  if (xp >= 1000) return 20; // Cap at Lvl 20 for this version
  return Math.floor(Math.max(0, xp) / 50) + 1;
}

/**
 * Recalculates the user's total cumulative XP based on all their records.
 * Follows SEKTi Tabel 6 Specs:
 * XP TOTAL = Coding Score + Quiz Score + All Bonuses
 */
export async function recalculateUserXP(userId: string) {
  // 1. Fetch all records
  const quizRecords = await prisma.gamification_quiz_records.findMany({ where: { user_id: userId } });
  const codingRecords = await prisma.gamification_coding_records.findMany({ where: { user_id: userId } });

  // 2. Sum everything cumulatively (as per Excel Specs)
  const codingScoreSum = codingRecords.reduce((acc, r) => acc + r.total_score, 0);
  const quizScoreSum = quizRecords.reduce((acc, r) => acc + r.quiz_score, 0);
  
  const consistencySum = codingRecords.reduce((acc, r) => acc + r.consistency, 0);
  const speedCodingSum = codingRecords.reduce((acc, r) => acc + r.speed_bonus, 0);
  const retrySum = codingRecords.reduce((acc, r) => acc + r.retry_effort, 0);
  
  const speedQuizSum = quizRecords.reduce((acc, r) => acc + r.speed_bonus, 0);
  const quizParticipationSum = quizRecords.reduce((acc, r) => acc + r.participation, 0);

  // 1.5. Fetch Material Participation (New!)
  const materialProgress = await prisma.userMaterialProgress.findMany({
    where: { user_id: userId, completed_at: { not: null } }
  });
  const materialParticipationSum = materialProgress.length * 10; // 10 pts per material
  const participationSum = quizParticipationSum + materialParticipationSum;

  // --- NEW FORMULA (SEKTi Tabel 6-B / Image 1 Specs) ---
  const kognitif = (codingScoreSum + quizScoreSum + retrySum) / 3;
  
  const keaktifanPraktik = (consistencySum + speedCodingSum) / 2;
  const keaktifanQuiz = (speedQuizSum + participationSum) / 2;
  const keaktifan = (keaktifanPraktik + keaktifanQuiz) / 2;
  
  const finalXp = Math.round((kognitif * 0.8) + (keaktifan * 0.2));

  // 3. Overall Rank Scores
  const totalCodingRankScore = codingScoreSum + (consistencySum + speedCodingSum + retrySum);
  const totalQuizRankScore = quizScoreSum + (speedQuizSum + participationSum);

  // 4. Update UserGamification
  return await prisma.user_gamification.upsert({
    where: { user_id: userId },
    update: {
      xp: finalXp,
      level: calculateLevel(finalXp),
      coding_score_sum: codingScoreSum,
      quiz_score_sum: quizScoreSum,
      consistency_sum: consistencySum,
      speed_coding_sum: speedCodingSum,
      retry_sum: retrySum,
      speed_quiz_sum: speedQuizSum,
      participation_sum: participationSum,
      kognitif_score: kognitif,
      keaktifan_score: keaktifan,
      total_coding_rank_score: totalCodingRankScore,
      total_quiz_rank_score: totalQuizRankScore,
      updated_at: new Date()
    },
    create: {
      user_id: userId,
      xp: finalXp,
      level: calculateLevel(finalXp),
      coding_score_sum: codingScoreSum,
      quiz_score_sum: quizScoreSum,
      consistency_sum: consistencySum,
      speed_coding_sum: speedCodingSum,
      retry_sum: retrySum,
      speed_quiz_sum: speedQuizSum,
      participation_sum: participationSum,
      kognitif_score: kognitif,
      keaktifan_score: keaktifan,
      total_coding_rank_score: totalCodingRankScore,
      total_quiz_rank_score: totalQuizRankScore
    }
  });
}

/**
 * Processes Quiz Gamification according to Tabel 4 Specs.
 * Quiz Score: 0-100
 * Speed Bonus: 0-5 (Based on deadline)
 * Participation: 0-5
 */
export async function processQuizGamification(
  userId: string,
  quizId: string,
  quizScore: number, // 0 - 100
  submittedAt: Date,
  deadline: Date | null,
  isParticipated: boolean,
  attemptCount: number = 1
) {
  // Speed bonus logic (Tabel 4 + User Timing Rule)
  // "mengerjakan sebelum waktunya dapet", "mepet tetep dapet", "pas waktu/habis ga dapet"
  let speedBonus = 0;
  if (deadline) {
    const diffMs = deadline.getTime() - submittedAt.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours > 24) {
      speedBonus = 5; // > 1 day before
    } else if (diffHours > 0) {
      speedBonus = 3; // "Mepet" (Still before deadline)
    } else {
      speedBonus = 0; // Late or at deadline
    }
  }

  const participationBonus = isParticipated ? 5 : 0;
  
  // Retry effort logic for Quiz (0-3 or 0-5 in specs, using 0-5 for consistency)
  let retryBonus = 0;
  if (attemptCount === 1) retryBonus = 5;
  else if (attemptCount === 2) retryBonus = 3;
  else if (attemptCount >= 3) retryBonus = 1;

  // We save these to the record, which will then be aggregated in recalculateUserXP
  const totalXpEarned = quizScore + speedBonus + participationBonus;

  const record = await prisma.gamification_quiz_records.upsert({
    where: {
      user_id_quiz_id: {
        user_id: userId,
        quiz_id: quizId
      }
    },
    update: {
      quiz_score: quizScore,
      speed_bonus: speedBonus,
      participation: participationBonus,
      total_xp_earned: totalXpEarned,
      created_at: new Date()
    },
    create: {
      user_id: userId,
      quiz_id: quizId,
      quiz_score: quizScore,
      speed_bonus: speedBonus,
      participation: participationBonus,
      total_xp_earned: totalXpEarned,
    },
  });

  // Re-calculate cumulative XP
  const userGamification = await recalculateUserXP(userId);

  return { record, userGamification };
}

/**
 * Processes Coding Gamification according to Tabel 5 Specs.
 * Total Score: 0-100 (Scaled from 0-10 grader)
 * Consistency: 0-10
 * Speed Bonus: 0-5
 * Retry Effort: 0-5
 */
export async function processCodingGamification(
  userId: string,
  weekId: number,
  totalScore: number, // 0 - 10 (from grader)
  submittedQuestionsCount: number, // current progress
  submittedAt: Date,
  deadline: Date | null,
  attemptCount: number // 1, 2, 3...
) {
  // Normalize totalScore to 0-100 (Tabel 5)
  const normalizedScore = totalScore * 10;

  // Consistency points: 0 to 10 based on questions completed in that week
  const consistencyPoints = Math.min(10, Math.max(0, submittedQuestionsCount));

  // Speed bonus logic (Tabel 5 + User Timing Rule)
  let speedBonus = 0;
  if (deadline) {
    const diffMs = deadline.getTime() - submittedAt.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours > 24) {
      speedBonus = 5;
    } else if (diffHours > 0) {
      speedBonus = 3; // "Mepet"
    } else {
      speedBonus = 0;
    }
  }
  
  // Retry effort logic (Tabel 5)
  let retryBonus = 0;
  if (attemptCount === 1) retryBonus = 5;
  else if (attemptCount === 2) retryBonus = 3;
  else if (attemptCount >= 3) retryBonus = 1;
  
  const totalXpEarned = normalizedScore + consistencyPoints + speedBonus + retryBonus;

  // Save or update record
  const record = await prisma.gamification_coding_records.upsert({
    where: {
      user_id_week_id: {
        user_id: userId,
        week_id: weekId
      }
    },
    update: {
      total_score: normalizedScore,
      consistency: consistencyPoints,
      speed_bonus: speedBonus,
      retry_effort: retryBonus,
      total_xp_earned: totalXpEarned,
      created_at: new Date()
    },
    create: {
      user_id: userId,
      week_id: weekId,
      total_score: normalizedScore,
      consistency: consistencyPoints,
      speed_bonus: speedBonus,
      retry_effort: retryBonus,
      total_xp_earned: totalXpEarned,
    },
  });

  // Re-calculate cumulative XP
  const userGamification = await recalculateUserXP(userId);

  return { record, userGamification };
}


