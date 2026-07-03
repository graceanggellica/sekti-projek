"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { useUser } from "@/hooks/useUser";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { XAPI_VERBS } from "@/lib/xapi-helpers";
import { setRatingGuard, clearRatingGuard } from "@/lib/ratingGuard";

import { useWorkspaceAiAssistant } from "./useWorkspaceAiAssistant";
import { useWorkspaceAutosave } from "./useWorkspaceAutosave";
import { useWorkspaceFiles } from "./useWorkspaceFiles";
import { useWorkspaceLayout } from "./useWorkspaceLayout";
import { useWorkspaceProjectLoader } from "./useWorkspaceProjectLoader";
import { useWorkspaceRunner } from "./useWorkspaceRunner";
import { useWorkspaceTelemetry } from "./useWorkspaceTelemetry";

export const DEFAULT_WORKSPACE_TITLE = "Workspace Baru";

export function useWorkspaceEditorState(options = {}) {
  const { allowCopyPaste = false } = options;
  const searchParams = useSearchParams();
  const { user } = useUser();
  const isDosenUser = user?.role === "dosen";
  const enforcedWorkspaceType = isDosenUser ? "materi" : undefined;
  const enforcedWorkspaceVisibility = isDosenUser ? "public" : undefined;
  const { trackPageView, trackCustomEvent } = useXapiTracking();

  const projectIdFromQuery = searchParams?.get("projectId");
  const workspaceIdFromQuery = searchParams?.get("workspaceId");
  const exerciseIdFromQuery = searchParams?.get("exerciseId");
  const questionIdFromQuery = searchParams?.get("questionId");
  const taskIdFromQuery = searchParams?.get("taskId");
  const questionIdentifier = questionIdFromQuery || exerciseIdFromQuery || taskIdFromQuery || null;

  const [projectId, setProjectId] = useState(projectIdFromQuery || null);
  const [workspaceId, setWorkspaceId] = useState(null);
  const [workspaceTitle, setWorkspaceTitle] = useState(DEFAULT_WORKSPACE_TITLE);
  const [workspaceLoadError, setWorkspaceLoadError] = useState("");
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
  const [projectMeta, setProjectMeta] = useState(null);
  const [autoOpenedNewWorkspaceModal, setAutoOpenedNewWorkspaceModal] = useState(false);

  // AI Feedback States
  const [aiActiveTab, setAiActiveTab] = useState("chat");
  const [aiErrorInput, setAiErrorInput] = useState("");
  const [aiOutputAnalysis, setAiOutputAnalysis] = useState(null);
  const [isAiOutputLoading, setIsAiOutputLoading] = useState(false);
  const [isAiScanning, setIsAiScanning] = useState(false);
  const [isMonacoReady, setIsMonacoReady] = useState(false);
  const [enableInlineAiScan, setEnableInlineAiScan] = useState(true);

  // AI Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({
    opened: false,
    title: "",
    message: "",
    onConfirm: () => { },
  });

  const [proposedCode, setProposedCode] = useState(null);

  const showConfirmation = (title, message, onConfirm) => {
    setConfirmModal({
      opened: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmModal((prev) => ({ ...prev, opened: false }));
      },
    });
  };

  const closeConfirmation = () => {
    setConfirmModal((prev) => ({ ...prev, opened: false }));
  };

  // Local Dark Mode State
  const [isLocalDark, setIsLocalDark] = useState(false);
  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsLocalDark(localStorage.getItem("workspace-dark-mode") === "true");
    }
  }, []);
  const toggleLocalDark = () => {
    setIsLocalDark((prev) => {
      const next = !prev;
      localStorage.setItem("workspace-dark-mode", next.toString());
      return next;
    });
  };

  const projectCacheRef = useRef(new Map());
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const aiCompletionProviderRef = useRef(null);
  const proposeCodeChangeRef = useRef(null);

  const { sendEvent, flushTypingEvent, recordTypingDelta } = useWorkspaceTelemetry({
    trackCustomEvent,
    trackPageView,
    user,
    workspaceId,
    projectId,
    workspaceTitle,
    defaultWorkspaceTitle: DEFAULT_WORKSPACE_TITLE,
    getEditorPosition: () => editorRef.current?.getPosition?.() || null,
  });

  const {
    toast,
    fireToast,
    containerRef,
    isSmall,
    aiPanelOpen,
    setAiPanelOpen,
    editorWidthPct,
    handleMouseDown,
    isResizing,
    editorHeight,
    setEditorHeight,
    editorHeightResizeRef,
    setIsResizingEditorHeight,
    isResizingEditorHeight,
    open,
    close,
    opened,
    blockAiTextareaCopyPaste,
  } = useWorkspaceLayout({ sendEvent, allowCopyPaste });

  const autoSaveSchedulerRef = useRef(() => { });

  const {
    files,
    setFiles,
    setFileOrder,
    tabFileNames,
    activeFile,
    setActiveFile,
    fileHistory,
    historyPointer,
    newFileName,
    setNewFileName,
    addNewFile,
    closeFile,
    handleEditorChange,
    handleEditorDidMount,
    undo,
    redo,
    downloadCurrentFile,
    downloadAllFiles,
  } = useWorkspaceFiles({
    workspaceTitle,
    sendEvent,
    fireToast,
    getAutoSaveScheduler: () => autoSaveSchedulerRef.current,
    recordTypingDelta,
    flushTypingEvent,
    closeCreateModal: close,
    editorRef,
    monacoRef,
    aiCompletionProviderRef,
    allowCopyPaste,
    onCodeChange: (value) => {
      // Hilangkan marker di baris yang sedang diedit secara instan agar terasa responsif
      if (editorRef.current && monacoRef.current) {
        const model = editorRef.current.getModel();
        const position = editorRef.current.getPosition();
        if (model && position) {
          const currentMarkers = monacoRef.current.editor.getModelMarkers({ resource: model.uri });
          const filteredMarkers = currentMarkers.filter(m => m.startLineNumber !== position.lineNumber);

          // Jika ada marker yang dihapus, update editor
          if (filteredMarkers.length !== currentMarkers.length) {
            monacoRef.current.editor.setModelMarkers(model, "ai-feedback", filteredMarkers);
          }
        }
      }
    }
  });

  const {
    conversation,
    setConversation,
    chatTitle,
    aiInstruction,
    setAiInstruction,
    aiError,
    isAiLoading,
    pendingRatingId,
    handleRatingSubmitted,
    requestStructuredAIFeedback,
    getAiAssistance,
    handleNewChat,
    sessions,
    fetchSessions,
    loadSession,
    userClass,
  } = useWorkspaceAiAssistant({
    user,
    files,
    activeFile,
    workspaceTitle,
    projectId,
    workspaceId,
    sendEvent,
    onAiResponse: (aiResponse) => {
      if (!aiResponse) return;
      // Ekstrak blok kode markdown (terutama java) dari respon AI
      const blocks = [];
      const regex = /```(?:java|javascript|js)?\s*([\s\S]*?)```/gi;
      let match;
      while ((match = regex.exec(aiResponse)) !== null) {
        blocks.push(match[1].trim());
      }

      if (blocks.length > 0) {
        const codeKeywords = ["class", "public", "private", "void", "int", "String", "return", "import", "System.out", "{", "}"];
        let bestBlock = null;

        // Cari blok kode terbaik dari yang paling bawah (biasanya kode final solusi)
        for (let i = blocks.length - 1; i >= 0; i--) {
          const block = blocks[i];
          const hasKeywords = codeKeywords.some(keyword => block.includes(keyword));
          if (hasKeywords && block.length > 15) {
            bestBlock = block;
            break;
          }
        }

        if (!bestBlock) {
          bestBlock = blocks[blocks.length - 1];
        }

        if (bestBlock && bestBlock.length > 10 && proposeCodeChangeRef.current) {
          console.log("[AI Assistant] Otomatis menyusulkan perbaikan ke editor...");
          proposeCodeChangeRef.current(bestBlock);
        }
      }
    }
  });

  const zoneIdsRef = useRef([]);

  const setEditorMarkers = useCallback((markers, targetModel = null) => {
    if (!monacoRef.current || !editorRef.current) return;
    const model = targetModel || editorRef.current?.getModel();
    if (!model) return;

    // Set standard markers (squiggles) — dinonaktifkan, tidak pakai squiggly/segitiga
    const monacoMarkers = markers.map(m => {
      const severity = m.severity || 8;
      const line = m.lineNumber;

      let maxCol = 100;
      try {
        if (model && typeof model.getLineCount === 'function') {
          const lineCount = model.getLineCount();
          if (line >= 1 && line <= lineCount) {
            maxCol = model.getLineMaxColumn(line);
          }
        }
      } catch (e) {
        console.warn("[AI] Gagal mendapatkan max column untuk line", line, e);
      }

      return {
        startLineNumber: line,
        startColumn: 1,
        endLineNumber: line,
        endColumn: maxCol,
        message: m.message,
        severity: severity,
      };
    });

    try {
      if (monacoRef.current?.editor) {
        // Kosongkan markers agar squiggly dan segitiga tidak muncul
        monacoRef.current.editor.setModelMarkers(model, "ai-feedback", []);
      }
    } catch (err) {
      console.error("[AI] Gagal setModelMarkers:", err);
    }

    // Block decoration merah — hanya highlight baris, tanpa teks inline
    try {
      const editor = editorRef.current;
      if (editor && monacoRef.current) {
        const decorations = markers.map(m => {
          const line = m.lineNumber;
          return {
            range: new monacoRef.current.Range(line, 1, line, 1),
            options: {
              isWholeLine: true,
              className: "ai-error-block-line",
              glyphMarginClassName: "ai-error-glyph",
            },
          };
        });

        if (!editor._aiErrorDecorationIds) editor._aiErrorDecorationIds = [];
        editor._aiErrorDecorationIds = editor.deltaDecorations(
          editor._aiErrorDecorationIds,
          decorations
        );
      }
    } catch (err) {
      console.error("[AI] Gagal apply block decorations:", err);
    }

    // Auto-scroll to the first error if exists
    if (markers.length > 0 && editorRef.current) {
      const firstError = markers.find(m => m.severity === 8) || markers[0];
      editorRef.current.revealLineInCenter(firstError.lineNumber);
    }
  }, []);

  const applyCodeChange = useCallback((newCode) => {
    if (!handleEditorChange || !files[activeFile]) return;
    handleEditorChange(newCode);
  }, [handleEditorChange, files, activeFile]);

  const proposeCodeChange = useCallback((newCode) => {
    if (!files[activeFile]) return;

    const currentCode = files[activeFile];
    const cleanedNewCode = newCode.trim();

    // 1. Cek apakah ini file lengkap
    const isFullFile = cleanedNewCode.includes("class ") ||
      cleanedNewCode.includes("import ") ||
      cleanedNewCode.split("\n").length > currentCode.split("\n").length * 0.7;

    let mergedCode = cleanedNewCode;

    if (!isFullFile) {
      // 2. Jika POTONGAN (Snippet), lakukan SMART MERGE
      const currentLines = currentCode.split("\n");
      const snippetLines = cleanedNewCode.split("\n");
      const firstSnippetLine = snippetLines[0].trim();

      // Cari posisi baris pertama snippet di kode asli
      let matchIdx = -1;
      if (firstSnippetLine.length > 4) {
        matchIdx = currentLines.findIndex(line => line.trim() === firstSnippetLine);
      }

      if (matchIdx !== -1) {
        // Helper untuk mencari tanda penutup kurung kurawal block
        const findBlockEndIndex = (lines, start) => {
          let braceCount = 0;
          let foundOpenBrace = false;
          for (let i = start; i < lines.length; i++) {
            const line = lines[i];
            for (let char of line) {
              if (char === '{') {
                braceCount++;
                foundOpenBrace = true;
              } else if (char === '}') {
                braceCount--;
              }
            }
            if (foundOpenBrace && braceCount <= 0) {
              return i;
            }
          }
          return -1;
        };

        // Cari berapa baris yang harus diganti (menghindari bug deletion berlebih)
        let deleteCount = snippetLines.length;
        if (firstSnippetLine.includes("{")) {
          const originalEndIdx = findBlockEndIndex(currentLines, matchIdx);
          if (originalEndIdx !== -1) {
            deleteCount = originalEndIdx - matchIdx + 1;
            console.log(`[Smart Merge] Menemukan block end di baris ${originalEndIdx + 1}. Mengganti ${deleteCount} baris.`);
          }
        } else if (snippetLines.length === 1) {
          deleteCount = 1;
        } else {
          // Cari baris terakhir snippet untuk tahu batas akhir block asli
          const lastSnippetLine = snippetLines[snippetLines.length - 1].trim();
          let matchedEndIdx = -1;
          for (let i = matchIdx; i < Math.min(matchIdx + snippetLines.length + 5, currentLines.length); i++) {
            if (currentLines[i].trim() === lastSnippetLine) {
              matchedEndIdx = i;
              break;
            }
          }
          if (matchedEndIdx !== -1) {
            deleteCount = matchedEndIdx - matchIdx + 1;
          }
        }

        // Dapatkan indentasi asli dari file untuk menyelaraskan snippet
        const matchedLine = currentLines[matchIdx];
        const indentMatch = matchedLine.match(/^([ \t]*)/);
        const fileBaseIndent = indentMatch ? indentMatch[1] : "";

        // Cari base indent dari snippet (indentasi baris pertama yang berisi kode)
        let snippetBaseIndent = "";
        for (const line of snippetLines) {
          if (line.trim() !== "") {
            const match = line.match(/^([ \t]*)/);
            snippetBaseIndent = match ? match[1] : "";
            break;
          }
        }

        // Selaraskan indentasi tiap baris snippet
        const alignedSnippetLines = snippetLines.map(line => {
          if (line.trim() === "") return ""; // biarkan baris kosong tetap kosong

          if (snippetBaseIndent === "") {
            // Jika snippet tidak punya base indent, langsung tambahkan indentasi file
            return fileBaseIndent + line;
          } else if (line.startsWith(snippetBaseIndent)) {
            // Jika snippet punya base indent, gantikan dengan indentasi file
            return fileBaseIndent + line.slice(snippetBaseIndent.length);
          } else {
            // Fallback: gantikan indentasi baris itu dengan indentasi file
            const lineIndentMatch = line.match(/^([ \t]*)/);
            const lineIndent = lineIndentMatch ? lineIndentMatch[1] : "";
            return fileBaseIndent + line.slice(lineIndent.length);
          }
        });

        const updatedLines = [...currentLines];
        updatedLines.splice(matchIdx, deleteCount, ...alignedSnippetLines);
        mergedCode = updatedLines.join("\n");
        console.log("Smart Merge: Berhasil menyelaraskan indentasi kode di baris", matchIdx + 1);
      }
    }

    setProposedCode(mergedCode);
  }, [files, activeFile]);

  proposeCodeChangeRef.current = proposeCodeChange;

  const proposeFixForMarker = useCallback(async (marker) => {
    if (!marker || !files[activeFile]) return;

    setIsAiScanning(true);
    try {
      const res = await fetch("/api/ai/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "fix",
          language: "java",
          code: files[activeFile],
          errorMessage: marker.message,
        }),
      });

      const data = await res.json();
      if (data.response) {
        proposeCodeChange(data.response);
      }
    } catch (err) {
      console.error("Gagal mendapatkan perbaikan AI:", err);
    } finally {
      setIsAiScanning(false);
    }
  }, [files, activeFile, proposeCodeChange]);

  const acceptProposedCode = useCallback(() => {
    if (proposedCode && handleEditorChange) {
      handleEditorChange(proposedCode);
      setProposedCode(null);

      // Auto-format seluruh dokumen agar sangat rapi setelah perbaikan diterima
      setTimeout(() => {
        if (editorRef.current) {
          try {
            const formatter = editorRef.current.getAction('editor.action.formatDocument');
            if (formatter) {
              formatter.run();
              console.log("[Format] Sukses menjalankan auto-format Monaco.");
            }
          } catch (e) {
            console.warn("[Format] Gagal menjalankan auto-format:", e);
          }
        }
      }, 100);

      sendEvent(
        XAPI_VERBS.interacted,
        "/auth/dashboard/workspace/editor/ai-diff/accept",
        "Menerima perbaikan kode dari AI (Inline Diff)",
        "http://adlnet.gov/expapi/activities/interaction"
      );
    }
  }, [proposedCode, handleEditorChange, sendEvent]);

  const rejectProposedCode = useCallback(() => {
    setProposedCode(null);
    sendEvent(
      XAPI_VERBS.interacted,
      "/auth/dashboard/workspace/editor/ai-diff/reject",
      "Menolak perbaikan kode dari AI (Inline Diff)",
      "http://adlnet.gov/expapi/activities/interaction"
    );
  }, [sendEvent]);

  // Callback untuk menaikkan garis hijau otomatis setelah run
  const onRunSuccess = useCallback((out) => {
    lastRunCodeRef.current = files[activeFile];
    if (autoSaveSchedulerRef.current) {
      autoSaveSchedulerRef.current(1000); // Trigger auto-save 1s after run
    }
    // Automatically raise the green line by reducing editor height to show output
    if (out && out.trim()) {
      setEditorHeight(prev => Math.max(160, prev - 260));
    }
  }, [files, activeFile, setEditorHeight]);

  const { output, setOutput, isRunning, isAgentRunning, agentIteration, runCode } = useWorkspaceRunner({
    files,
    activeFile,
    sendEvent,
    workspaceId,
    workspaceTitle,
    projectId,
    questionIdentifier,
    exerciseIdFromQuery,
    requestStructuredAIFeedback,
    setConversation,
    setAiPanelOpen,
    userClass,
    setEditorMarkers,
    applyCodeChange,
    analyzeOutputError: async (output) => {
      // Create a wrapper since analyzeOutputError is defined later in the file
      // Actually wait, analyzeOutputError is defined below. 
      // It's better to implement agent loop in analyzeOutputError itself or runCode
    },
    onRunSuccess,
  });

  const { quickSave, scheduleAutoSave, isAutoSaving, autoSaveError, lastSavedAt } = useWorkspaceAutosave({
    workspaceId,
    files,
    activeFile,
    workspaceTitle,
    projectId,
    projectCacheRef,
    fireToast,
    sendEvent,
    defaultWorkspaceType: enforcedWorkspaceType,
    defaultWorkspaceVisibility: enforcedWorkspaceVisibility,
    output,
  });

  useEffect(() => {
    autoSaveSchedulerRef.current = scheduleAutoSave;
  }, [scheduleAutoSave]);


  const [ratingReminder, setRatingReminder] = useState({ open: false, actionLabel: "" });
  const ratingGuardRef = useRef(false);

  const openRatingReminder = useCallback(
    (actionLabel = "") => {
      setRatingReminder({ open: true, actionLabel });
    },
    []
  );

  const closeRatingReminder = useCallback(() => {
    setRatingReminder((prev) => ({ ...prev, open: false }));
  }, []);

  const requireRatingBefore = useCallback(
    (actionLabel) => {
      if (pendingRatingId) {
        openRatingReminder(actionLabel);
        return false;
      }
      return true;
    },
    [pendingRatingId, openRatingReminder]
  );

  useEffect(() => {
    if (!pendingRatingId) {
      setRatingReminder((prev) => (prev.open ? { ...prev, open: false } : prev));
      ratingGuardRef.current = false;
      clearRatingGuard(openRatingReminder);
    }
  }, [pendingRatingId]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    if (pendingRatingId && !ratingGuardRef.current) {
      window.history.pushState({ ratingBlock: true }, "", window.location.href);
      ratingGuardRef.current = true;
      setRatingGuard(openRatingReminder);
    } else if (!pendingRatingId) {
      clearRatingGuard(openRatingReminder);
    }

    const handlePopState = () => {
      if (pendingRatingId) {
        window.history.pushState({ ratingBlock: true }, "", window.location.href);
        openRatingReminder("meninggalkan halaman editor");
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      clearRatingGuard(openRatingReminder);
    };
  }, [pendingRatingId, openRatingReminder]);



  const analyzeOutputError = useCallback(async (output) => {
    if (!output) return;

    // Buka panel AI, pindah ke tab error, dan masukkan pesan errornya
    setAiErrorInput(output);
    setAiActiveTab("error");
    setAiPanelOpen(true);

    // Track event
    sendEvent(
      XAPI_VERBS.interacted,
      "/auth/dashboard/workspace/editor/ai-analysis",
      `Menganalisa error lewat AI Panel: ${output.substring(0, 50)}...`,
      "http://adlnet.gov/expapi/activities/interaction"
    );
  }, [setAiErrorInput, setAiActiveTab, setAiPanelOpen, sendEvent]);

  // Track last scanned code to avoid duplicate requests
  const lastScannedCodeRef = useRef("");
  const lastRunCodeRef = useRef(""); // Track code at time of last RUN
  const lastScanTimeRef = useRef(0);
  const [forceScanTicket, setForceScanTicket] = useState(0);

  const triggerAiScan = useCallback(() => {
    lastScannedCodeRef.current = "";
    setForceScanTicket(prev => prev + 1);
  }, []);
  useEffect(() => {
    if (!enableInlineAiScan) {
      // Clear markers if scan is disabled
      if (isMonacoReady && editorRef.current) {
        setEditorMarkers([]);
        lastScannedCodeRef.current = "";
      }
      return;
    }
    if (!isMonacoReady || !files[activeFile] || !editorRef.current) return;

    const currentCode = files[activeFile] || "";
    const targetModel = editorRef.current.getModel(); // Capture current model

    // Scan jika ada perubahan kode (minimal 3 karakter)
    if (currentCode.length < 3) return;

    const controller = new AbortController();
    const { signal } = controller;

    const timer = setTimeout(async () => {
      try {
        console.log(`[AI Scanner] Memulai scan inline untuk file ${activeFile}`);
        setIsAiScanning(true);
        // Prepend line numbers to help AI pinpoint the exact line
        const codeWithLineNumbers = currentCode
          .split("\n")
          .map((line, i) => `${i + 1}: ${line}`)
          .join("\n");

        const res = await fetch("/api/ai/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "inline",
            code: codeWithLineNumbers,
            filename: activeFile,
          }),
          signal,
        }).catch(err => {
          if (err.name === 'AbortError') return null;
          throw err;
        });

        if (!res) return; // Request was aborted

        if (res.ok && !signal.aborted) {
          const data = await res.json();
          let aiResponse = data.response;
          console.log(`[AI Scanner] Menerima respon:`, aiResponse);

          const currentModel = editorRef.current?.getModel();
          if (currentModel !== targetModel) return;

          try {
            // Regex match yang lebih fleksibel untuk mencari array JSON
            const jsonMatch = aiResponse.match(/\[\s*\{[\s\S]*\}\s*\]/);

            if (jsonMatch) {
              const issues = JSON.parse(jsonMatch[0]);

              if (Array.isArray(issues)) {
                // Simpan kode yang terakhir berhasil di-scan
                lastScannedCodeRef.current = currentCode;
                const uniqueMarkersMap = new Map();
                issues.forEach((issue) => {
                  const line = parseInt(issue.line || issue.lineNumber);
                  const message = issue.message || "Kesalahan sintaks";

                  if (line >= 1 && !uniqueMarkersMap.has(line) && !message.includes("return ") && message.length > 5) {
                    uniqueMarkersMap.set(line, {
                      lineNumber: line,
                      message: message,
                      severity: 8,
                    });
                  }
                });

                const newMarkers = Array.from(uniqueMarkersMap.values());
                console.log(`[AI Scanner] Menemukan ${newMarkers.length} isu. Menerapkan ke editor.`);
                setEditorMarkers(newMarkers, targetModel);
              }
            } else if (
              aiResponse.includes("[]") ||
              aiResponse.toLowerCase().includes("tidak ada") ||
              aiResponse.toLowerCase().includes("no error") ||
              aiResponse.toLowerCase().includes("sudah benar") ||
              aiResponse.toLowerCase().includes("aman")
            ) {
              console.log(`[AI Scanner] Tidak ada error ditemukan.`);
              lastScannedCodeRef.current = currentCode;
              setEditorMarkers([], targetModel);
            } else {
              console.warn(`[AI Scanner] Respon tidak dikenali atau format salah:`, aiResponse);
            }
          } catch (e) {
            console.warn("[AI Scanner] Parse AI gagal:", e);
          }
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("AI scan error:", err);
        }
      } finally {
        if (!signal.aborted) {
          setIsAiScanning(false);
          console.log(`[AI Scanner] Scan selesai.`);
        }
      }
    }, 700); // Tunggu 700ms setelah berhenti mengetik (menghemat rate limit)

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [files, activeFile, isMonacoReady, setEditorMarkers, enableInlineAiScan, forceScanTicket]);


  useWorkspaceProjectLoader({
    projectIdFromQuery,
    workspaceIdFromQuery,
    autoOpenedNewWorkspaceModal,
    setAutoOpenedNewWorkspaceModal,
    projectId,
    setProjectId,
    workspaceId,
    setWorkspaceId,
    workspaceTitle,
    setWorkspaceTitle,
    setFiles,
    setFileOrder,
    setActiveFile,
    sendEvent,
    projectCacheRef,
    setWorkspaceLoadError,
    setIsLoadingWorkspace,
    openCreateModal: open,
    defaultWorkspaceTitle: DEFAULT_WORKSPACE_TITLE,
    setProjectMeta,
    setOutput,
  });

  const showWorkspaceLoading = isLoadingWorkspace && !workspaceLoadError;

  return {
    showWorkspaceLoading,
    toast,
    containerRef,
    isSmall,
    editorWidthPct,
    handleMouseDown,
    isResizing,
    workspaceLoadError,
    workspaceTitle,
    pendingRatingId,
    open,
    close,
    opened,
    newFileName,
    setNewFileName,
    addNewFile,
    tabFileNames,
    activeFile,
    setActiveFile,
    closeFile,
    projectId,
    workspaceId,
    sendEvent,
    files,
    handleEditorChange,
    handleEditorDidMount: (editor, monaco) => {
      handleEditorDidMount(editor, monaco);
      setIsMonacoReady(true);
    },
    editorHeight,
    editorHeightResizeRef,
    setIsResizingEditorHeight,
    isResizingEditorHeight,
    runCode,
    isRunning,
    isAgentRunning,
    agentIteration,
    undo,
    redo,
    fileHistory,
    historyPointer,
    downloadCurrentFile,
    downloadAllFiles,
    quickSave,
    isAutoSaving,
    lastSavedAt,
    autoSaveError,
    output,
    conversation,
    handleRatingSubmitted,
    getAiAssistance,
    aiInstruction,
    setAiInstruction,
    aiError,
    isAiLoading,
    blockAiTextareaCopyPaste,
    aiPanelOpen,
    setAiPanelOpen,
    chatTitle,
    handleNewChat,
    sessions,
    fetchSessions,
    loadSession,
    requireRatingBefore,
    ratingReminderOpen: ratingReminder.open,
    ratingReminderAction: ratingReminder.actionLabel,
    closeRatingReminder,
    projectMeta,
    aiActiveTab,
    setAiActiveTab,
    aiErrorInput,
    setAiErrorInput,
    aiOutputAnalysis,
    setAiOutputAnalysis,
    isAiOutputLoading,
    isAiScanning,
    analyzeOutputError,
    isLocalDark,
    toggleLocalDark,
    // Add new AI functions/refs
    editorRef,
    monacoRef,
    setEditorMarkers,
    applyCodeChange,
    confirmModal,
    showConfirmation,
    closeConfirmation,
    enableInlineAiScan,
    setEnableInlineAiScan,
    triggerAiScan,
    proposedCode,
    proposeCodeChange,
    proposeFixForMarker,
    acceptProposedCode,
    rejectProposedCode,
  };
}

