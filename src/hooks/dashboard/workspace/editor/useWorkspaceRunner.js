"use client";

import { useCallback, useState } from "react";

import { XAPI_VERBS } from "@/lib/xapi-helpers";

const getTimestampMs = () =>
  typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();

const toIsoDuration = (ms) => {
  const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const seconds = safeMs / 1000;
  const formattedSeconds = seconds.toFixed(3).replace(/\.?0+$/, "");
  return `PT${formattedSeconds}S`;
};

const STRUCTURED_FEEDBACK_CLASSES = ["DS", "DOSEN"];

export function useWorkspaceRunner({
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
  onRunSuccess,
  applyCodeChange,
  analyzeOutputError,
}) {
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [isAgentRunning, setIsAgentRunning] = useState(false);
  const [agentIteration, setAgentIteration] = useState(0);

  const runCode = useCallback(async (isAutoRetry = false) => {
    if (!activeFile || !files[activeFile]) {
      setOutput("No file selected or file is empty");
      return;
    }

    // Reset iteration if manually triggered
    if (!isAutoRetry) {
      setAgentIteration(0);
      setIsAgentRunning(false);
    }

    setIsRunning(true);
    if (isAutoRetry) {
      setOutput(prev => prev + "\n\n🤖 [Agent] Menjalankan ulang kode...");
    } else {
      setOutput("Running code...");
    }

    const startedAt = getTimestampMs();

    const runContextExtensions = {
      "https://app.example.com/xapi/ext/activeFile": activeFile,
      ...(workspaceId ? { "https://app.example.com/xapi/ext/workspaceId": workspaceId } : {}),
      ...(projectId ? { "https://app.example.com/xapi/ext/projectId": projectId } : {}),
      ...(workspaceTitle ? { "https://app.example.com/xapi/ext/workspaceTitle": workspaceTitle } : {}),
      ...(questionIdentifier ? { "https://sekti.web.id/xapi/context/question_id": questionIdentifier } : {}),
      ...(exerciseIdFromQuery ? { "https://sekti.web.id/xapi/context/exercise_id": exerciseIdFromQuery } : {}),
    };

    sendEvent(
      XAPI_VERBS.initialized,
      "/auth/dashboard/workspace/editor/run",
      "Run code",
      "http://adlnet.gov/expapi/activities/assessment",
      runContextExtensions
    );

    try {
      const activeFileName = activeFile.split("/").pop();
      const ext = activeFileName.split(".").pop()?.toLowerCase();
      
      let language = "java";
      let image = "glot/java:latest";
      let command = "";

      if (ext === "py") {
        language = "python";
        image = "glot/python:latest";
        command = `python ${activeFileName}`;
      } else if (ext === "js" || ext === "jsx") {
        language = "javascript";
        image = "glot/javascript:latest";
        command = `node ${activeFileName}`;
      } else if (ext === "java") {
        language = "java";
        image = "glot/java:latest";
        const className = activeFileName.replace(".java", "");
        command = `javac *.java && java ${className}`;
      } else if (ext === "c") {
        language = "c";
        image = "glot/c:latest";
        command = `gcc *.c -o main && ./main`;
      } else if (ext === "cpp") {
        language = "cpp";
        image = "glot/cpp:latest";
        command = `g++ *.cpp -o main && ./main`;
      }

      const glotFiles = Object.entries(files).map(([name, content]) => {
        const simpleName = name.split("/").pop();
        return { name: simpleName, content };
      });

      console.log(`[RunCode] Running ${activeFileName} as ${language} with command: ${command}`);

      const response = await fetch("/api/glot/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image,
          payload: { 
            language, 
            command,
            files: glotFiles 
          },
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Failed to run code");
      }

      const parseCompilerErrors = (stderr) => {
        if (!stderr) return [];
        const markers = [];
        const lines = stderr.split("\n");
        // Regex to match Java/C/C++ compiler error format: filename:line: (error|warning): message
        const errorRegex = /([^:\n]+):(\d+): (error|warning|kesalahan|peringatan): (.+)/i;
        
        for (const line of lines) {
          const match = line.match(errorRegex);
          if (match) {
            const [,, lineNumStr, severity, message] = match;
            markers.push({
              lineNumber: parseInt(lineNumStr, 10),
              message: message.trim(),
              severity: (severity.toLowerCase() === "error" || severity.toLowerCase() === "kesalahan") ? 8 : 4,
            });
          }
        }
        return markers;
      };

      let outputText = result.stdout || "";
      let agentLoopHasError = false;

      if (result.stderr && result.stderr.trim()) {
        outputText += `${outputText ? "\n" : ""}Errors:\n${result.stderr}`;
        agentLoopHasError = true;
        
        if (typeof setEditorMarkers === "function") {
          const markers = parseCompilerErrors(result.stderr);
          if (markers.length > 0) {
            setEditorMarkers(markers);
          }
        }
      } else if (!outputText) {
        outputText = "Code executed successfully (no output)";
        if (typeof setEditorMarkers === "function") setEditorMarkers([]);
      } else {
        if (typeof setEditorMarkers === "function") setEditorMarkers([]);
      }

      setOutput(outputText);
      if (typeof onRunSuccess === "function") onRunSuccess(outputText);

      // ==========================================
      // AGENTIC AUTO-FIX LOOP (DISABLED AS REQUESTED)
      // ==========================================
      if (agentLoopHasError) {
        // Just stop agent running if it was triggered
        setIsAgentRunning(false);
        setAgentIteration(0);
      } else if (!agentLoopHasError && isAutoRetry) {
        setOutput(prev => prev + `\n\n✅ [Agent] Kode berhasil dijalankan tanpa error!`);
        setIsAgentRunning(false);
        setAgentIteration(0);
      }
      // ==========================================

      const rawDurationMs = getTimestampMs() - startedAt;
      const durationMs = Number.isFinite(rawDurationMs) ? Math.max(0, rawDurationMs) : 0;
      const durationIso = toIsoDuration(durationMs);

      const sanitizedStdout = typeof result.stdout === "string" ? result.stdout : "";
      const sanitizedStderr = typeof result.stderr === "string" ? result.stderr : "";
      const hasError = sanitizedStderr.trim().length > 0;

      const completedContext = {
        ...runContextExtensions,
        "https://app.example.com/xapi/ext/hasError": hasError,
        "https://sekti.web.id/xapi/context/runDurationMs": durationMs,
      };
      const completedResult = {
        success: !hasError,
        completion: true,
        response: outputText,
        duration: durationIso,
        extensions: {
          "https://sekti.web.id/xapi/result/stdout": sanitizedStdout,
          "https://sekti.web.id/xapi/result/stderr": sanitizedStderr,
          "https://sekti.web.id/xapi/result/runDurationMs": durationMs,
        },
      };

      sendEvent(
        XAPI_VERBS.completed,
        "/auth/dashboard/workspace/editor/run",
        "Run selesai",
        "http://adlnet.gov/expapi/activities/assessment",
        completedContext,
        completedResult
      );
    } catch (error) {
      const safeError = error instanceof Error ? error.message : String(error);
      const errorMessage = `Error running code: ${safeError}`;
      setOutput(errorMessage);
      if (typeof onRunSuccess === "function") {
        onRunSuccess(errorMessage);
      }

      const rawFailureDurationMs = getTimestampMs() - startedAt;
      const failureDurationMs = Number.isFinite(rawFailureDurationMs) ? Math.max(0, rawFailureDurationMs) : 0;
      const failureDurationIso = toIsoDuration(failureDurationMs);

      const failureContext = {
        ...runContextExtensions,
        "https://app.example.com/xapi/ext/error": safeError,
        "https://sekti.web.id/xapi/context/runDurationMs": failureDurationMs,
      };
      const failureResult = {
        success: false,
        completion: true,
        response: errorMessage,
        duration: failureDurationIso,
        extensions: {
          "https://sekti.web.id/xapi/result/stdout": "",
          "https://sekti.web.id/xapi/result/stderr": safeError,
          "https://sekti.web.id/xapi/result/runDurationMs": failureDurationMs,
        },
      };

      sendEvent(
        XAPI_VERBS.failed,
        "/auth/dashboard/workspace/editor/run",
        "Run gagal",
        "http://adlnet.gov/expapi/activities/assessment",
        failureContext,
        failureResult
      );
    } finally {
      setIsRunning(false);
    }
  }, [activeFile, exerciseIdFromQuery, files, projectId, questionIdentifier, requestStructuredAIFeedback, sendEvent, setAiPanelOpen, setConversation, userClass, workspaceId, workspaceTitle, setEditorMarkers]);

  return {
    output,
    setOutput,
    isRunning,
    isAgentRunning,
    agentIteration,
    runCode,
  };
}

