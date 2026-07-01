import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

async function getAuthenticatedUser() {
  const cookieStore = cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      async get(name) {
        return cookieStore.get(name)?.value;
      },
    },
  });
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw Object.assign(new Error(error?.message || "Unauthorized"), { status: 401 });
  }
  return user;
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    
    const submissions = await prisma.codingTaskSubmission.findMany({
      where: { user_id: user.id },
      orderBy: { submitted_at: 'asc' },
      select: {
        compile_count: true,
        retry_count: true,
        error_count: true,
        time_spent_sec: true,
        submitted_at: true,
        total_score: true
      }
    });

    const stats = {
      total_retries: submissions.reduce((acc, s) => acc + (s.retry_count || 0), 0),
      total_compiles: submissions.reduce((acc, s) => acc + (s.compile_count || 0), 0),
      total_errors: submissions.reduce((acc, s) => acc + (s.error_count || 0), 0),
      total_time_spent_sec: submissions.reduce((acc, s) => acc + (s.time_spent_sec || 0), 0),
      total_submissions: submissions.length,
    };

    // Derived stats
    stats.error_rate = stats.total_compiles > 0 ? (stats.total_errors / stats.total_compiles * 100).toFixed(1) : 0;
    stats.avg_speed_sec = stats.total_submissions > 0 ? (stats.total_time_spent_sec / stats.total_submissions).toFixed(0) : 0;

    // Trend data for charts (last 10 submissions)
    const trend = submissions.slice(-10).map(s => ({
      date: s.submitted_at ? new Date(s.submitted_at).toLocaleDateString() : 'N/A',
      compiles: s.compile_count || 0,
      errors: s.error_count || 0,
      score: s.total_score || 0
    }));

    return NextResponse.json({ stats, trend });
  } catch (error) {
    console.error("Error fetching behaviour stats:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: error.status || 500 });
  }
}

