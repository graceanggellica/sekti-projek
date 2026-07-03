// src/hooks/useXapiTracking.ts

"use client";

// ⚠️ xAPI DINONAKTIFKAN TOTAL — semua fungsi tracking adalah no-op.
// Tidak ada network request yang dikirim ke /api/xapi.
// Untuk mengaktifkan kembali: restore file ini dari git (git checkout src/hooks/useXapiTracking.ts)

import { useCallback } from "react";
import { useUser } from "@/hooks/useUser";

/**
 * Hook untuk melacak aktivitas xAPI dari komponen UI.
 * ⚠️ Saat ini DINONAKTIFKAN — semua fungsi adalah no-op (tidak melakukan apa-apa).
 */
export function useXapiTracking() {
  const { user } = useUser();
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  const noop = useCallback((..._args: unknown[]) => {}, []);

  return {
    trackPageView:                  noop,
    trackInteraction:               noop,
    trackFocus:                     noop,
    trackQuizAttempt:               noop,
    trackMaterialInitialized:       noop,
    trackSlideChanged:              noop,
    trackPdfDownload:               noop,
    trackMaterialCompleted:         noop,
    trackQuestionAnswered:          noop,
    trackQuizCompleted:             noop,
    trackQuizNavigated:             noop,
    trackTaskSubmissionInitiated:   noop,
    trackTaskSubmitted:             noop,
    trackTaskSubmissionFailed:      noop,
    trackFileSelected:              noop,
    trackFeedbackSubmitted:         noop,
    trackFeedbackFailed:            noop,
    trackWorkspaceCreated:          noop,
    trackWorkspaceUpdated:          noop,
    trackWorkspaceDeleted:          noop,
    trackInputChange:               noop,
    trackCodeExecuted:              noop,
    trackCodeChange:                noop,
    trackAiAssistRequest:           noop,
    trackAiAssistResponse:          noop,
    trackAiAutocomplete:            noop,
    trackProfileUpdate:             noop,
    trackUserRegistered:            noop,
    trackLoginSuccess:              noop,
    trackLoginFailure:              noop,
    trackCustomEvent:               noop,
    trackRegistrationFailure:       noop,
    trackAnonymousPageView:         noop,
    trackAnonymousInteraction:      noop,
    isReady: !!user,
  };
}
