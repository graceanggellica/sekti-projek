"use client";

import { useCallback, useEffect, useRef } from "react";

import { activity, localIsoWithOffset, XAPI_VERBS } from "@/lib/xapi-helpers";
import { LOCAL_TIMESTAMP_EXTENSION, SESSION_ID_EXTENSION } from "@/lib/xapi-constants";

const DEFAULT_OBJECT_TYPE = "http://adlnet.gov/expapi/activities/interaction";
const TYPING_FLUSH_DELAY_MS = 2000;

export function useWorkspaceTelemetry({
  trackCustomEvent,
  trackPageView,
  user,
  workspaceId,
  projectId,
  workspaceTitle,
  defaultWorkspaceTitle,
  getEditorPosition,
}) {
  const typingTimerRef = useRef(null);
  const lastTypedRef = useRef({ file: null, bytes: 0 });
  const launchedEventSentRef = useRef(false);

  const sendEvent = useCallback(
    (verbId, objPath, name, type = DEFAULT_OBJECT_TYPE, contextExt = {}, result) => {
      trackCustomEvent((actor, sessionId) => {
        const origin = typeof window !== "undefined" ? window.location.origin : "https://app.example.com";
        const isAbs = /^https?:\/\//i.test(String(objPath || ""));
        const objectId = isAbs ? objPath : `${origin}${objPath || ""}`;
        return {
          actor,
          verb: { id: verbId },
          object: activity(objectId, name, type),
          ...(result ? { result } : {}),
          context: {
            extensions: {
              ...(sessionId ? { [SESSION_ID_EXTENSION]: sessionId } : {}),
              [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
              ...contextExt,
            },
          },
        };
      });
    },
    [trackCustomEvent]
  );

  useEffect(() => {
    if (launchedEventSentRef.current) return;
    if (!user?.id) return;
    sendEvent(
      XAPI_VERBS.launched,
      "/auth/dashboard/workspace/editor",
      "Buka Workspace Code Editor",
      "http://adlnet.gov/expapi/activities/lesson"
    );
    launchedEventSentRef.current = true;
  }, [sendEvent, user?.id]);

  useEffect(() => {
    if (!workspaceId && !projectId) return;
    const label =
      workspaceTitle && workspaceTitle !== defaultWorkspaceTitle
        ? `Workspace Editor - ${workspaceTitle}`
        : "Workspace Editor";
    trackPageView(label);
  }, [workspaceId, projectId, workspaceTitle, defaultWorkspaceTitle, trackPageView]);

  const flushTypingEvent = useCallback(() => {
    const { file, bytes } = lastTypedRef.current || {};
    if (!file || !bytes) return;
    sendEvent(
      XAPI_VERBS.progressed,
      `/auth/dashboard/workspace/editor/file/${encodeURIComponent(file)}`,
      `Mengetik di ${file}`,
      "http://adlnet.gov/expapi/activities/resource",
      {
        "https://app.example.com/xapi/ext/fileName": file,
        "https://app.example.com/xapi/ext/bytesTyped": bytes,
        "https://app.example.com/xapi/ext/caret": getEditorPosition?.() || null,
      }
    );
    lastTypedRef.current = { file: null, bytes: 0 };
  }, [getEditorPosition, sendEvent]);

  const scheduleTypingFlush = useCallback(() => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(flushTypingEvent, TYPING_FLUSH_DELAY_MS);
  }, [flushTypingEvent]);

  useEffect(
    () => () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    },
    []
  );

  const recordTypingDelta = useCallback(
    (file, delta) => {
      if (!file || !delta || delta <= 0) return;
      const last = lastTypedRef.current;
      if (!last.file || last.file !== file) {
        flushTypingEvent();
        lastTypedRef.current = { file, bytes: 0 };
      }
      lastTypedRef.current.bytes += delta;
      scheduleTypingFlush();
    },
    [flushTypingEvent, scheduleTypingFlush]
  );

  return {
    sendEvent,
    flushTypingEvent,
    recordTypingDelta,
  };
}

