// src/app/api/courses/route.js
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ROLES, checkRole } from "@/lib/roles";

export async function POST(request) {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      async get(name) {
        return cookieStore.get(name)?.value;
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const profile = await prisma.users.findUnique({ where: { id: user.id }, select: { role: true } });
  const role = profile?.role?.toLowerCase();
  if (!checkRole(role, [ROLES.ADMIN, ROLES.DOSEN])) return new Response("Forbidden", { status: 403 });

  // Proceed with course creation...
}

