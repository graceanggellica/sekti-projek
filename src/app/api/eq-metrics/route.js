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

    const eqMetrics = await prisma.eqMetrics.findUnique({
      where: { user_id: userId },
    });

    if (!eqMetrics) {
      return NextResponse.json(
        {
          userId,
          performance: null,
          metrics: null,
          message: "EQ metrics not found for this user.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      userId,
      performance: eqMetrics.performance,
      metrics: eqMetrics,
    });
  } catch (error) {
    const status = error?.status || 500;
    if (status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status });
    }
    console.error("GET /api/eq-metrics error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}


