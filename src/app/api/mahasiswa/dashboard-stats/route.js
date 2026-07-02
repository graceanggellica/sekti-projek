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

    // Normalisasi kelas untuk query dengan Enum ClassType (IT / DS)
    let normalizedClass = null;
    if (user.kelas) {
      const upper = user.kelas.toUpperCase();
      if (upper.includes("IT")) normalizedClass = "IT";
      else if (upper.includes("DS")) normalizedClass = "DS";
    }

    // 0. Try real gamification first, compute from results if empty
    let realGamif = null;
    try {
      realGamif = await prisma.user_gamification.findUnique({ where: { user_id: userId } });
    } catch (e) {
      console.warn("user_gamification table access failed, falling back to computed stats:", e.message);
    }

    const [allQuizAttempts, allCodingSubmissions, allMatProgress] = await Promise.all([
      prisma.userQuizAttempt.findMany({
        where: { user_id: userId },
        select: {
          quiz_id: true,
          status: true,
          created_at: true,
          started_at: true,
          finished_at: true,
          score: true
        }
      }),
      prisma.codingTaskSubmission.findMany({
        where: { user_id: userId },
        select: {
          question_id: true,
          grade: true,
          submitted_at: true,
          created_at: true,
          status: true
        }
      }),
      prisma.userMaterialProgress.findMany({
        where: { user_id: userId, completed_at: { not: null } },
        select: {
          material_slug: true,
          completed_at: true,
          last_slide: true
        }
      })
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
        where: { user_id: userId },
        select: {
          material_slug: true,
          completed_at: true,
          last_slide: true
        }
      }),
      prisma.week.findMany({
        include: {
          material: { select: { slug: true } },
          video: { select: { id: true } },
          quiz: { select: { id: true } },
          codingTaskDefinition: {
            include: {
              questions: {
                where: { OR: [{ className: normalizedClass }, { className: null }] },
                select: { id: true }
              }
            }
          },
          form_feedbacks: true,
          feedbackLinks: true,
        },
        orderBy: [{ order: 'asc' }, { id: 'asc' }]
      }),
      prisma.userVideoProgress.findMany({
        where: { user_id: userId },
        select: {
          video_id: true,
          completed_at: true
        }
      }),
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
              where: { OR: [{ className: normalizedClass }, { className: null }] },
              select: { id: true }
            }
          }
        }
      }
    });

    const [quizRecords, codingRecords, quizAttempts, codingSubmissions, matProgress, quizSchedules, codingSchedules] = await Promise.all([
      prisma.gamification_quiz_records.findMany({ where: { user_id: userId } }),
      prisma.gamification_coding_records.findMany({ where: { user_id: userId } }),
      prisma.userQuizAttempt.findMany({
        where: { user_id: userId, status: "SUBMITTED" },
        select: {
          quiz_id: true,
          status: true,
          score: true,
          finished_at: true
        },
        orderBy: { created_at: 'desc' }
      }),
      prisma.codingTaskSubmission.findMany({
        where: { user_id: userId },
        select: {
          question_id: true,
          status: true,
          grade: true,
          submitted_at: true,
          created_at: true,
          updated_at: true,
          question: {
            select: {
              taskDefinition: {
                select: {
                  title: true,
                  week_id: true
                }
              }
            }
          }
        }
      }),
      prisma.userMaterialProgress.findMany({
        where: { user_id: userId },
        select: {
          material_slug: true,
          completed_at: true,
          material: {
            select: {
              title: true,
              slug: true
            }
          }
        }
      }),
      prisma.quizSchedule.findMany({
        where: user.kelas ? { className: { in: [user.kelas, normalizedClass].filter(Boolean) } } : {},
        include: { quiz: { select: { title: true } } }
      }),
      prisma.codingTaskSchedule.findMany({
        where: user.kelas ? { class_name: { in: [user.kelas, normalizedClass].filter(Boolean) } } : {}
      })
    ]);

    const nilaiData = weeks.map(w => {
      let quizScore = 0; if (w.quiz) { const attemptsForQuiz = quizAttempts.filter(a => a.quiz_id === w.quiz.id && a.status === "SUBMITTED"); if (attemptsForQuiz.length > 0) { quizScore = Math.max(...attemptsForQuiz.map(a => a.score ?? 0)); } }
      // Removed coding record search
      // Fallback: use best quiz attempt score if no gamification record
      // Removed quizAttempt search

      // Fallback: use average grade from coding submissions if no gamification record
      let codingScore = 0;
      if (false) {
        codingScore = coding.total_score;
      } else if (w.codingTaskDefinition) {
        const qIds = w.codingTaskDefinition.questions.map(q => q.id);
        const subms = codingSubmissions.filter(s => qIds.includes(s.question_id) && ["SUBMITTED", "GRADED"].includes(s.status));
        if (subms.length > 0) {
          const sumGrades = qIds.reduce((sum, qId) => { const qSubms = subms.filter(s => s.question_id === qId); if (qSubms.length === 0) return sum; const maxGrade = Math.max(...qSubms.map(s => s.grade ?? 0)); const stdGrade = maxGrade > 10 ? maxGrade / 10 : maxGrade; return sum + stdGrade; }, 0); const avgGrade = (sumGrades / qIds.length) * 10;
          codingScore = Math.round((new Set(subms.map(s => s.question_id)).size / qIds.length) * 100); // Scale 0-100
        }
      }

      return {
        name: `W${w.order || w.id}`,
        kuis: quizScore,
        tugas: codingScore
      };
    });


    // 3. Build Completed / Uncompleted Tasks from real data
    const completedTasks = [];
    const uncompletedTasks = [];

    // Map events
    const eventsMap = {}; // iso -> Map(key -> event)
    const putEvent = (iso, key, ev) => {
      if (!eventsMap[iso]) eventsMap[iso] = new Map();
      const existing = eventsMap[iso].get(key);
      if (!existing) {
        eventsMap[iso].set(key, ev);
        return;
      }
      eventsMap[iso].set(key, { ...existing, ...ev });
    };

    weeks.forEach(w => {
      const weekNum = w.order || w.id;

      // --- Quiz ---
      if (w.quiz) {
        const attempt = quizAttempts.find(a => a.quiz_id === w.quiz.id);
        // Cari jadwal yang cocok dengan kelas user, atau ambil yang pertama sebagai fallback
        let schedule = quizSchedules.find(s => s.quizId === w.quiz.id && (s.className === user.kelas || s.className === normalizedClass));
        if (!schedule && user.kelas) {
          schedule = quizSchedules.find(s => s.quizId === w.quiz.id);
        } else if (!schedule) {
          schedule = quizSchedules.find(s => s.quizId === w.quiz.id);
        }
        
        const gamifRecord = quizRecords.find(r => r.quiz_id === w.quiz.id);
        const deadlineISO = schedule?.deadline ? new Date(schedule.deadline).toISOString() : null;
        const isDone = attempt && ["SUBMITTED", "COMPLETED"].includes(attempt.status);

        if (isDone) {
          let speedBonus = 0;
          if (gamifRecord && gamifRecord.speed_bonus > 0) {
            speedBonus = Math.round(gamifRecord.speed_bonus);
          }

          completedTasks.push({
            id: `quiz-${w.id}`,
            type: "quiz",
            title: w.quiz.title,
            week: weekNum,
            quizId: w.quiz.id,
            score: gamifRecord ? gamifRecord.quiz_score : (attempt.score ?? 0),
            cognitive: gamifRecord ? Math.round(gamifRecord.quiz_score) : Math.round(attempt.score ?? 0),
            active: speedBonus,
            status: "Selesai",
            class: user.kelas,
            submission: attempt.finished_at ? dayjs(attempt.finished_at).format("D MMM YYYY, HH:mm") : null,
            submissionISO: attempt.finished_at ? dayjs(attempt.finished_at).toISOString() : null,
            lastActivity: attempt.finished_at ? dayjs(attempt.finished_at).format("D MMM YYYY, HH:mm") : null,
            lastActivityISO: attempt.finished_at ? dayjs(attempt.finished_at).toISOString() : null,
            deadline: deadlineISO ? dayjs(deadlineISO).format("D MMM YYYY, HH:mm") : null,
            deadlineISO: deadlineISO || null,
            xp: gamifRecord ? gamifRecord.total_xp_earned : Math.round((attempt.score ?? 0) * 0.5) + speedBonus
          });
        } else {
          uncompletedTasks.push({
            id: `quiz-${w.id}`,
            type: "quiz",
            title: w.quiz.title,
            week: weekNum,
            quizId: w.quiz.id,
            deadline: deadlineISO ? dayjs(deadlineISO).format("D MMM YYYY, HH:mm") : null,
            deadlineISO: deadlineISO || null,
            status: "Belum Selesai",
            class: user.kelas,
          });
        }

        if (deadlineISO) { putEvent(dayjs(deadlineISO).format('YYYY-MM-DD'), `quiz:${w.quiz.id}`, { type: 'quiz', label: w.quiz.title, week: weekNum, isDeadline: true, isDone: isDone, time: dayjs(deadlineISO).format("HH:mm"), formattedDeadline: dayjs(deadlineISO).format("D MMM YYYY - HH:mm"), deadlineISO: deadlineISO, eventISO: deadlineISO, score: isDone ? (gamifRecord ? gamifRecord.quiz_score : (attempt.score ?? 0)) : null, submission: isDone && attempt.finished_at ? dayjs(attempt.finished_at).format("D MMM YYYY, HH:mm") : null, class: user.kelas }); }
      }

      // --- Coding Task ---
      if (w.codingTaskDefinition) {
        const taskDef = w.codingTaskDefinition;
        const allQIds = taskDef.questions.map(q => q.id);
        const submitted = codingSubmissions.filter(
          s => allQIds.includes(s.question_id) && ["SUBMITTED", "GRADED"].includes(s.status)
        );
        const gamifRecord = codingRecords.find(r => r.week_id === w.id);
        const schedule = codingSchedules.find(s => s.coding_task_definition_id === taskDef.id && (s.class_name === user.kelas || s.class_name === normalizedClass));
        const deadlineISO = schedule?.deadline ? new Date(schedule.deadline).toISOString() : null;

        const submittedQIds = new Set(submitted.map(s => s.question_id));
        const isCompleted = allQIds.length > 0 && allQIds.every(id => submittedQIds.has(id));

        if (isCompleted) {
          let latestSubmissionTime = null;
          for (const s of submitted) {
            const t = s.submitted_at || s.created_at || s.updated_at;
            if (!t) continue;
            if (!latestSubmissionTime || new Date(t).getTime() > new Date(latestSubmissionTime).getTime()) latestSubmissionTime = t;
          }

          completedTasks.push({
            id: `coding-${w.id}`,
            type: "code",
            title: taskDef.title,
            week: weekNum,
            weekId: w.id,
            score: Math.round((submittedQIds.size / allQIds.length) * 100),
            cognitive: Math.round((submittedQIds.size / allQIds.length) * 100),
            active: gamifRecord?.speed_bonus ?? 5,
            status: "Selesai",
            class: user.kelas,
            submission: latestSubmissionTime ? dayjs(latestSubmissionTime).format("D MMM YYYY, HH:mm") : null,
            submissionISO: latestSubmissionTime ? dayjs(latestSubmissionTime).toISOString() : null,
            lastActivity: latestSubmissionTime ? dayjs(latestSubmissionTime).format("D MMM YYYY, HH:mm") : null,
            lastActivityISO: latestSubmissionTime ? dayjs(latestSubmissionTime).toISOString() : null,
            deadline: deadlineISO ? dayjs(deadlineISO).format("D MMM YYYY, HH:mm") : null,
            deadlineISO: deadlineISO || null,
            xp: gamifRecord ? gamifRecord.total_xp_earned : Math.round(((submittedQIds.size / allQIds.length) * 100) * 0.5) + (gamifRecord?.speed_bonus ?? 5),
            totalQuestions: allQIds.length,
            completedQuestions: submittedQIds.size,
          });
        } else {
          uncompletedTasks.push({
            id: `coding-${w.id}`,
            type: "code",
            title: taskDef.title,
            week: weekNum,
            weekId: w.id,
            deadline: deadlineISO ? dayjs(deadlineISO).format("D MMM YYYY, HH:mm") : null,
            deadlineISO: deadlineISO || null,
            status: "Belum Selesai",
            class: user.kelas,
            totalQuestions: allQIds.length,
            completedQuestions: submittedQIds.size,
          });
        }

        if (deadlineISO) { let latestSubmissionTime = null; if (isCompleted) { for (const s of submitted) { const t = s.submitted_at || s.created_at || s.updated_at; if (t && (!latestSubmissionTime || new Date(t).getTime() > new Date(latestSubmissionTime).getTime())) latestSubmissionTime = t; } } putEvent(dayjs(deadlineISO).format('YYYY-MM-DD'), `code:${taskDef.id}`, { type: 'code', label: taskDef.title, week: weekNum, isDeadline: true, isDone: isCompleted, time: dayjs(deadlineISO).format("HH:mm"), formattedDeadline: dayjs(deadlineISO).format("D MMM YYYY - HH:mm"), deadlineISO: deadlineISO, eventISO: deadlineISO, score: isCompleted ? Math.round((submittedQIds.size / allQIds.length) * 100) : null, submission: latestSubmissionTime ? dayjs(latestSubmissionTime).format("D MMM YYYY, HH:mm") : null, class: user.kelas, totalQuestions: allQIds.length, completedQuestions: submittedQIds.size }); }
      }

      // --- Material ---
      if (w.material) {
        const prog = matProgress.find(p => p.material_slug === w.material.slug);
        const deadlineISO = null; // No deadline for materials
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
            deadline: null,
            deadlineISO: null,
            submission: dayjs(prog.completed_at).format("D MMM YYYY, HH:mm"),
            submissionISO: dayjs(prog.completed_at).toISOString(),
            lastActivity: dayjs(prog.completed_at).format("D MMM YYYY, HH:mm"),
            lastActivityISO: dayjs(prog.completed_at).toISOString()
          });
        } else {
          uncompletedTasks.push({
            id: `mat-${w.id}`,
            type: "read",
            title: w.material.title,
            week: weekNum,
            slug: w.material.slug,
            deadline: null,
            deadlineISO: null,
            status: "Belum Selesai",
            class: user.kelas,
          });
        }
      }
    });

    const events = {};
    Object.keys(eventsMap).forEach(iso => {
      events[iso] = Array.from(eventsMap[iso].values());
    });

    const schedules = [...quizSchedules, ...(codingSchedules || [])];
    const submissionsForCal = [...quizAttempts, ...codingSubmissions];
    const materialProgressForCal = matProgress;

    // --- Tambahkan informasi firstOpened & lastAccessed untuk material dari tabel xapi_statements ---
    try {
      const matSlugs = materialProgressForCal.map(m => m.material?.slug).filter(Boolean);
      if (matSlugs.length > 0) {
        const xapiRows = await prisma.xapiStatement.findMany({
          where: { user_id: userId, object_id: { in: matSlugs } },
          select: {
            object_id: true,
            timestamp: true
          },
          orderBy: { timestamp: 'asc' }
        });

        // Map slug -> { firstOpened, lastAccessed }
        const matMap = new Map();
        xapiRows.forEach(r => {
          const slug = r.object_id;
          const existing = matMap.get(slug) || { firstOpened: null, lastAccessed: null };
          const ts = r.timestamp;
          if (!existing.firstOpened) existing.firstOpened = ts;
          existing.lastAccessed = ts;
          matMap.set(slug, existing);
        });

        // Attach to completedTasks entries for materials
        for (const ct of completedTasks) {
          if (ct.type === 'read' && ct.slug && matMap.has(ct.slug)) {
            const info = matMap.get(ct.slug);
            ct.firstOpenedISO = info.firstOpened || null;
            ct.lastAccessedISO = info.lastAccessed || null;
            ct.firstOpened = info.firstOpened ? dayjs(info.firstOpened).format('D MMM YYYY, HH:mm') : null;
            ct.lastAccessed = info.lastAccessed ? dayjs(info.lastAccessed).format('D MMM YYYY, HH:mm') : ct.lastActivity || null;
            ct.completedAtISO = ct.submissionISO || (ct.submission ? dayjs(ct.submission, 'D MMM YYYY, HH:mm').toISOString() : null);
          }
        }
      }
    } catch (e) {
      console.warn('Failed to fetch xapi statements for materials', e?.message || e);
    }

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

