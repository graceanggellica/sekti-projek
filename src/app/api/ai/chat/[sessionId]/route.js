import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: { get: (name) => cookieStore.get(name)?.value },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not Authenticated");
  return user;
}

// GET: Mengambil detail satu sesi chat dan semua pesannya
export async function GET(req, { params }) {
  try {
    const user = await getAuthenticatedUser();
    const { sessionId } = await params;

    const session = await prisma.aiChatSession.findUnique({
      where: {
        id: sessionId,
      },
      include: {
        messages: {
          orderBy: {
            created_at: "asc", 
          },
        },
      },
    });

    if (!session || session.user_id !== user.id) {
      return NextResponse.json({ error: "Sesi tidak ditemukan atau akses ditolak" }, { status: 404 });
    }

    return NextResponse.json({ session }, { status: 200 });
  } catch (error) {
    console.error("Gagal mengambil detail sesi chat:", error);
    const status = error.message === "Not Authenticated" ? 401 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }
}
