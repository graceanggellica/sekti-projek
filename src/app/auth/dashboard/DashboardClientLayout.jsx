// src/app/auth/dashboard/DashboardClientLayout.jsx

"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useXapiTracking } from "@/hooks/useXapiTracking";

// 1. Import komponen UI murni, bukan pembungkus server
import Navbar from "@/components/Navbar";
import DosenDashboardNavbar from "@/components/dosen-dashboard/DosenDashboardNavbar";
import IdleLogout from "@/components/auth/IdleLogout";
import { Toaster } from "react-hot-toast";

// 2. Terima props user, role, dan profile dari server
export default function DashboardClientLayout({ user, role, profile, children }) {
  const pathname = usePathname();
  const { trackPageView, isReady } = useXapiTracking();

  useEffect(() => {
    if (isReady) {
      trackPageView(`Halaman Dashboard: ${pathname}`);
    }
  }, [pathname, isReady, trackPageView]);

  return (
    <>
      <div>
        {/* 3. Render Navbar yang sesuai dan berikan props yang diterima */}
        {role === "DOSEN" || role === "ADMIN" ? <DosenDashboardNavbar user={user} profile={profile} /> : <Navbar user={user} profile={profile} />}

        <IdleLogout idleMinutes={30} warningSeconds={60} />
        <Toaster />

        <main 
          className="min-h-[100dvh] flex-1 overflow-y-auto p-8"
          style={{ background: "#f4f5f7" }}
        >
          {children}
        </main>
      </div>
    </>
  );
}
