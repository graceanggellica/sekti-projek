import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import IdleLogout from "@/components/auth/IdleLogout";
import AppNavbar from "@/components/AppNavbar";

export default async function ProfileLayout({ children }) {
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

  return (
    <>
      <AppNavbar />
      <IdleLogout idleMinutes={30} warningSeconds={60} />
      {/* Global gradient background wrapper for all profile pages */}
      <div
        style={{
          minHeight: "calc(100svh - 64px)",
          backgroundColor: "#ffffff",
        }}
      >
        {children}
      </div>
    </>
  );
}
