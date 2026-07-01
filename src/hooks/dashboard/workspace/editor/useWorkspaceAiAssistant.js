"use client";

import { useCallback, useEffect, useState } from "react";

import { XAPI_VERBS } from "@/lib/xapi-helpers";

const AI_ALLOWED_CLASSES = ["DS", "DOSEN"];

export function useWorkspaceAiAssistant({
  user,
  files,
  activeFile,
  workspaceTitle,
  projectId,
  sendEvent,
  onAiResponse,
}) {
  const DEFAULT_TITLE = "Sesi Bantuan AI Baru";
  const [conversation, setConversation] = useState([]);
  const [chatTitle, setChatTitle] = useState(DEFAULT_TITLE);
  const [aiInstruction, setAiInstruction] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isSessionLoading, setIsSessionLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [pendingRatingId, setPendingRatingId] = useState(null);
  const [userClass, setUserClass] = useState(null);
  const [isLoadingUserData, setIsLoadingUserData] = useState(true);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    const fetchUserClass = async () => {
      try {
        if (user) {
          const userClassInfo = user.class || user.kelas || user.className || user.role;
          setUserClass(userClassInfo);
        }
      } catch (error) {
        console.error("Failed to get user class:", error);
        setUserClass(null);
      } finally {
        setIsLoadingUserData(false);
      }
    };
    fetchUserClass();
  }, [user]);

  const handleRatingSubmitted = useCallback(() => {
    setPendingRatingId(null);
  }, []);

  const fetchSessions = useCallback(async () => {
    if (!projectId || !user?.id) return;
    try {
      const res = await fetch(`/api/ai/chat?projectId=${projectId}`);
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
      }
    } catch (err) {
      console.error("Failed to fetch sessions:", err);
    }
  }, [projectId, user?.id]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const loadSession = useCallback(async (sessionId) => {
    if (!sessionId) return;
    setIsSessionLoading(true);
    try {
      const res = await fetch(`/api/ai/chat/${sessionId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.session) {
          setActiveSessionId(sessionId);
          setChatTitle(data.session.title || "Sesi Bantuan AI");
          setConversation(data.session.messages.map(m => ({
            role: m.role.toLowerCase(),
            content: m.content
          })));
        }
      }
    } catch (err) {
      console.error("Failed to load session:", err);
    } finally {
      setIsSessionLoading(false);
    }
  }, []);

  const requestStructuredAIFeedback = useCallback(
    async (errorMessage, allFilesObj) => {
      try {
        const normalizedClass = typeof userClass === "string" ? userClass.toUpperCase() : "";
        const isPrivilegedClass = AI_ALLOWED_CLASSES.includes(normalizedClass);

        if (!isPrivilegedClass) {
          setConversation((prev) => {
            const updated = [...prev];
            if (updated[updated.length - 1]?.content === "?? Analyzing error and providing structured feedback...") {
              updated[updated.length - 1] = {
                role: "assistant",
                content: `## Fitur AI Feedback Tidak Tersedia\n\n  Maaf, fitur AI Feedback sedang tidak tersedia.\n\n  ### Alternatif Bantuan:\n  - Diskusi dengan teman sekelas\n  - Konsultasi dengan dosen/asisten\n  - Gunakan resource online seperti Stack Overflow\n  - Pelajari dokumentasi Java resmi\n\n  ### Error yang terjadi:\n  \`\`\`\n  ${errorMessage}\n  \`\`\`\n\n  Silakan analisis error di atas secara mandiri atau minta bantuan teman/dosen.`,
              };
            }
            return updated;
          });
          return;
        }

        const classForRequest = normalizedClass || userClass;

        const formattedFiles = Object.entries(allFilesObj)
          .map(([filename, content]) => {
            const simpleName = filename.split("/").pop();
            return `=== ${simpleName} ===\n${content}\n`;
          })
          .join("\n");

        const instruction = `Saya mendapatkan error berikut saat menjalankan kode Java:\n\n${errorMessage}\n\nMohon berikan feedback scaffolding sesuai format yang sudah ditentukan untuk membantu memperbaiki error ini.`;

        const response = await fetch("/api/ai/feedbacks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workspaceTitle: workspaceTitle || "Code Editor",
            allFiles: formattedFiles,
            instruction: instruction,
            userClass: classForRequest,
            userId: user?.id,
            projectId: projectId,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          if (response.status === 403) {
            setConversation((prev) => {
              const updated = [...prev];
              if (updated[updated.length - 1]?.content === "?? Analyzing error and providing structured feedback...") {
                updated[updated.length - 1] = {
                  role: "assistant",
                  content: `## ${errorData.message || "Akses Ditolak"}\n\n  ${errorData.error || "Fitur AI Feedback tidak tersedia untuk saat ini."}\n\n  ### Error yang terjadi:\n  \`\`\`\n  ${errorMessage}\n  \`\`\`\n\n  Silakan gunakan alternatif bantuan lain untuk menyelesaikan error ini.`,
                };
              }
              return updated;
            });
            return;
          }
          throw new Error(errorData.error || "Failed to get structured AI feedback");
        }

        const data = await response.json();
        const structuredFeedback = data.feedback || "Maaf, saya tidak dapat menganalisis error ini saat ini.";
        const feedbackId = data.feedbackId;
        setPendingRatingId(feedbackId);

        setConversation((prev) => {
          const updated = [...prev];
          const lastEntryIndex = updated.length - 1;

          if (updated[lastEntryIndex]?.content.includes("Analyzing error")) {
            updated[lastEntryIndex] = {
              role: "assistant",
              content: structuredFeedback,
              type: "automated_feedback",
              id: feedbackId,
              rating: null,
            };
          }
          return updated;
        });
      } catch (error) {
        setConversation((prev) => {
          const updated = [...prev];
          if (updated[updated.length - 1]?.content === "?? Analyzing error and providing structured feedback...") {
            updated[updated.length - 1] = {
              role: "assistant",
              content: `## Error Analysis Failed\n\n  Terjadi error saat mengeksekusi kode:\n  \`\`\`\n  ${errorMessage}\n  \`\`\`\n\n  Maaf, saya tidak dapat memberikan analisis otomatis saat ini (${error.message}). Silakan tanyakan langsung untuk mendapatkan bantuan.`,
            };
          }
          return updated;
        });
    }
  },
    [projectId, user?.id, userClass, workspaceTitle]
  );

  const getAiAssistance = useCallback(async (customPrompt = null, imageBase64 = null, imagesBase64 = null) => {
    const userPrompt = customPrompt || aiInstruction;
    if (!userPrompt.trim() && !imageBase64 && (!imagesBase64 || imagesBase64.length === 0)) {
      setAiError("Please enter an instruction or attach an image for the AI");
      return;
    }
    
    setConversation((prev) => [...prev, { role: "user", content: userPrompt, image: imageBase64, images: imagesBase64 }]);
    if (!customPrompt) setAiInstruction("");
    setIsAiLoading(true);
    setAiError("");

    const normalizedClass = typeof userClass === "string" ? userClass.toUpperCase() : "";
    const classForRequest = normalizedClass || userClass;

    sendEvent(
      XAPI_VERBS.initialized,
      "/auth/dashboard/workspace/editor/ai/assist",
      "Kirim prompt AI",
      "http://adlnet.gov/expapi/activities/interaction",
      {
        "https://app.example.com/xapi/ext/promptLen": userPrompt.length,
        "https://app.example.com/xapi/ext/file": activeFile || "unknown",
      }
    );

    try {
      const response = await fetch("/api/ai/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "chat",
          code: files[activeFile],
          question: userPrompt,
          image: imageBase64,
          images: imagesBase64,
          history: conversation.map(({ role, content, image, images }) => ({ role, content, image, images })),
          language: "java",
          userClass: userClass,
          userLevel: "Pemula (SMK)", // Bisa dibuat dinamis nantinya
        }),
      });

      if (!response.ok) {
        throw new Error("Gagal mendapatkan bantuan AI");
      }

      const data = await response.json();
      const aiResponse = data.response;

      setConversation((prev) => [
        ...prev,
        {
          role: "assistant",
          content: aiResponse,
        },
      ]);

      if (onAiResponse) {
        onAiResponse(aiResponse);
      }

      // Save to database
      const saveRes = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId,
          projectId: projectId,
          userPrompt: userPrompt,
          aiResponse: aiResponse,
          chatTitle: chatTitle === DEFAULT_TITLE ? userPrompt.substring(0, 40) : chatTitle,
        }),
      });

      if (saveRes.ok) {
        const saveData = await saveRes.json();
        if (saveData.session?.id && !activeSessionId) {
          setActiveSessionId(saveData.session.id);
          setChatTitle(saveData.session.title);
          fetchSessions();
        }
      }

      sendEvent(
        XAPI_VERBS.completed,
        "/auth/dashboard/workspace/editor/ai/assist",
        "AI assist selesai",
        "http://adlnet.gov/expapi/activities/interaction",
        {
          success: true,
          "https://app.example.com/xapi/ext/responseLen": (aiResponse || "").length,
          "https://app.example.com/xapi/ext/userClass": classForRequest,
        }
      );
    } catch (error) {
      const errorMessage = "Gagal mendapatkan bantuan AI. Silakan coba lagi.";
      setAiError(errorMessage);
      setConversation((prev) => [...prev, { role: "assistant", content: `⚠️ ${errorMessage}` }]);
    } finally {
      setIsAiLoading(false);
    }
  }, [activeFile, activeSessionId, aiInstruction, chatTitle, files, sendEvent, userClass, projectId, conversation, fetchSessions]);

  const handleNewChat = useCallback(() => {
    setConversation([]);
    setChatTitle(DEFAULT_TITLE);
    setActiveSessionId(null);
  }, [DEFAULT_TITLE]);

  return {
    conversation,
    setConversation,
    chatTitle,
    setChatTitle,
    aiInstruction,
    setAiInstruction,
    aiError,
    isAiLoading,
    isSessionLoading,
    activeSessionId,
    setActiveSessionId,
    sessions,
    fetchSessions,
    loadSession,
    pendingRatingId,
    handleRatingSubmitted,
    requestStructuredAIFeedback,
    getAiAssistance,
    handleNewChat,
    userClass,
    isLoadingUserData,
  };
}

