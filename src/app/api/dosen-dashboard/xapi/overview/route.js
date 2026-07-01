import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { prisma } from "@/lib/prisma";
import { fetchXapiOverview, clampDays } from "@/lib/xapi/xapiAnalytics";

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
}

export async function GET(request) {
  try {
    await authorizeDosen();

    const url = new URL(request.url);
    const daysParam = url.searchParams.get("days");
    const classParam = url.searchParams.get("class") || undefined;
    const weekParam = url.searchParams.get("week") || undefined;
    const verbParam = url.searchParams.get("verb") || undefined;

    const windowDays = clampDays(daysParam, 14);

    const overview = await fetchXapiOverview({
      windowDays,
      className: classParam,
      week: weekParam,
      verb: verbParam,
    });
    return NextResponse.json(overview);
  } catch (error) {
    const message = error?.message ?? "Gagal mengambil analitik xAPI";
    const status =
      message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 500;

    return NextResponse.json(
      {
        error: message,
      },
      { status }
    );
  }
}

