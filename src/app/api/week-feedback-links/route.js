import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

const AUTHORIZED_ROLES = ["DOSEN", "ADMIN"];

async function ensureAuthorized() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name) {
          return cookieStore.get(name)?.value;
        },
      },
    },
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const me = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  if (!me || !AUTHORIZED_ROLES.includes(String(me.role))) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { user, role: String(me.role) };
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const weekIdParam = searchParams.get("week_id");
    const weekSlugParam = searchParams.get("week_slug");
    const classNameParam = searchParams.get("class_name");
    const includeInactive = String(searchParams.get("include_inactive") || "false").toLowerCase() === "true";

    const where = {};

    if (weekIdParam) {
      const parsed = Number(weekIdParam);
      if (!Number.isFinite(parsed)) {
        return NextResponse.json({ error: "week_id harus berupa angka" }, { status: 400 });
      }
      where.week_id = parsed;
    }

    if (weekSlugParam) {
      where.week = { slug: weekSlugParam };
    }

    if (classNameParam) {
      where.class_name = classNameParam;
    }

    if (!includeInactive) {
      where.is_active = true;
    }

    const links = await prisma.weekFeedbackLink.findMany({
      where,
      orderBy: [{ week_id: "asc" }, { id: "asc" }],
      include: {
        week: { select: { id: true, order: true, slug: true, title: true } },
      },
    });

    return NextResponse.json({ links });
  } catch (error) {
    console.error("GET /api/week-feedback-links error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const auth = await ensureAuthorized();
    if (auth.error) return auth.error;

    const body = await request.json();
    const week_id = body?.week_id != null ? Number(body.week_id) : null;
    const title = (body?.title || "").trim();
    const url = (body?.url || "").trim();
    const description = body?.description != null ? String(body.description) : null;
    const class_name = body?.class_name != null ? String(body.class_name) : null;
    const is_active = body?.is_active == null ? true : Boolean(body.is_active);

    if (!Number.isFinite(week_id)) {
      return NextResponse.json({ error: "week_id wajib dan harus berupa angka" }, { status: 400 });
    }

    if (!title) {
      return NextResponse.json({ error: "title wajib" }, { status: 400 });
    }

    if (!url) {
      return NextResponse.json({ error: "url wajib" }, { status: 400 });
    }

    const weekExists = await prisma.week.findUnique({ where: { id: week_id }, select: { id: true } });
    if (!weekExists) {
      return NextResponse.json({ error: "Week not found" }, { status: 404 });
    }

    const created = await prisma.weekFeedbackLink.create({
      data: {
        week_id,
        title,
        url,
        description,
        class_name,
        is_active,
      },
    });

    return NextResponse.json({ link: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/week-feedback-links error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

