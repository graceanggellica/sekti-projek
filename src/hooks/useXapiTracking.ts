// src/hooks/useXapiTracking.ts

"use client";

import { useCallback } from "react";
import { useUser } from "@/hooks/useUser";
import { buildActorFromUser } from "@/lib/xapi-helpers";
import type { XapiActor, XapiStatement } from "@/lib/xapi-helpers";
import { sendXapiStatement } from "@/lib/xapi/client";
import * as statements from "@/lib/xapi/statements";
import { getCurrentXapiSessionId } from "@/lib/xapi-session";

/**
 * Hook modern untuk melacak aktivitas xAPI dari komponen UI.
 */
export function useXapiTracking() {
  const { user, isLoading } = useUser();

  const getActor = useCallback(() => {
    if (isLoading || !user) return null;
    const name = user.name || user.full_name || user.user_metadata?.name || undefined;
    const email = user.email || user.user_metadata?.email || undefined;
    return buildActorFromUser({ id: user.id, email, name });
  }, [user, isLoading]);

  const trackPageView = useCallback(
    (pageTitle: string, pageUrl?: string) => {
      const actor = getActor();
      if (!actor) return;
      const url = pageUrl || window.location.href;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.pageViewedStatement(actor, url, pageTitle, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackInteraction = useCallback(
    (elementId: string, elementName: string, _contextUrl?: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.interactedStatement(actor, elementId, elementName, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackFocus = useCallback(
    (elementId: string, elementName: string, _contextUrl?: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.focusedStatement(actor, elementId, elementName, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackMaterialInitialized = useCallback(
    (materialId: string, materialName: string, slideCount: number) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.materialInitializedStatement(actor, materialId, materialName, slideCount, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackSlideChanged = useCallback(
    (materialId: string, fromIndex: number, toIndex: number, slideCount: number) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.slideChangedStatement(actor, materialId, fromIndex, toIndex, slideCount, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackPdfDownload = useCallback(
    (pdfUrl: string, materialName: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.pdfDownloadInitiatedStatement(actor, pdfUrl, materialName, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackMaterialCompleted = useCallback(
    (materialId: string, materialName: string, slideCount: number) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.materialCompletedStatement(actor, materialId, materialName, slideCount, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  // --- INI ADALAH SATU-SATUNYA VERSI YANG BENAR ---
  const trackQuizAttempt = useCallback(
    (quizId: string, quizName: string, attemptId: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.quizAttemptedStatement(actor, quizId, quizName, attemptId, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackQuestionAnswered = useCallback(
    (quizId: string, questionId: string, questionText: string, response: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.questionAnsweredStatement(actor, quizId, questionId, questionText, response, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackQuizCompleted = useCallback(
    (quizId: string, quizName: string, score: number, maxScore: number, success: boolean, duration: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.quizCompletedStatement(actor, quizId, quizName, score, maxScore, success, duration, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackQuizNavigated = useCallback(
    (quizId: string, fromIndex: number, toIndex: number) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.quizNavigatedStatement(actor, quizId, fromIndex, toIndex, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackTaskSubmissionInitiated = useCallback(
    (taskId: string, taskName: string, projectId: string, submissionUrl: string | null) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.taskSubmissionInitiatedStatement(actor, taskId, taskName, projectId, submissionUrl, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackTaskSubmitted = useCallback(
    (taskId: string, taskName: string, submission: any) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.taskSubmittedStatement(actor, taskId, taskName, submission, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackTaskSubmissionFailed = useCallback(
    (taskId: string, taskName: string, error: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.taskSubmissionFailedStatement(actor, taskId, taskName, error, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackFileSelected = useCallback(
    (feedbackId: string, file: File | null) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const fileInfo = file ? { name: file.name, size: file.size, type: file.type } : null;
      const statement = statements.fileSelectedStatement(actor, feedbackId, fileInfo, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackFeedbackSubmitted = useCallback(
    (feedbackId: string, weekKey: string, file: File) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const fileInfo = { name: file.name, size: file.size, type: file.type };
      const statement = statements.feedbackSubmittedStatement(actor, feedbackId, weekKey, fileInfo, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackFeedbackFailed = useCallback(
    (feedbackId: string, weekKey: string, error: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.feedbackFailedStatement(actor, feedbackId, weekKey, error, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackWorkspaceCreated = useCallback(
    // --- PERUBAHAN DI SINI: Tambahkan parameter 'createdData' ---
    (projectId: string, projectTitle: string, createdData: { title: string; description: string }) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      // --- Teruskan 'createdData' ke statement builder ---
      const statement = statements.workspaceCreatedStatement(actor, projectId, projectTitle, createdData, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackWorkspaceUpdated = useCallback(
    // --- PERUBAHAN DI SINI: Tambahkan parameter 'updatedData' ---
    (projectId: string, projectTitle: string, updatedData: { title: string; description: string }) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      // --- Teruskan 'updatedData' ke statement builder ---
      const statement = statements.workspaceUpdatedStatement(actor, projectId, projectTitle, updatedData, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackWorkspaceDeleted = useCallback(
    // --- PERUBAHAN DI SINI: Tambahkan parameter 'deletedData' ---
    (projectId: string, projectTitle: string, deletedData: { title: string; description: string }) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      // --- Teruskan 'deletedData' ke statement builder ---
      const statement = statements.workspaceDeletedStatement(actor, projectId, projectTitle, deletedData, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackInputChange = useCallback(
    (inputId: string, inputLabel: string, newValue: string, _contextUrl?: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.inputChangedStatement(actor, inputId, inputLabel, newValue, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackCodeExecuted = useCallback(
    (workspaceId: string, activeFile: string, success: boolean) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.codeExecutedStatement(actor, workspaceId, activeFile, success, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackCodeChange = useCallback(
    (workspaceId: string, fileName: string, changeType: "addition" | "deletion", changedText: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.codeChangedStatement(actor, workspaceId, fileName, changeType, changedText, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackAiAssistRequest = useCallback(
    (workspaceId: string, fileName: string, prompt: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.aiAssistRequestedStatement(actor, workspaceId, fileName, prompt, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackAiAssistResponse = useCallback(
    (workspaceId: string, success: boolean, responseLength: number) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.aiAssistRespondedStatement(actor, workspaceId, success, responseLength, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackAiAutocomplete = useCallback(
    (workspaceId: string, fileName: string, suggestion: string) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.aiAutocompleteUsedStatement(actor, workspaceId, fileName, suggestion, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackProfileUpdate = useCallback(
    (profileId: string, updatedFields: string[]) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = statements.profileUpdatedStatement(actor, profileId, updatedFields, sessionId);
      sendXapiStatement(statement);
    },
    [getActor]
  );

  // --- Tambahkan fungsi baru di bawah ini ---
  const trackUserRegistered = useCallback((userId: string, email: string, name?: string) => {
    const homePage = window.location.origin;
    // Buat actor untuk user yang BARU saja dibuat
    const actor = buildActorFromUser({ id: userId, email, name });
    if (!actor) return;

    const sessionId = getCurrentXapiSessionId();
    const statement = statements.userRegisteredStatement(actor, `${homePage}/users/${userId}`, sessionId);
    sendXapiStatement(statement);
  }, []);

  const trackLoginSuccess = useCallback((user: { id: string; email?: string; name?: string }) => {
    if (!user || !user.id) return;
    const actor = buildActorFromUser(user);
    const sessionId = getCurrentXapiSessionId();
    const loginUrl = window.location.href;
    const statement = statements.loggedInStatement(actor, loginUrl, sessionId);
    sendXapiStatement(statement);
  }, []);

  const trackLoginFailure = useCallback((attemptedEmail: string, error: string) => {
    if (!attemptedEmail) return;
    const sessionId = getCurrentXapiSessionId();
    const loginUrl = window.location.href;
    const statement = statements.loginFailedStatement(attemptedEmail, loginUrl, error, sessionId);
    sendXapiStatement(statement);
  }, []);

  const trackCustomEvent = useCallback(
    (
      build:
        | ((actor: XapiActor, sessionId?: string) => Omit<XapiStatement, "id" | "timestamp"> | null | undefined)
        | ((actor: XapiActor, sessionId?: string) => Array<Omit<XapiStatement, "id" | "timestamp">>)
    ) => {
      const actor = getActor();
      if (!actor) return;
      const sessionId = getCurrentXapiSessionId();
      const statement = build(actor, sessionId);
      if (!statement) return;
      if (Array.isArray(statement) && statement.length === 0) return;
      sendXapiStatement(statement);
    },
    [getActor]
  );

  const trackRegistrationFailure = useCallback((attemptedEmail: string, error: string) => {
    // Tidak perlu getActor() karena user belum ada
    if (!attemptedEmail) return;
    const sessionId = getCurrentXapiSessionId();
    const registerUrl = window.location.href;
    const statement = statements.registrationFailedStatement(attemptedEmail, registerUrl, error, sessionId);
    sendXapiStatement(statement);
  }, []);

  return {
    trackPageView,
    trackInteraction,
    trackFocus,
    trackQuizAttempt,
    trackMaterialInitialized,
    trackSlideChanged,
    trackPdfDownload,
    trackMaterialCompleted,
    trackQuestionAnswered,
    trackQuizCompleted,
    trackQuizNavigated,
    trackTaskSubmissionInitiated,
    trackTaskSubmitted,
    trackTaskSubmissionFailed,
    trackFileSelected,
    trackFeedbackSubmitted,
    trackFeedbackFailed,
    trackWorkspaceCreated,
    trackWorkspaceUpdated,
    trackWorkspaceDeleted,
    trackInputChange,
    trackCodeExecuted,
    trackCodeChange,
    trackAiAssistRequest,
    trackAiAssistResponse,
    trackAiAutocomplete,
    trackProfileUpdate,
    trackUserRegistered,
    trackLoginSuccess,
    trackLoginFailure,
    trackCustomEvent,
    trackRegistrationFailure,
    isReady: !!getActor(),
  };
}


