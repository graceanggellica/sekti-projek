import LoginForm from "@/components/auth/LoginForm";
import { Group, Text } from "@mantine/core";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { RegisterLinkXapi } from "@/components/auth/LoginPageClient";
import { LoginPageClient } from "@/components/auth/LoginPageWrapper";

export const dynamic = 'force-static';
export default async function LoginPage() {
  const cookieStore = await cookies();
  // Cari cookie token supabase. Biasanya diawali dengan 'sb-'.
  const allCookies = cookieStore.getAll();
  const hasSupabaseCookie = allCookies.some(cookie => cookie.name.startsWith('sb-'));

  let user = null;
  if (hasSupabaseCookie) {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: {
        async get(name) {
          return cookieStore.get(name)?.value;
        },
      },
    });

    const { data, error } = await supabase.auth.getUser();
    if (!error) {
      user = data?.user;
    }
  }

  if (user) {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || ""}/api/me`, { cache: "no-store" });
      const me = await res.json();
      const role = me?.user?.role || "mahasiswa";
      const dest = role === "dosen" || role === "admin" ? "/auth/dosen-dashboard" : "/auth/dashboard";
      redirect(dest);
    } catch {
      redirect("/auth/dashboard");
    }
  }

  // BAGIAN TAMPILAN (UI)
  return (
    <LoginPageClient>
      <LoginForm />

      <Group justify="center" mt="xl" gap={5}>
        <Text size="sm" c="dimmed">
          Belum punya akun?
        </Text>
        <RegisterLinkXapi href="/auth/register">
          <Text
            size="sm"
            c="teal.6"
            fw={600}
            className="link-hover"
            style={{ cursor: "pointer", textDecoration: "none" }}
            component="span"
          >
            Daftar sekarang
          </Text>
        </RegisterLinkXapi>
      </Group>
    </LoginPageClient>
  );
}
