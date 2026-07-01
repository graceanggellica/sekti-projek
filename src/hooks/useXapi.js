"use client";

import { useCallback, useMemo } from "react";

import { useUser } from "@/hooks/useUser";
import { ensureXapiSessionId } from "@/lib/xapi-session";
import {
  buildActorFromUser,
  fetchTransport,
  pageLaunchedStatement,
  sendWithQueue,
} from "@/lib/xapi-helpers";

const resolveHomePage = () => {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return undefined;
};

export function useXapi() {
  const { user } = useUser();

  const homePage = useMemo(() => resolveHomePage(), []);

  const actor = useMemo(() => {
    if (!user?.id) return null;
    const name = user.name || user.full_name || user.user_metadata?.name || undefined;
    const email = user.email || user.user_metadata?.email || undefined;
    return buildActorFromUser({ id: user.id, email, name }, homePage);
  }, [user, homePage]);

  const sessionId = useMemo(() => {
    if (!user?.id) return undefined;
    return ensureXapiSessionId(user.id);
  }, [user?.id]);

  const transport = useMemo(() => fetchTransport("/api/xapi"), []);

  const sendStatements = useCallback(
    async (statements) => {
      if (!actor) return;
      const list = Array.isArray(statements) ? statements : [statements];
      if (!list.length) return;
      await sendWithQueue(list, transport);
    },
    [actor, transport]
  );

  const trackPageView = useCallback(
    async (title, pageUrl, parentUrl) => {
      if (!actor) return;
      const url = pageUrl || (typeof window !== "undefined" ? window.location.href : undefined);
      if (!url) return;
      const statement = pageLaunchedStatement(actor, url, title, parentUrl, sessionId);
      await sendStatements(statement);
    },
    [actor, sessionId, sendStatements]
  );

  return {
    actor,
    sessionId,
    sendStatements,
    trackPageView,
  };
}

