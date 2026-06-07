import { NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabaseRouteClient";
import { prisma } from "@/lib/prisma";
import dayjs from "dayjs";
import crypto from "crypto";

function serializeLatestQuizAttempts(attempts = []) {
  const map = new Map();
  for (const attempt of attempts || []) {
    if (!attempt?.quiz_id) continue;
    const existing = map.get(attempt.quiz_id);
    if (!existing) {
      map.set(attempt.quiz_id, attempt);
      continue;
    }

    const isCurrentSubmitted = attempt.status === "SUBMITTED";
    const isExistingSubmitted = existing.status === "SUBMITTED";
    if (isCurrentSubmitted && !isExistingSubmitted) {
      map.set(attempt.quiz_id, attempt);
    } else if (isCurrentSubmitted === isExistingSubmitted) {
      const currentCreated = new Date(attempt.created_at || 0).getTime();
      const existingCreated = new Date(existing.created_at || 0).getTime();
      if (currentCreated > existingCreated) {
        map.set(attempt.quiz_id, attempt);
      }
    }
  }
  return map;
}

export async function GET() {
  try {
    const supabase = await createRouteClient();
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = authUser.id;
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: { kelas: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found in student records' }, { status: 404 });
    }

    // 0. Try real gamification first, compute from results if empty
    let realGamif = null;
    try {
      realGamif = await prisma.user_gamification.findUnique({ where: { user_id: userId } });
    } catch (e) {
      console.warn("user_gamification table access failed, falling back to computed stats:", e.message);
    }

    const [allQuizAttempts, allCodingSubmissions, allMatProgress] = await Promise.all([
      prisma.userQuizAttempt.findMany({ where: { user_id: userId } }),
      prisma.codingTaskSubmission.findMany({ where: { user_id: userId } }),
      prisma.userMaterialProgress.findMany({ where: { user_id: userId, completed_at: { not: null } } })
    ]);

    let gamificationStats;
    if (realGamif && (realGamif.xp > 0 || realGamif.level > 1)) {
      // Calculate scores based on the new formula
      const codingRaw = Number(realGamif.coding_score_sum || 0);
      const quizRaw = Number(realGamif.quiz_score_sum || 0);
      const retryRaw = Number(realGamif.retry_sum || 0);

      const kognitif = (codingRaw + quizRaw + retryRaw) / 3;

      const consistencyRaw = Number(realGamif.consistency_sum || 0);
      const speedCodingRaw = Number(realGamif.speed_coding_sum || 0);
      const speedQuizRaw = Number(realGamif.speed_quiz_sum || 0);
      const participationRaw = Number(realGamif.participation_sum || 0);

      const keaktifanPraktik = (consistencyRaw + speedCodingRaw) / 2;
      const keaktifanQuiz = (speedQuizRaw + participationRaw) / 2;
      const keaktifan = (keaktifanPraktik + keaktifanQuiz) / 2;

      const xp = (kognitif * 0.8) + (keaktifan * 0.2);

      const rankCount = await prisma.user_gamification.count({
        where: {
          xp: { gt: xp },
          users: { kelas: user.kelas }
        }
      });

      gamificationStats = {
        xp: Math.round(xp),
        level: Math.max(1, Math.floor(xp / 50) + 1),
        kognitif_score: Math.round(kognitif),
        keaktifan_score: Math.round(keaktifan),
        rank: rankCount + 1,
      };
    } else {
      // Robust fallback calculation from raw data
      // 1. Coding Score (Sum of best grades)
      const bestCodingGrades = {};
      allCodingSubmissions.forEach(c => {
        if (!bestCodingGrades[c.question_id] || (c.grade || 0) > bestCodingGrades[c.question_id]) {
          bestCodingGrades[c.question_id] = c.grade || 0;
        }
      });
      const codingScoreSum = Object.values(bestCodingGrades).reduce((a, b) => a + b, 0);

      // 2. Quiz Score (Sum of best attempts)
      const bestQuizScores = {};
      allQuizAttempts.forEach(q => {
        if (q.status === 'SUBMITTED') {
          if (!bestQuizScores[q.quiz_id] || (q.score || 0) > bestQuizScores[q.quiz_id]) {
            bestQuizScores[q.quiz_id] = q.score || 0;
          }
        }
      });
      const quizScoreSum = Object.values(bestQuizScores).reduce((a, b) => a + b, 0);

      // 3. Retry (Sum based on submissions per unique question)
      const uniqueQuestions = Object.keys(bestCodingGrades).length;
      const retrySum = uniqueQuestions > 0 ? Math.min(100, (allCodingSubmissions.length / uniqueQuestions) * 20) : 0;

      // 4. Consistency (Based on coding activity consistency)
      const matCount = allMatProgress.length;
      const uniqueDaysCoding = new Set(allCodingSubmissions.map(c => dayjs(c.submitted_at || c.created_at).format('YYYY-MM-DD'))).size;
      const consistencySum = Math.min(100, (uniqueDaysCoding / 5) * 100);

      // 5. Speed Coding (Cumulative proxy)
      const speedCodingSum = allCodingSubmissions.length > 0 ? 30 : 0; // Cumulative bonus

      // 6. Speed Quiz (Cumulative proxy)
      let speedQuizSum = allQuizAttempts.length > 0 ? 40 : 0;
      const quizWithTime = allQuizAttempts.filter(q => q.started_at && q.finished_at);
      if (quizWithTime.length > 0) {
        const avgDur = quizWithTime.reduce((acc, q) => acc + (new Date(q.finished_at).getTime() - new Date(q.started_at).getTime()), 0) / quizWithTime.length;
        const avgSpeed = Math.max(0, Math.min(5, 5 - (avgDur / 60000) * 0.5));
        speedQuizSum = avgSpeed * allQuizAttempts.length; // Scale by count
      }

      // 7. Participation (Cumulative)
      const totalAct = allQuizAttempts.length + allCodingSubmissions.length + matCount;
      const participationSum = Math.min(100, (totalAct / 20) * 100);

      // Calculate Scores (Image 1: Total Bobot)
      const kognitif = (codingScoreSum + quizScoreSum + retrySum) / 3;
      const keaktifanPraktik = (consistencySum + speedCodingSum) / 2;
      const keaktifanQuiz = (speedQuizSum + participationSum) / 2;
      const keaktifan = (keaktifanPraktik + keaktifanQuiz) / 2;

      // XP Final (Image 1: XP Total)
      const xp = (kognitif * 0.8) + (keaktifan * 0.2);

      // Rank calculation: count users with more XP + 1 within the same class
      const rankCount = await prisma.user_gamification.count({
        where: {
          xp: { gt: xp },
          users: { kelas: user.kelas }
        }
      });

      gamificationStats = {
        xp: Math.round(xp),
        level: Math.max(1, Math.floor(xp / 50) + 1),
        kognitif_score: Math.round(kognitif),
        keaktifan_score: Math.round(keaktifan),
        rank: rankCount + 1,
      };
    }


    // 1. Status Materi
    const [totalMaterials, progressMaterials, workflowWeeks, videoProgressRecords, weekFeedbackRecords] = await Promise.all([
      prisma.material.count(),
      prisma.userMaterialProgress.findMany({
        where: { user_id: userId }
      }),
      prisma.week.findMany({
        include: {
          material: { select: { slug: true } },
          video: { select: { id: true } },
          quiz: { select: { id: true } },
          codingTaskDefinition: {
            include: {
              questions: {
                where: { OR: [{ className: user.kelas }, { className: null }] },
                select: { id: true }
              }
            }
          },
          form_feedbacks: true,
          feedbackLinks: true,
        },
        orderBy: [{ order: 'asc' }, { id: 'asc' }]
      }),
      prisma.userVideoProgress.findMany({ where: { user_id: userId } }),
      prisma.weekFeedback.findMany({ where: { user_id: userId }, select: { week_id: true } }),
    ]);

    const latestQuizAttemptByQuiz = serializeLatestQuizAttempts(allQuizAttempts);
    const materialProgressMap = new Map(progressMaterials.map((item) => [item.material_slug, item]));
    const videoProgressMap = new Map(videoProgressRecords.map((item) => [item.video_id, item]));
    const feedbackWeekIds = new Set(weekFeedbackRecords.map((item) => item.week_id));

    const submissionsByQuestion = new Map();
    allCodingSubmissions.forEach((submission) => {
      if (!submission?.question_id) return;
      const list = submissionsByQuestion.get(submission.question_id) || [];
      list.push(submission);
      submissionsByQuestion.set(submission.question_id, list);
    });

    const evaluableWeeks = workflowWeeks.filter((week) => {
      return Boolean(
        week.material ||
        week.video ||
        week.quiz ||
        week.codingTaskDefinition?.questions?.length ||
        (week.form_feedbacks?.length > 0) ||
        (week.feedbackLinks?.length > 0)
      );
    });

    let completedCount = 0;
    let inProgressCount = 0;
    let notStartedCount = 0;

    evaluableWeeks.forEach((week) => {
      const materialRow = week.material ? materialProgressMap.get(week.material.slug) : null;
      const videoRow = week.video ? videoProgressMap.get(week.video.id) : null;
      const quizAttempt = week.quiz ? latestQuizAttemptByQuiz.get(week.quiz.id) : null;
      const publishedCodingQuestions = week.codingTaskDefinition?.questions || [];

      const materialDone = !week.material || Boolean(materialRow?.completed_at);
      const videoDone = !week.video || Boolean(videoRow?.completed_at);
      const quizDone = !week.quiz || Boolean(quizAttempt && ["SUBMITTED", "COMPLETED"].includes(quizAttempt.status));
      const codingDone = !publishedCodingQuestions.length || publishedCodingQuestions.every((question) => {
        const subs = submissionsByQuestion.get(question.id) || [];
        return subs.some((submission) => ["SUBMITTED", "GRADED"].includes(submission.status));
      });
      const feedbackRequired = Boolean((week.form_feedbacks?.length > 0) || (week.feedbackLinks?.length > 0));
      const feedbackDone = !feedbackRequired || feedbackWeekIds.has(week.id);

      const materialProgress = Boolean(week.material && materialRow && (materialRow.last_slide > 0 || materialRow.completed_at));
      const videoProgress = Boolean(week.video && videoRow);
      const quizProgress = Boolean(week.quiz && quizAttempt);
      const codingProgress = Boolean(publishedCodingQuestions.length && publishedCodingQuestions.some((question) => {
        const subs = submissionsByQuestion.get(question.id) || [];
        return subs.length > 0;
      }));
      const feedbackProgress = Boolean(feedbackRequired && feedbackWeekIds.has(week.id));
      const anyProgress = materialProgress || videoProgress || quizProgress || codingProgress || feedbackProgress;

      if (materialDone && videoDone && quizDone && codingDone && feedbackDone) {
        completedCount += 1;
      } else if (anyProgress) {
        inProgressCount += 1;
      } else {
        notStartedCount += 1;
      }
    });

    const totalContent = evaluableWeeks.length || totalMaterials;
    if (evaluableWeeks.length === 0) {
      notStartedCount = totalContent;
    }

    // 2. Distribusi Nilai (Weekly)
    const weeks = await prisma.week.findMany({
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
    });

    const [quizRecords, codingRecords, quizAttempts, codingSubmissions, matProgress, quizSchedules] = await Promise.all([
      prisma.gamification_quiz_records.findMany({ where: { user_id: userId } }),
      prisma.gamification_coding_records.findMany({ where: { user_id: userId } }),
      prisma.userQuizAttempt.findMany({
        where: { user_id: userId, status: "SUBMITTED" },
        orderBy: { created_at: 'desc' }
      }),
      prisma.codingTaskSubmission.findMany({
        where: { user_id: userId },
        include: { question: { include: { taskDefinition: { select: { title: true, week_id: true } } } } }
      }),
      prisma.userMaterialProgress.findMany({
        where: { user_id: userId },
        include: { material: { select: { title: true } } }
      }),
      prisma.quizSchedule.findMany({
        where: user.kelas ? { className: user.kelas } : {},
        include: { quiz: { select: { title: true } } }
      })
    ]);

    const nilaiData = weeks.map(w => {
      const quiz = quizRecords.find(r => r.quiz_id === w.quiz?.id);
      const coding = codingRecords.find(r => r.week_id === w.id);
      // Fallback: use best quiz attempt score if no gamification record
      const quizAttempt = quizAttempts.find(a => a.quiz_id === w.quiz?.id);

      // Fallback: use average grade from coding submissions if no gamification record
      let codingScore = 0;
      if (coding) {
        codingScore = coding.total_score;
      } else if (w.codingTaskDefinition) {
        const qIds = w.codingTaskDefinition.questions.map(q => q.id);
        const subms = codingSubmissions.filter(s => qIds.includes(s.question_id));
        if (subms.length > 0) {
          const avgGrade = subms.reduce((acc, s) => acc + (s.grade || 0), 0) / subms.length;
          codingScore = Math.round(avgGrade * 10); // Scale 0-10 to 0-100
        }
      }

      return {
        name: `W${w.order || w.id}`,
        kuis: quiz ? quiz.quiz_score : (quizAttempt?.score ?? 0),
        tugas: codingScore
      };
    });

    // 3. Build Completed / Uncompleted Tasks from real data
    const completedTasks = [];
    const uncompletedTasks = [];

    weeks.forEach(w => {
      const weekNum = w.order || w.id;

      // --- Quiz ---
      if (w.quiz) {
        const attempt = quizAttempts.find(a => a.quiz_id === w.quiz.id);
        const schedule = quizSchedules.find(s => s.quizId === w.quiz.id);
        const gamifRecord = quizRecords.find(r => r.quiz_id === w.quiz.id);
        if (attempt) {
          let speedBonus = 0;
          if (gamifRecord && gamifRecord.speed_bonus > 0) {
            speedBonus = Math.round(gamifRecord.speed_bonus);
          } else if (attempt.finished_at && w.quiz.time_limit) {
            // Fallback: use created_at if started_at is missing
            const start = attempt.started_at || attempt.created_at;
            const finish = attempt.finished_at;

            let timeSpentSecs = (new Date(finish).getTime() - new Date(start).getTime()) / 1000;

            // If timestamps are identical or weirdly ordered, assume a 1-minute duration
            if (timeSpentSecs <= 0) {
              timeSpentSecs = 60;
            }

            const timeLimitSecs = w.quiz.time_limit * 60;
            const timeLeftRatio = timeLimitSecs > 0 ? (timeLimitSecs - timeSpentSecs) / timeLimitSecs : 0;

            if (timeLeftRatio >= 0.5) {
              speedBonus = 5;
            } else if (timeLeftRatio >= 0.25) {
              speedBonus = 4;
            } else if (timeLeftRatio > 0) {
              speedBonus = 2;
            } else {
              speedBonus = 0;
            }
          }

          completedTasks.push({
            id: `quiz-${w.id}`,
            type: "quiz",
            title: w.quiz.title,
            week: weekNum,
            quizId: w.quiz.id,
            score: attempt.score ?? 0,
            cognitive: gamifRecord ? Math.round(gamifRecord.quiz_score) : (attempt.score ?? 0),
            active: speedBonus,
            status: "Selesai",
            class: user.kelas,
            submission: attempt.finished_at ? dayjs(attempt.finished_at).format("D MMM, HH:mm") : null,
            lastActivity: attempt.finished_at ? dayjs(attempt.finished_at).format("D MMM, HH:mm") : null,
            xp: gamifRecord ? gamifRecord.total_xp_earned : Math.round((attempt.score ?? 0) * 0.5) + speedBonus,
          });
        } else {
          const deadline = schedule?.deadline ?? null;
          uncompletedTasks.push({
            id: `quiz-${w.id}`,
            type: "quiz",
            title: w.quiz.title,
            week: weekNum,
            quizId: w.quiz.id, // Added for direct link
            deadline: deadline ? dayjs(deadline).format("D MMM, HH:mm") : "Tidak ada batas",
            status: "Belum Selesai",
            class: user.kelas,
          });
        }
      }

      // --- Coding Task ---
      if (w.codingTaskDefinition) {
        const taskDef = w.codingTaskDefinition;
        const allQIds = taskDef.questions.map(q => q.id);
        const submitted = codingSubmissions.filter(
          s => allQIds.includes(s.question_id) && ["SUBMITTED", "GRADED"].includes(s.status)
        );
        const gamifRecord = codingRecords.find(r => r.week_id === w.id);
        const submittedQIds = new Set(submitted.map(s => s.question_id));
        const isCompleted = allQIds.length > 0 && allQIds.every(id => submittedQIds.has(id));

        if (isCompleted) {
          const avgGrade = submitted.length > 0
            ? Math.round(submitted.reduce((sum, s) => sum + (s.grade ?? 0), 0) / submitted.length)
            : 0;

          let speedBonus = 0;
          if (gamifRecord && gamifRecord.speed_bonus > 0) {
            speedBonus = Math.round(gamifRecord.speed_bonus);
          } else {
            // For coding, maximum speed bonus is 5 if completed before deadline.
            // Since we don't have the exact deadline check here easily, we fallback to giving 5 if completed.
            speedBonus = 5;
          }

          completedTasks.push({
            id: `coding-${w.id}`,
            type: "code",
            title: taskDef.title,
            week: weekNum,
            weekId: w.id,
            score: gamifRecord ? gamifRecord.total_score : Math.round(avgGrade * 10),
            cognitive: gamifRecord ? Math.round(gamifRecord.total_score) : Math.round(avgGrade * 10),
            active: speedBonus,
            status: "Selesai",
            class: user.kelas,
            submission: null,
            lastActivity: null,
            xp: gamifRecord ? gamifRecord.total_xp_earned : Math.round((avgGrade * 10) * 0.5) + speedBonus,
          });
        } else {
          uncompletedTasks.push({
            id: `coding-${w.id}`,
            type: "code",
            title: taskDef.title,
            week: weekNum,
            weekId: w.id, // Added for direct link
            deadline: "Lihat halaman materi",
            status: "Belum Selesai",
            class: user.kelas,
          });
        }
      }

      // --- Material ---
      if (w.material) {
        const prog = matProgress.find(p => p.material_slug === w.material.slug);
        if (prog?.completed_at) {
          completedTasks.push({
            id: `mat-${w.id}`,
            type: "read",
            title: w.material.title,
            week: weekNum,
            slug: w.material.slug,
            score: 100,
            cognitive: 100,
            active: 0,
            status: "Selesai",
            class: user.kelas,
            deadline: "-",
            submission: dayjs(prog.completed_at).format("D MMM, HH:mm"),
            lastActivity: dayjs(prog.completed_at).format("D MMM, HH:mm")
          });
        } else {
          uncompletedTasks.push({
            id: `mat-${w.id}`,
            type: "read",
            title: w.material.title,
            week: weekNum,
            slug: w.material.slug, // Added for direct link
            deadline: "Pelajari sekarang",
            status: "Belum Selesai",
            class: user.kelas,
          });
        }
      }
    });

    // 4. Calendar Events
    const [schedules, submissionsForCal, materialProgressForCal] = await Promise.all([
      prisma.quizSchedule.findMany({
        include: { quiz: { select: { title: true, time_limit: true } } }
      }),
      prisma.codingTaskSubmission.findMany({
        where: { user_id: userId },
        include: { question: { include: { taskDefinition: { select: { title: true } } } } }
      }),
      prisma.userMaterialProgress.findMany({
        where: { user_id: userId, completed_at: { not: null } },
        include: { material: { select: { title: true } } }
      })
    ]);

    const events = {};
    schedules.forEach(s => {
      if (s.deadline && s.quiz) {
        const d = new Date(s.deadline);
        const dateKey = d.getDate();
        if (!events[dateKey]) events[dateKey] = [];

        const attempt = quizAttempts.find(a => a.quiz_id === s.quizId);
        const record = quizRecords.find(r => r.quiz_id === s.quizId);
        const isDone = attempt && ["SUBMITTED", "COMPLETED"].includes(attempt.status);

        let speedBonus = 0;
        if (record && record.speed_bonus > 0) {
          speedBonus = Math.round(record.speed_bonus);
        } else if (attempt && attempt.finished_at && s.quiz.time_limit) {
          const start = attempt.started_at || attempt.created_at;
          const finish = attempt.finished_at;
          let timeSpentSecs = (new Date(finish).getTime() - new Date(start).getTime()) / 1000;
          if (timeSpentSecs <= 0) timeSpentSecs = 60;
          const timeLimitSecs = s.quiz.time_limit * 60;
          const timeLeftRatio = timeLimitSecs > 0 ? (timeLimitSecs - timeSpentSecs) / timeLimitSecs : 0;
          if (timeLeftRatio >= 0.5) speedBonus = 5;
          else if (timeLeftRatio >= 0.25) speedBonus = 4;
          else if (timeLeftRatio > 0) speedBonus = 2;
        }

        const nilai = isDone ? (attempt.score ?? 0) : "Belum tersedia";
        const score = isDone ? (record ? record.quiz_score : (attempt.score ?? 0)) : 0;
        const xp = isDone ? (record ? record.total_xp_earned : Math.round((attempt.score ?? 0) * 0.5) + speedBonus) : 0;
        const successRate = isDone ? `${attempt.score ?? 0}%` : null;

        events[dateKey].push({
          type: 'quiz',
          label: s.quiz.title,
          isDeadline: true,
          time: dayjs(s.deadline).format("HH:mm"),
          kelas: s.className || null,
          nilai,
          score,
          xp,
          status: isDone ? "Selesai" : "Belum dikerjakan",
          successRate,
          formattedDeadline: dayjs(s.deadline).format("D MMM YYYY - HH:mm")
        });
      }
    });

    submissionsForCal.forEach(s => {
      if (s.submitted_at && s.question?.taskDefinition) {
        const d = new Date(s.submitted_at);
        const dateKey = d.getDate();
        if (!events[dateKey]) events[dateKey] = [];

        const w = weeks.find(wk => wk.codingTaskDefinition?.id === s.question.taskDefinition.id);
        const gamifRecord = codingRecords.find(r => r.week_id === w?.id);

        const isDone = ["GRADED", "SUBMITTED"].includes(s.status);
        const statusText = isDone ? "Selesai" : "Sedang dikerjakan";

        const nilai = s.grade !== null ? s.grade : "Belum tersedia";
        const score = s.grade !== null ? (gamifRecord ? gamifRecord.total_score : s.grade * 10) : 0;
        const xp = s.grade !== null ? (gamifRecord ? gamifRecord.total_xp_earned : Math.round(s.grade * 0.5) + (gamifRecord?.speed_bonus ?? 5)) : 0;
        const successRate = s.score_correctness !== null ? `${Math.round(s.score_correctness * 100)}%` : null;

        events[dateKey].push({
          type: 'code',
          label: s.question.taskDefinition.title,
          isDone: true,
          time: dayjs(s.submitted_at).format("HH:mm"),
          nilai,
          score,
          xp,
          status: statusText,
          successRate,
          formattedDeadline: "Lihat halaman materi"
        });
      }
    });

    materialProgressForCal.forEach(m => {
      if (m.completed_at && m.material) {
        const d = new Date(m.completed_at);
        const dateKey = d.getDate();
        if (!events[dateKey]) events[dateKey] = [];

        events[dateKey].push({
          type: 'read',
          label: m.material.title,
          isDone: true,
          time: dayjs(m.completed_at).format("HH:mm"),
          nilai: "Selesai",
          score: 50,
          xp: 10,
          status: "Selesai",
          successRate: "100%",
          formattedDeadline: "Pelajari sekarang"
        });
      }
    });

    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || "sekti-calendar-secret-key-2026";
    const signature = crypto.createHmac("sha256", secret).update(userId).digest("hex");
    const calendarToken = `${userId}.${signature}`;
    const totalEventsCount = schedules.length + submissionsForCal.length + materialProgressForCal.length;

    return NextResponse.json({
      statusMateri: [
        { name: "Selesai", value: completedCount, color: "#12b886" },
        { name: "Berlangsung", value: inProgressCount, color: "#3b82f6" },
        { name: "Belum Mulai", value: notStartedCount, color: "#e2e8f0" },
      ],
      totalContent,
      nilaiData,
      calendarEvents: events,
      completedTasks,
      uncompletedTasks,
      gamificationStats,
      calendarToken,
      totalEventsCount,
    });

  } catch (error) {
    console.error("Dashboard Stats Error:", error);
    return NextResponse.json({ error: error?.message || "Internal Server Error" }, { status: 500 });
  }
}
