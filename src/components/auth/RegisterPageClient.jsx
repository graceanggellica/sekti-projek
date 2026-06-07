// src/components/auth/RegisterPageClient.jsx
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useXapiTracking } from "@/hooks/useXapiTracking";

/**
 * Memicu xAPI `pageViewed` saat halaman register dibuka.
 */
export default function RegisterPageClient() {
  const { isReady, trackPageView } = useXapiTracking();

  useEffect(() => {
    if (isReady) {
      trackPageView("Halaman Registrasi");
    }
  }, [isReady, trackPageView]);

  return null;
}

/**
 * Komponen Link ke halaman login yang sudah dilengkapi pelacakan xAPI.
 */
export function LoginLinkXapi({ href, children, ...props }) {
  const { isReady, trackInteraction } = useXapiTracking();

  const handleClick = () => {
    if (isReady) {
      trackInteraction(`${window.location.origin}/auth/login`, "Klik Link: Masuk di sini");
    }
  };

  return (
    <Link href={href} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}
