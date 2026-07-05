"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useWorkspaceEditorState } from "@/hooks/dashboard/workspace/editor/useWorkspaceEditorState";
import { Button, Modal, Stack, Text, useMantineColorScheme, Group } from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";

const WorkspaceEditorContext = createContext(null);

export function WorkspaceEditorProvider({ children, basePath = "/auth/dashboard/workspace/editor", allowCopyPaste = false }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const projectId = searchParams.get("projectId");
  const questionId = searchParams.get("questionId");
  const readOnlyParam = searchParams.get("readOnly");
  
  const [isReadOnly, setIsReadOnly] = useState(readOnlyParam === "true");
  const [projectHasSubmissions, setProjectHasSubmissions] = useState(false);
  const [submission, setSubmission] = useState(null);
  const [isCheckingSubmission, setIsCheckingSubmission] = useState(true);
  const [questionData, setQuestionData] = useState(null);

  // Get all workspace editor state
  const workspaceState = useWorkspaceEditorState({ allowCopyPaste });
  
  // FORCE global mantine theme to light so TopNav stays white
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  useEffect(() => {
    if (colorScheme !== 'light') {
      setColorScheme('light');
    }
  }, [colorScheme, setColorScheme]);

  // Check submission status on mount
  useEffect(() => {
    async function checkSubmissionStatus() {
      if (!projectId) {
        setIsCheckingSubmission(false);
        return;
      }

      try {
        const response = await fetch(`/api/workspaceProjects/${projectId}/submissions`, {
          cache: "no-store",
        });

        let data;
        if (response.ok) {
          data = await response.json();
          const hasSubmissions = data.hasSubmissions || false;
          setProjectHasSubmissions(hasSubmissions);
          setSubmission(data.submission || null);
          
          if (data.submission?.question) {
            setQuestionData(data.submission.question);
          }

          // If project submission has reached max attempts or is marked final (legacy), redirect to readOnly
          if ((data.submission?.attempts >= 3 || data.submission?.isFinal) && readOnlyParam !== "true") {
            router.replace(`${basePath}?projectId=${projectId}${questionId ? `&questionId=${questionId}` : ''}&readOnly=true`);
            setIsReadOnly(true);
          }
        }
        
        // If we still don't have question data but we have questionId in URL, fetch it directly
        if ((!data?.submission?.question) && questionId) {
          const qRes = await fetch(`/api/codingTasks/${questionId}`);
          if (qRes.ok) {
            const qData = await qRes.json();
            setQuestionData(qData);
          }
        }
      } catch (error) {
        console.error("Error checking submission status:", error);
      } finally {
        setIsCheckingSubmission(false);
      }
    }

    checkSubmissionStatus();
  }, [projectId, questionId, readOnlyParam, router, basePath]);

  // Sync questionData with projectMeta if it's available and we don't have questionData yet
  useEffect(() => {
    if (!questionData && workspaceState.projectMeta?.taskInfo) {
      setQuestionData(workspaceState.projectMeta.taskInfo);
    }
  }, [workspaceState.projectMeta, questionData]);


  const enhancedValue = {
    ...workspaceState,
    isReadOnly,
    projectHasSubmissions,
    submission,
    isCheckingSubmission,
    questionData,
  };

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handleBeforeUnload = (event) => {
      if (workspaceState.pendingRatingId) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [workspaceState.pendingRatingId]);

  return (
    <WorkspaceEditorContext.Provider value={enhancedValue}>
      {children}
      <Modal
        opened={workspaceState.ratingReminderOpen}
        onClose={workspaceState.closeRatingReminder}
        centered
        withCloseButton={false}
        title="Feedback Diperlukan"
      >
        <Stack gap="sm">
          <Text size="sm">
            Anda perlu memberikan rating pada feedback AI sebelum melanjutkan aktivitas lain.
          </Text>
          {workspaceState.ratingReminderAction && (
            <Text size="sm" c="dimmed">
              Tindakan yang diblokir: {workspaceState.ratingReminderAction}.
            </Text>
          )}
          <Button onClick={workspaceState.closeRatingReminder} color="teal">
            Mengerti
          </Button>
        </Stack>
      </Modal>
      
      {/* AI Confirmation Modal */}
      <Modal
        opened={workspaceState.confirmModal.opened}
        onClose={workspaceState.closeConfirmation}
        title={<Text fw={700} size="lg">{workspaceState.confirmModal.title}</Text>}
        centered
        radius="md"
        padding="xl"
        overlayProps={{
          color: "#000",
          opacity: 0.55,
          blur: 3,
        }}
        styles={{
          header: { borderBottom: "1px solid #f1f5f9", marginBottom: 20 },
          content: { boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)" }
        }}
      >
        <Stack gap="xl">
          <Text size="md" c="dimmed" style={{ lineHeight: 1.6 }}>
            {workspaceState.confirmModal.message}
          </Text>
          <Group justify="flex-end" mt="md">
            <Button 
              variant="subtle" 
              color="gray" 
              onClick={workspaceState.closeConfirmation}
              radius="md"
            >
              Batal
            </Button>
            <Button 
              color="teal" 
              onClick={workspaceState.confirmModal.onConfirm}
              radius="md"
              leftSection={<IconCheck size={16} />}
              style={{ paddingLeft: 20, paddingRight: 20 }}
            >
              Ya, Terapkan
            </Button>
          </Group>
        </Stack>
      </Modal>
    </WorkspaceEditorContext.Provider>
  );
}

export function useWorkspaceEditorContext() {
  const context = useContext(WorkspaceEditorContext);
  if (!context) {
    throw new Error("useWorkspaceEditorContext must be used within a WorkspaceEditorProvider");
  }
  return context;
}

// Versi aman yang tidak throw error — untuk komponen yang bisa berjalan di luar provider
export function useWorkspaceEditorContextSafe() {
  return useContext(WorkspaceEditorContext) ?? null;
}
