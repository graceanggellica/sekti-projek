import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSbClient } from "@supabase/supabase-js";

// Mengambil form_link berdasarkan week_key, className, dan user_id
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const weekKey = searchParams.get("week_key"); // "week-1" misalnya
    const className = searchParams.get("className"); // "A"

    // Cek apakah weekKey dan className ada
    if (!weekKey || !className) {
      return Response.json({ error: "week_key dan className diperlukan" }, { status: 400 });
    }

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
      error,
    } = await supabase.auth.getUser();
    if (error) return Response.json({ error: error.message }, { status: 401 });
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // Log user info to ensure user is authenticated
    console.log("Authenticated user:", user);

    // Ambil form_link berdasarkan user_id, week_key, dan className
    const formLink = await prisma.weekFeedback.findFirst({
      where: {
        week_id: Number(weekKey.replace("week-", "")), // Convert "week-1" menjadi 1
        user_id: user.id, // Pastikan sesuai dengan user yang sedang login
        form_link: { not: null }, // Pastikan form_link tidak null
      },
      include: {
        user: {
          select: {
            mahasiswa: {
              select: {
                className: true, // Ambil className dari mahasiswa yang terhubung dengan user
              },
            },
          },
        },
      },
    });

    console.log("formLink data:", formLink); // Debug log formLink data

    if (formLink && formLink.user?.mahasiswa?.className === className) {
      return Response.json({ form_link: formLink.form_link }, { status: 200 });
    }

    return Response.json({ error: "Form link tidak ditemukan untuk week, class, dan user yang diberikan" }, { status: 404 });
  } catch (err) {
    console.error("GET /api/formFeedbacks error:", err);
    return Response.json({ error: err?.message || "Gagal mengambil form link" }, { status: 500 });
  }
}

