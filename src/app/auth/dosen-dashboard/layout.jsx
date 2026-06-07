import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import DosenDashboardClientLayout from "./DosenDashboardClientLayout";

export default async function DosenDashboardLayout({ children }) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        async get(name) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );

  const { data, error } = await supabase.auth.getUser();
  const user = data?.user;

  if (!user) {
    redirect("/auth/login");
  }

  let role = null;
  try {
    const userProfile = await prisma.users.findUnique({
      where: { id: user.id },
      select: { role: true },
    });

    if (userProfile && userProfile.role) {
      role = userProfile.role;
    } else {
      role = user.raw_user_meta_data?.role || null;
    }
  } catch (error) {
    console.error("[ Server ] Gagal query ke Prisma di layout dosen:", error);
    role = user.raw_user_meta_data?.role || null;
  }

  // Jika MAHASISWA mencoba masuk ke dashboard dosen, alihkan ke dashboard mahasiswa
  if (role === "MAHASISWA") {
    redirect("/auth/dashboard");
  }

  return <DosenDashboardClientLayout>{children}</DosenDashboardClientLayout>;
}
