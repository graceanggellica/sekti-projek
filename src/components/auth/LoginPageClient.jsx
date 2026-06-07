// src/components/auth/LoginPageClient.jsx

"use client";

import { useEffect } from "react";
// Hapus `{ type LinkProps }` dari sini
import Link from "next/link";
import { useXapiTracking } from "@/hooks/useXapiTracking";

/**
 * Memicu xAPI "launched" secara anonim saat halaman login pertama kali dibuka.
 */
export default function LoginPageClient() {
  const { trackAnonymousPageView } = useXapiTracking();

  useEffect(() => {
    trackAnonymousPageView("Halaman Login", window.location.href);
  }, [trackAnonymousPageView]);

  return null;
}

/**
 * Komponen Link yang sudah dilengkapi xAPI tracking untuk interaksi klik (anonim).
 */
// Hapus anotasi tipe dari props
export function RegisterLinkXapi({ href, children, ...props }) {
  const { trackAnonymousInteraction } = useXapiTracking();

  const handleClick = () => {
    trackAnonymousInteraction(href.toString(), "Klik Link: Daftar sekarang");
  };

  return (
    <Link href={href} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}
