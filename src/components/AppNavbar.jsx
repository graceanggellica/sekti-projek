// Server wrapper to hydrate Navbar with initial user data from Prisma
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { prisma } from '@/lib/prisma';
import Navbar from '@/components/Navbar';
import DosenDashboardNavbar from '@/components/dosen-dashboard/DosenDashboardNavbar';

export default async function AppNavbar() {
  try {
    const cookieStore = await cookies();
    // Cari cookie token supabase. Biasanya diawali dengan 'sb-'.
    const allCookies = cookieStore.getAll();
    const hasSupabaseCookie = allCookies.some(cookie => cookie.name.startsWith('sb-'));
    
    // Jika tidak ada cookie auth sama sekali, langsung render Navbar kosong tanpa memanggil Supabase.
    if (!hasSupabaseCookie) {
      return <Navbar initialUser={null} />;
    }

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
    if (error) {
      return <Navbar initialUser={null} />;
    }
    const authUser = data?.user;
    if (!authUser) return <Navbar initialUser={null} />;

    const core = await prisma.users.findUnique({
      where: { id: authUser.id },
      select: { id: true, name: true, email: true, role: true, kelas: true, github: true },
    });
    if (!core) return <Navbar initialUser={null} />;

    let roleProfile = null;
    if (core.role === 'MAHASISWA') {
      roleProfile = await prisma.mahasiswa.findUnique({
        where: { user_id: authUser.id },
        // avatarDataUrl dikecualikan — kolom base64 besar, sumber egress
        select: { nim: true, major: true, semester: true, className: true, faculty: true, phone: true },
      });
    } else if (core.role === 'DOSEN') {
      roleProfile = await prisma.dosen.findUnique({
        where: { user_id: authUser.id },
        // avatarDataUrl dikecualikan — kolom base64 besar, sumber egress
        select: { nidn: true, jabatan: true, departemen: true, phone: true },
      });
    }

    const initialUser = {
      id: core.id,
      email: core.email,
      name: core.name,
      full_name: core.name ?? authUser?.user_metadata?.name ?? null,
      role: core.role?.toLowerCase(),
      kelas: core.kelas,
      github: core.github,
      avatarDataUrl: null, // Dikosongkan untuk mengurangi egress
      phone: roleProfile?.phone ?? null,
      nim: roleProfile?.nim ?? null,
      major: roleProfile?.major ?? null,
      semester: roleProfile?.semester ?? null,
      className: roleProfile?.className ?? null,
      faculty: roleProfile?.faculty ?? null,
      nidn: roleProfile?.nidn ?? null,
      jabatan: roleProfile?.jabatan ?? null,
      departemen: roleProfile?.departemen ?? null,
    };

    if (initialUser.role === 'dosen' || initialUser.role === 'admin') {
      return <DosenDashboardNavbar />;
    }

    return <Navbar initialUser={initialUser} />;
  } catch {
    return <Navbar initialUser={null} />;
  }
}
