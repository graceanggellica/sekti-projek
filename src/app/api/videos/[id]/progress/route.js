// src/app/api/videos/[id]/progress/route.js

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

async function authorizeDosen() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get: (name) => cookieStore.get(name)?.value,
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Unauthorized");
  }

  const me = await prisma.users.findUnique({
    where: { id: user.id },
    select: { role: true },
  });

  if (!me || !["DOSEN", "ADMIN"].includes(String(me.role))) {
    throw new Error("Forbidden");
  }

  return user;
}

const determineStatus = (progress) => {
  if (!progress) return "NOT_STARTED";
  if (progress.completed_at) return "COMPLETED";
  return "IN_PROGRESS";
};

export async function GET(request, context) {
  try {
    await authorizeDosen();

    const params = await Promise.resolve(context.params);
    let incomingId = params?.id;

    if (!incomingId) {
      return NextResponse.json(
        { error: "Parameter ID video diperlukan" },
        { status: 400 }
      );
    }

    const videoSelect = {
      id: true,
      title: true,
      description: true,
      url: true,
      durationSec: true,
      className: true,
      created_at: true,
      weeks: {
        select: {
          slug: true,
        },
      },
    };

    let video = await prisma.video.findUnique({
      where: { id: incomingId },
      select: videoSelect,
    });

    if (!video) {
      const week = await prisma.week.findUnique({
        where: { slug: incomingId },
        select: { video_id: true },
      });

      if (!week?.video_id) {
        return NextResponse.json(
          { error: "Video tidak ditemukan" },
          { status: 404 }
        );
      }

      incomingId = week.video_id;
      video = await prisma.video.findUnique({
        where: { id: incomingId },
        select: videoSelect,
      });

      if (!video) {
        return NextResponse.json(
          { error: "Video tidak ditemukan" },
          { status: 404 }
        );
      }
    }

    const allStudents = await prisma.users.findMany({
      where: { role: "MAHASISWA" },
      include: { mahasiswa: true },
      orderBy: { mahasiswa: { nim: "asc" } },
    });

    const progressRecords = await prisma.userVideoProgress.findMany({
      where: { video_id: incomingId },
    });

    const progressMap = new Map();
    progressRecords.forEach((record) => {
      progressMap.set(record.user_id, record);
    });

    const studentProgress = allStudents.map((student) => {
      const progress = progressMap.get(student.id);
      const status = determineStatus(progress);

      const userName = student.name || "Unknown User";
      const watchSeconds = progress?.time_watched_sec ?? 0;
      const percentage = video.durationSec
        ? Math.min(100, Math.round((watchSeconds / video.durationSec) * 100))
        : progress?.completed_at
        ? 100
        : 0;

      return {
        studentId: student.id,
        name: userName,
        nim: student.mahasiswa?.nim || null,
        kelas: student.mahasiswa?.className || "N/A",
        status,
        watchPercentage: progress?.completed_at ? 100 : percentage,
        lastWatchedAt: progress?.updated_at ?? progress?.completed_at ?? null,
        timeWatchedSec: watchSeconds || null,
      };
    });

    const statistics = (() => {
      if (studentProgress.length === 0) return null;

      const totalCompletion = studentProgress.reduce(
        (acc, student) => acc + (student.watchPercentage ?? 0),
        0
      );

      const counts = studentProgress.reduce(
        (acc, student) => {
          acc[student.status] = (acc[student.status] || 0) + 1;
          return acc;
        },
        {
          COMPLETED: 0,
          IN_PROGRESS: 0,
          NOT_STARTED: 0,
        }
      );

      return {
        averageCompletion: Number(
          (totalCompletion / studentProgress.length).toFixed(1)
        ),
        completed: counts.COMPLETED,
        inProgress: counts.IN_PROGRESS,
        notStarted: counts.NOT_STARTED,
        totalStudents: studentProgress.length,
      };
    })();

    return NextResponse.json({
      video: {
        id: video.id,
        title: video.title,
        description: video.description,
        url: video.url,
        durationSec: video.durationSec,
        className: video.className,
        publishedAt: video.created_at,
        weekSlugs: video.weeks?.map((week) => week.slug).filter(Boolean) ?? [],
      },
      studentProgress,
      statistics,
    });
  } catch (err) {
    const message = err.message || "Gagal mengambil data progres video";
    const status =
      message === "Unauthorized"
        ? 401
        : message === "Forbidden"
        ? 403
        : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
