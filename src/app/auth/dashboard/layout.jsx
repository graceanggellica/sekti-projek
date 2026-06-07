// src/app/auth/dashboard/layout.jsx

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { withPrismaRetry } from "@/lib/prisma";
import DashboardClientLayout from "./DashboardClientLayout";

export default async function DashboardLayout({ children }) {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      async get(name) {
        return cookieStore.get(name)?.value;
      },
    },
  });

  const { data, error } = await supabase.auth.getUser();
  const user = data?.user;

  if (!user) {
    redirect("/auth/login");
  }

  // --- LOGIKA PENGAMBILAN ROLE YANG DIPERBAIKI ---
  let role = null;
  try {
    // 1. Coba ambil dari tabel 'users' via Prisma dengan retry otomatis
    const userProfile = await withPrismaRetry((db) =>
      db.users.findUnique({
        where: { id: user.id },
        select: { role: true },
      })
    );

    if (userProfile && userProfile.role) {
      role = userProfile.role;
    } else {
      // 2. Jika tidak ada, gunakan fallback ke metadata Supabase Auth
      console.warn(`[ Server ] Profil di tabel 'users' tidak ditemukan untuk user ID: ${user.id}. Menggunakan fallback ke metadata.`);
      role = user.user_metadata?.role || null;
    }
  } catch (error) {
    // 3. Jika Prisma error (misal: koneksi DB gagal), tetap gunakan fallback.
    console.warn("[ Server ] Gagal query ke Prisma di layout (menggunakan fallback):", error.message);
    role = user.user_metadata?.role || null;
  }

  // Peringatan jika role tetap tidak ditemukan, fallback ke MAHASISWA agar dashboard murni dapat dibuka
  if (!role) {
    console.error(`[ Server ] KRITIS: Role tidak dapat ditentukan untuk user ID: ${user.id}. Defaulting to 'MAHASISWA'.`);
    role = "MAHASISWA";
  }
  // --- AKHIR PERBAIKAN ---

  if (role === "DOSEN" || role === "ADMIN") {
    redirect("/auth/dosen-dashboard");
  }

  return <DashboardClientLayout role={role}>{children}</DashboardClientLayout>;
}
