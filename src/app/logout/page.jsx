"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import { Center, Loader, Stack, Text } from "@mantine/core";
import { buildActorFromUser, fetchTransport, logoutStatement, sendWithQueue } from "@/lib/xapi-helpers";
import { clearXapiSessionId, getCurrentXapiSessionId } from "@/lib/xapi-session";
import { Suspense } from "react";

function LogoutPageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("returnTo") || "/auth/login";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const sessionId = getCurrentXapiSessionId();
        if (sessionId) {
          const meRes = await fetch("/api/me", { credentials: "include" });
          const me = await meRes.json().catch(() => null);
          const profile = me?.user;
          if (profile?.id) {
            const homePage = typeof window !== "undefined" ? window.location.origin : undefined;
            const actor = buildActorFromUser(
              {
                id: profile.id,
                email: profile.email ?? undefined,
                name: profile.full_name ?? profile.name ?? undefined,
              },
              homePage
            );
            await sendWithQueue([logoutStatement(actor, sessionId)], fetchTransport("/api/xapi"));
          }
        }
      } catch (err) {
        console.warn("xAPI logout statement failed", err);
      } finally {
        clearXapiSessionId();
      }
      try {
        await supabase.auth.signOut();
      } finally {
        if (!cancelled) router.replace(returnTo);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [returnTo, router]);

  return (
    <Center mih="60svh">
      <Stack align="center" gap="sm">
        <Loader color="teal" size="md" />
        <Text c="dimmed">Sedang logout...</Text>
      </Stack>
    </Center>
  );
}

// Bungkus dengan Suspense untuk CSR
export default function LogoutPage() {
  return (
    <Suspense fallback={<Text>Loading...</Text>}>
      <LogoutPageContent />
    </Suspense>
  );
}
