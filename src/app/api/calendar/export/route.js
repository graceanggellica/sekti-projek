import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

// Pure JS helper to format date as UTC YYYYMMDDTHHmmssZ
function formatUTC(dateInput) {
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return "";

  const pad = (num) => String(num).padStart(2, '0');

  const yyyy = date.getUTCFullYear();
  const mm = pad(date.getUTCMonth() + 1);
  const dd = pad(date.getUTCDate());
  const hh = pad(date.getUTCHours());
  const min = pad(date.getUTCMinutes());
  const ss = pad(date.getUTCSeconds());

  return `${yyyy}${mm}${dd}T${hh}${min}${ss}Z`;
}

// Helper to escape text for iCalendar syntax
function escapeText(str) {
  if (!str) return "";
  return str
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "");
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return new Response("Token is required", { status: 400 });
    }

    const parts = token.split(".");
    if (parts.length !== 2) {
      return new Response("Invalid token format", { status: 400 });
    }

    const [userId, signature] = parts;
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || "sekti-calendar-secret-key-2026";
    const expectedSignature = crypto.createHmac("sha256", secret).update(userId).digest("hex");

    if (signature !== expectedSignature) {
      return new Response("Unauthorized", { status: 401 });
    }

    // Verify user exists
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: { id: true, kelas: true }
    });

    if (!user) {
      return new Response("User not found", { status: 404 });
    }

    // Fetch all related tables for calendar mapping
    const [
      schedules,
      submissionsForCal,
      materialProgressForCal,
      quizAttempts,
      quizRecords,
      codingRecords,
      weeks
    ] = await Promise.all([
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
      }),
      prisma.userQuizAttempt.findMany({
        where: { user_id: userId, status: "SUBMITTED" }
      }),
      prisma.gamification_quiz_records.findMany({ where: { user_id: userId } }),
      prisma.gamification_coding_records.findMany({ where: { user_id: userId } }),
      prisma.week.findMany({
        include: { codingTaskDefinition: { select: { id: true } } }
      })
    ]);

    const totalEventsCount = schedules.length + submissionsForCal.length + materialProgressForCal.length;

    if (totalEventsCount === 0) {
      // Return a message that can be parsed or shown if requested directly in browser
      return new Response("Tidak ada data kalender yang dapat diekspor.", {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    // Generate ICS content
    let icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SEKTI LMS//Calendar Export//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ];

    const nowStr = formatUTC(new Date());

    // 1. Process Quizzes
    schedules.forEach((s) => {
      if (s.deadline && s.quiz) {
        const attempt = quizAttempts.find((a) => a.quiz_id === s.quizId);
        const record = quizRecords.find((r) => r.quiz_id === s.quizId);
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
        const submitTime = isDone && attempt.finished_at ? new Date(attempt.finished_at).toLocaleString("id-ID") : "-";

        const startStr = formatUTC(s.start_time || new Date(new Date(s.deadline).getTime() - 3600000));
        const endStr = formatUTC(s.deadline);

        icsLines.push("BEGIN:VEVENT");
        icsLines.push(`UID:quiz-schedule-${s.id}@sekti.web.id`);
        icsLines.push(`DTSTAMP:${nowStr}`);
        icsLines.push(`DTSTART:${startStr}`);
        icsLines.push(`DTEND:${endStr}`);
        icsLines.push(`SUMMARY:${escapeText("[QUIZ] " + s.quiz.title)}`);

        let desc = `Aktivitas: Quiz\nStatus: ${isDone ? "Selesai" : "Belum dikerjakan"}\nDeadline: ${new Date(s.deadline).toLocaleString("id-ID")}`;
        if (isDone) {
          desc += `\nNilai: ${nilai}\nXP: +${xp} XP\nScore Akhir: ${score}\nWaktu Pengumpulan: ${submitTime}`;
        }
        icsLines.push(`DESCRIPTION:${escapeText(desc)}`);
        icsLines.push("END:VEVENT");
      }
    });

    // 2. Process Coding Submissions
    submissionsForCal.forEach((s) => {
      if (s.submitted_at && s.question?.taskDefinition) {
        const w = weeks.find((wk) => wk.codingTaskDefinition?.id === s.question.taskDefinition.id);
        const gamifRecord = codingRecords.find((r) => r.week_id === w?.id);

        const isDone = ["GRADED", "SUBMITTED"].includes(s.status);
        const nilai = s.grade !== null ? s.grade : "Belum tersedia";
        const score = s.grade !== null ? (gamifRecord ? gamifRecord.total_score : s.grade * 10) : 0;
        const xp = s.grade !== null ? (gamifRecord ? gamifRecord.total_xp_earned : Math.round(s.grade * 0.5) + (gamifRecord?.speed_bonus ?? 5)) : 0;
        const submitTime = s.submitted_at ? new Date(s.submitted_at).toLocaleString("id-ID") : "-";

        const startStr = formatUTC(s.submitted_at);
        const endStr = formatUTC(new Date(new Date(s.submitted_at).getTime() + 1800000)); // +30 mins

        icsLines.push("BEGIN:VEVENT");
        icsLines.push(`UID:coding-submission-${s.id}@sekti.web.id`);
        icsLines.push(`DTSTAMP:${nowStr}`);
        icsLines.push(`DTSTART:${startStr}`);
        icsLines.push(`DTEND:${endStr}`);
        icsLines.push(`SUMMARY:${escapeText("[TUGAS CODING] " + s.question.taskDefinition.title)}`);

        let desc = `Aktivitas: Tugas Coding\nStatus: ${isDone ? "Selesai" : "Sedang dikerjakan"}`;
        if (isDone) {
          desc += `\nNilai: ${nilai}\nXP: +${xp} XP\nScore Akhir: ${score}\nWaktu Pengumpulan: ${submitTime}`;
        }
        icsLines.push(`DESCRIPTION:${escapeText(desc)}`);
        icsLines.push("END:VEVENT");
      }
    });

    // 3. Process Materials Progress
    materialProgressForCal.forEach((m) => {
      if (m.completed_at && m.material) {
        const startStr = formatUTC(m.completed_at);
        const endStr = formatUTC(new Date(new Date(m.completed_at).getTime() + 900000)); // +15 mins

        icsLines.push("BEGIN:VEVENT");
        icsLines.push(`UID:material-progress-${m.user_id}-${m.material_slug}@sekti.web.id`);
        icsLines.push(`DTSTAMP:${nowStr}`);
        icsLines.push(`DTSTART:${startStr}`);
        icsLines.push(`DTEND:${endStr}`);
        icsLines.push(`SUMMARY:${escapeText("[MATERI] " + m.material.title)}`);
        icsLines.push(`DESCRIPTION:${escapeText(`Aktivitas: Materi\nStatus: Selesai\nWaktu Selesai: ${new Date(m.completed_at).toLocaleString("id-ID")}\nXP: +10 XP\nScore: 50`)}`);
        icsLines.push("END:VEVENT");
      }
    });

    icsLines.push("END:VCALENDAR");

    const icsContent = icsLines.join("\r\n");

    return new Response(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="sekti_calendar.ics"`
      }
    });

  } catch (error) {
    console.error("Calendar Export API Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

