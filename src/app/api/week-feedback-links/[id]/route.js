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

export async function PATCH(request, context) {
  try {
    const auth = await ensureAuthorized();
    if (auth.error) return auth.error;

    const params = await context?.params;
    const rawId = params?.id;
    const id = Number(Array.isArray(rawId) ? rawId[0] : rawId);

    if (!Number.isFinite(id)) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const title = body?.title != null ? String(body.title).trim() : undefined;
    const url = body?.url != null ? String(body.url).trim() : undefined;
    const description = body?.description !== undefined ? String(body.description) : undefined;
    const class_name = body?.class_name !== undefined ? String(body.class_name) : undefined;
    const is_active = body?.is_active !== undefined ? Boolean(body.is_active) : undefined;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (url !== undefined) updateData.url = url;
    if (description !== undefined) updateData.description = description;
    if (class_name !== undefined) updateData.class_name = class_name;
    if (is_active !== undefined) updateData.is_active = is_active;

    const updated = await prisma.weekFeedbackLink.update({ where: { id }, data: updateData });
    return NextResponse.json({ link: updated });
  } catch (error) {
    console.error(`PATCH /api/week-feedback-links/[id] error:`, error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  try {
    const auth = await ensureAuthorized();
    if (auth.error) return auth.error;

    const params = await context?.params;
    const rawId = params?.id;
    const id = Number(Array.isArray(rawId) ? rawId[0] : rawId);

    if (!Number.isFinite(id)) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }

    await prisma.weekFeedbackLink.delete({ where: { id } });
    return NextResponse.json({ message: "Link deleted" });
  } catch (error) {
    console.error(`DELETE /api/week-feedback-links/[id] error:`, error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
