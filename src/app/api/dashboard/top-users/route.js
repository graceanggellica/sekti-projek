// src/app/api/dashboard/top-users/route.js
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { XAPI_VERBS } from "@/lib/xapi-constants";

const RUN_OBJECT_KEYWORD = "/auth/dashboard/workspace/editor/run";
const DEFAULT_LEADERBOARD_CUTOFF = "2025-09-20T23:59:59.999Z";

const parseCutoffDate = (value) => {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  const normalizedValue = isDateOnly ? `${trimmed}T23:59:59.999Z` : trimmed;
  const parsed = new Date(normalizedValue);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userClass = searchParams.get("class");
    const limit = parseInt(searchParams.get("limit")) || 10;

    // Validasi class - hanya DS yang bisa akses
    if (userClass !== "DS") {
      return NextResponse.json(
        {
          error: "Top users feature is only available for DS class",
          message: "Fitur Top Users hanya tersedia untuk kelas DS",
        },
        { status: 403 }
      );
    }

    const queryCutoffDate = searchParams.get("cutoffDate");
    const parsedQueryCutoff = queryCutoffDate ? parseCutoffDate(queryCutoffDate) : null;

    if (queryCutoffDate && !parsedQueryCutoff) {
      return NextResponse.json(
        {
          error: "Invalid cutoffDate parameter",
          message: "Gunakan format tanggal ISO (contoh: 2025-11-08 atau 2025-11-08T23:59:59Z)",
        },
        { status: 400 }
      );
    }

    const parsedEnvCutoff = parseCutoffDate(process.env.LEADERBOARD_CUTOFF_DATE);
    const enforcedCutoff = parsedEnvCutoff || new Date(DEFAULT_LEADERBOARD_CUTOFF);
    const cutoffDate = parsedQueryCutoff ? new Date(Math.min(parsedQueryCutoff.getTime(), enforcedCutoff.getTime())) : enforcedCutoff;

    const dsStudents = await prisma.users.findMany({
      where: {
        role: "MAHASISWA",
        kelas: userClass,
      },
      select: {
        id: true,
        name: true,
        email: true,
        kelas: true,
        mahasiswa: {
          select: {
            nim: true,
            // avatarDataUrl dikecualikan — kolom base64 besar, sumber egress
          },
        },
      },
    });

    if (dsStudents.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        meta: {
          total: 0,
          class: userClass,
          generatedAt: new Date().toISOString(),
          cutoffDate: cutoffDate.toISOString(),
          scoring: "raw-sum",
        },
      });
    }

    const studentIds = dsStudents.map((user) => user.id);

    // Jalankan query secara berurutan agar tidak kehabisan koneksi pool
    const runCountsRaw = await prisma.xapiStatement.groupBy({
      by: ["user_id"],
      where: {
        user_id: { in: studentIds },
        verb_id: XAPI_VERBS.completed,
        object_id: { contains: RUN_OBJECT_KEYWORD },
        result: {
          path: ["success"],
          equals: true,
        },
        timestamp: { lte: cutoffDate },
      },
      _count: { _all: true },
    });

    const workspaceCountsRaw = await prisma.workspaceProject.groupBy({
      by: ["owner_id"],
      where: {
        owner_id: { in: studentIds },
        created_at: { lte: cutoffDate },
      },
      _count: { _all: true },
    });

    const aiFeedbackCountsRaw = await prisma.aiAutomatedFeedback.groupBy({
      by: ["user_id"],
      where: {
        user_id: { in: studentIds },
        created_at: { lte: cutoffDate },
      },
      _count: { _all: true },
    });

    const runCountMap = new Map(runCountsRaw.map((row) => [row.user_id, row._count._all]));
    const workspaceCountMap = new Map(workspaceCountsRaw.map((row) => [row.owner_id, row._count._all]));
    const aiFeedbackCountMap = new Map(aiFeedbackCountsRaw.map((row) => [row.user_id, row._count._all]));

    const scoredUsers = dsStudents.map((user) => {
      const runCount = runCountMap.get(user.id) ?? 0;
      const workspaceCount = workspaceCountMap.get(user.id) ?? 0;
      const aiFeedbackCount = aiFeedbackCountMap.get(user.id) ?? 0;
      const totalScore = runCount + workspaceCount + aiFeedbackCount;

      return {
        id: user.id,
        name: user.name,
        nim: user.mahasiswa?.nim || null,
        email: user.email,
        class: user.kelas,
        runCount,
        workspaceCount,
        aiFeedbackCount,
        totalScore,
        activityCount: totalScore, // Backwards compatibility for legacy consumers
        avatar: user.mahasiswa?.avatarDataUrl || null,
      };
    });

    const sortedUsers = scoredUsers
      .sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
        if (b.aiFeedbackCount !== a.aiFeedbackCount) return b.aiFeedbackCount - a.aiFeedbackCount;
        if (b.runCount !== a.runCount) return b.runCount - a.runCount;
        if (b.workspaceCount !== a.workspaceCount) return b.workspaceCount - a.workspaceCount;
        return a.name.localeCompare(b.name || "");
      })
      .slice(0, limit)
      .map((user, index) => ({
        ...user,
        rank: index + 1,
      }));

    return NextResponse.json({
      success: true,
      data: sortedUsers,
      meta: {
        total: sortedUsers.length,
        class: userClass,
        generatedAt: new Date().toISOString(),
        cutoffDate: cutoffDate.toISOString(),
        scoring: "raw-sum",
      },
    });
  } catch (error) {
    console.error("Top Users API Error:", error);
    if (error.message?.includes("Timed out fetching a new connection")) {
      return NextResponse.json(
        {
          error: "Database connection pool timeout",
          message: "Server sedang sibuk. Coba lagi dalam beberapa saat.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        error: "Failed to fetch top users",
        message: error.message,
      },
      { status: 500 }
    );
  }
}

