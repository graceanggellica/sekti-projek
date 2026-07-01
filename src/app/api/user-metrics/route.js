import { NextResponse } from "next/server";
import { createRouteClient } from "@/lib/supabaseRouteClient";
import { prisma } from "@/lib/prisma";

async function getAuthenticatedUserId() {
  const supabase = await createRouteClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw Object.assign(new Error(error?.message || "Unauthorized"), { status: 401 });
  }

  return user.id;
}

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();

    const metrics = await prisma.userMetrics.findUnique({
      where: { user_id: userId },
    });

    if (!metrics) {
      return NextResponse.json(
        {
          userId,
          performance: null,
          metrics: null,
          message: "Performance metrics not found for this user.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      userId,
      performance: metrics.performance,
      metrics,
    });
  } catch (error) {
    const status = error?.status || 500;
    if (status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status });
    }
    console.error("GET /api/user-metrics error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}


