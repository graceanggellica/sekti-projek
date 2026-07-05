import { NextResponse } from 'next/server';
import { prisma, withPrismaRetry } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const filter     = searchParams.get('filter') || 'overall';
  const limit      = parseInt(searchParams.get('limit') || '500', 10);
  const className  = searchParams.get('className');

  try {
    // ── 1. Ambil semua mahasiswa + gamifikasi ────────────────────────────────
    const whereClause: any = { role: 'MAHASISWA' };
    if (className) whereClause.kelas = className;

    const dbUsers = await withPrismaRetry((db) =>
      db.users.findMany({
        where: whereClause,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          kelas: true,
          mahasiswa: {
            select: { avatarDataUrl: false }
          },
          user_gamification: true
        }
      })
    );

    const users = dbUsers.map(u => ({
      userId: u.id,
      name: u.name,
      email: u.email,
      className: u.kelas,
      avatar: u.mahasiswa?.avatarDataUrl,
      xp: u.user_gamification?.xp || 0,
      level: u.user_gamification?.level || 1,
      kognitif_score: u.user_gamification?.kognitif_score || 0,
      keaktifan_score: u.user_gamification?.keaktifan_score || 0,
      coding_score_sum: u.user_gamification?.coding_score_sum || 0,
      quiz_score_sum: u.user_gamification?.quiz_score_sum || 0,
      consistency_sum: u.user_gamification?.consistency_sum || 0,
      speed_coding_sum: u.user_gamification?.speed_coding_sum || 0,
      retry_sum: u.user_gamification?.retry_sum || 0,
      speed_quiz_sum: u.user_gamification?.speed_quiz_sum || 0,
      participation_sum: u.user_gamification?.participation_sum || 0,
      hasRealGamif: !!(u.user_gamification && (u.user_gamification.xp > 0 || u.user_gamification.level > 1))
    }));

    // ── 2. Ambil data mentah untuk fallback ───────────────────────────────────
    const allIds = users.map(u => u.userId);

    const [allQuizAttempts, codingSubmissions, matProgress] = await Promise.all([
      allIds.length > 0 ? withPrismaRetry((db) =>
        db.userQuizAttempt.findMany({
          where: { user_id: { in: allIds } },
          select: { user_id: true, quiz_id: true, score: true, status: true, started_at: true, finished_at: true, created_at: true }
        })
      ) : Promise.resolve([]),
      allIds.length > 0 ? withPrismaRetry((db) =>
        db.codingTaskSubmission.findMany({
          where: { user_id: { in: allIds } },
          select: { user_id: true, question_id: true, grade: true, status: true, created_at: true, submitted_at: true }
        })
      ) : Promise.resolve([]),
      allIds.length > 0 ? withPrismaRetry((db) =>
        db.userMaterialProgress.findMany({
          where: { user_id: { in: allIds }, completed_at: { not: null } },
          select: { user_id: true }
        })
      ) : Promise.resolve([])
    ]);

    // ── 3. Bangun index per userId ────────────────────────────────────────────
    const quizByUser: Record<string, any[]> = {};
    allQuizAttempts.forEach(q => {
      if (!quizByUser[q.user_id]) quizByUser[q.user_id] = [];
      quizByUser[q.user_id].push(q);
    });

    const codingByUser: Record<string, any[]> = {};
    codingSubmissions.forEach(c => { 
      if (!codingByUser[c.user_id]) codingByUser[c.user_id] = [];
      codingByUser[c.user_id].push(c);
    });

    const matByUser: Record<string, number> = {};
    matProgress.forEach(m => { 
      matByUser[m.user_id] = (matByUser[m.user_id] || 0) + 1; 
    });

    // ── 4. Hitung XP/level/skor tiap mahasiswa ────────────────────────────────
    const merged = users.map(u => {
      const uid = u.userId;

      let xp: number, level: number, kognitif: number, keaktifan: number;
      let codingScore = 0, quizScore = 0, retry = 0, consistency = 0, speedCoding = 0, speedQuiz = 0, participation = 0;

      // Persiapkan data dasar (selalu tersedia)
      const myQuizzes = quizByUser[uid] || [];
      const myCoding  = codingByUser[uid] || [];
      const matCount  = matByUser[uid] || 0;

      if (u.hasRealGamif) {
        // Pakai data gamifikasi nyata dengan rumus baru
        codingScore = Number(u.coding_score_sum || 0);
        quizScore   = Number(u.quiz_score_sum   || 0);
        retry       = Number(u.retry_sum        || 0);

        consistency = Number(u.consistency_sum  || 0);
        speedCoding = Number(u.speed_coding_sum || 0);

        speedQuiz     = Number(u.speed_quiz_sum   || 0);
        participation = Number(u.participation_sum || 0);

        kognitif = (codingScore + quizScore + retry) / 3;
        const keaktifanPraktik = (consistency + speedCoding) / 2;
        const keaktifanQuiz = (speedQuiz + participation) / 2;
        keaktifan = (keaktifanPraktik + keaktifanQuiz) / 2;

        xp = (kognitif * 0.8) + (keaktifan * 0.2);
        level = Math.max(1, Math.floor(xp / 50) + 1);
      } else {
        // 1. Coding Score (Sum of best grades)
        const bestCodingGrades: Record<string, number> = {};
        myCoding.forEach(c => {
          if (!bestCodingGrades[c.question_id] || (c.grade || 0) > bestCodingGrades[c.question_id]) {
            bestCodingGrades[c.question_id] = c.grade || 0;
          }
        });
        const codingScoreSum = Object.values(bestCodingGrades).reduce((a, b) => a + b, 0);

        // 2. Quiz Score (Sum of best attempts)
        const bestQuizScores: Record<string, number> = {};
        myQuizzes.forEach(q => {
          if (q.status === 'SUBMITTED') {
            if (!bestQuizScores[q.quiz_id] || (q.score || 0) > bestQuizScores[q.quiz_id]) {
              bestQuizScores[q.quiz_id] = q.score || 0;
            }
          }
        });
        const quizScoreSum = Object.values(bestQuizScores).reduce((a, b) => a + b, 0);

        // 3. Retry (Sum based on submissions per unique question)
        const uniqueQuestions = Object.keys(bestCodingGrades).length;
        const retrySum = uniqueQuestions > 0 ? Math.min(100, (myCoding.length / uniqueQuestions) * 20) : 0;

        // 4. Consistency (Based on coding activity)
        const uniqueDaysCoding = new Set(myCoding.map(c => new Date(c.submitted_at || c.created_at).toISOString().split('T')[0])).size;
        const consistencySum = Math.min(100, (uniqueDaysCoding / 5) * 100);

        // 5. Speed Coding (Cumulative proxy)
        const speedCodingSum = myCoding.length > 0 ? 30 : 0;

        // 6. Speed Quiz
        let speedQuizSum = 0;
        const quizWithTime = myQuizzes.filter(q => q.started_at && q.finished_at);
        if (quizWithTime.length > 0) {
          const avgDuration = quizWithTime.reduce((acc, q) => {
            return acc + (new Date(q.finished_at).getTime() - new Date(q.started_at).getTime());
          }, 0) / quizWithTime.length;
          const avgSpeed = Math.max(0, Math.min(5, 5 - (avgDuration / 60000) * 0.5));
          speedQuizSum = avgSpeed * myQuizzes.length;
        } else {
          speedQuizSum = myQuizzes.length > 0 ? 40 : 0;
        }

        // 7. Participation
        const totalActivity = myQuizzes.length + myCoding.length + matCount;
        const participationSum = Math.min(100, (totalActivity / 20) * 100);

        // Calculate Scores (Image 1: Total Bobot)
        kognitif = (codingScoreSum + quizScoreSum + retrySum) / 3;
        const keaktifanPraktik = (consistencySum + speedCodingSum) / 2;
        const keaktifanQuiz = (speedQuizSum + participationSum) / 2;
        keaktifan = (keaktifanPraktik + keaktifanQuiz) / 2;

        xp = (kognitif * 0.8) + (keaktifan * 0.2);
        level = Math.max(1, Math.floor(xp / 50) + 1);

        codingScore = codingScoreSum;
        quizScore = quizScoreSum;
        retry = retrySum;
        consistency = consistencySum;
        speedCoding = speedCodingSum;
        speedQuiz = speedQuizSum;
        participation = participationSum;
      }

      let scoreForRank = Math.round(xp);
      if (filter === 'kognitif')  scoreForRank = Math.round(kognitif);
      if (filter === 'keaktifan') scoreForRank = Math.round(keaktifan);

      return {
        userId:    uid,
        name:      u.name,
        email:     u.email,
        avatar:    u.avatar,
        className: u.className,
        level,
        xp: Math.round(xp),
        kognitif_score:  Math.round(kognitif),
        keaktifan_score: Math.round(keaktifan),
        scoreForRank,
        breakdown: {
          kognitif: {
            score:  Math.round(kognitif),
            coding: Math.round(codingScore),
            quiz:   Math.round(quizScore),
            retry:  Math.round(retry),
          },
          keaktifan: {
            score:         Math.round(keaktifan),
            materiSelesai: matCount,
            consistency:   Math.round(consistency),
            speedCoding:   Math.round(speedCoding),
            speedQuiz:     Math.round(speedQuiz),
            participation: Math.round(participation),
          },
        },
      };
    });
    // ── 5. Urutkan: scoreForRank DESC, lalu nama ASC ──────────────────────────
    merged.sort((a, b) => {
      if (b.scoreForRank !== a.scoreForRank) return b.scoreForRank - a.scoreForRank;
      return (a.name || '').localeCompare(b.name || '');
    });

    // ── 6. Assign dense rank ──────────────────────────────────────────────────
    let currentRank = 1;
    let prevScore   = -Infinity;
    const formatted = merged.map((u, idx) => {
      if (idx === 0 || u.scoreForRank !== prevScore) currentRank = idx + 1;
      prevScore = u.scoreForRank;
      return { ...u, rank: currentRank };
    });

    return NextResponse.json({ success: true, data: formatted, total: formatted.length });

  } catch (error) {
    console.error('[GAMIFICATION_LEADERBOARD]', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch leaderboard', message: error.message, stack: error.stack }, { status: 500 });
  }
}

