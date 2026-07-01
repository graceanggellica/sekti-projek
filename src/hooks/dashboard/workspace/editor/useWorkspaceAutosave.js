"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { XAPI_VERBS } from "@/lib/xapi-helpers";

const AUTO_SAVE_DEBOUNCE_MS = 180 * 1000;
const AUTO_SAVE_FORCE_INTERVAL_MS = Infinity;
const AUTO_SAVE_MIN_GAP_MS = 15 * 1000;

export function useWorkspaceAutosave({ workspaceId, files, activeFile, workspaceTitle, projectId, projectCacheRef, fireToast, sendEvent, defaultWorkspaceType, defaultWorkspaceVisibility, output }) {
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [autoSaveError, setAutoSaveError] = useState("");
  const [lastSavedAt, setLastSavedAt] = useState(null);

  const autoSaveTimeoutRef = useRef(null);
  const autoSaveInFlightRef = useRef(false);
  const lastSaveAtRef = useRef(Date.now());
  const dirtySinceRef = useRef(null);

  const clearAutoSaveTimeout = useCallback(() => {
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
      autoSaveTimeoutRef.current = null;
    }
  }, []);

  const quickSave = useCallback(
    async ({ silent = false, trigger = "manual", reason: providedReason } = {}) => {
      const reason = trigger === "auto" ? providedReason || "idle" : "manual";
      try {
        if (!workspaceId) throw new Error("Workspace utama tidak teridentifikasi untuk menyimpan.");

        const filesToSave = {};
        const orderToSave = [];
        let activeFileToSave = null;
        for (const [namespacedFile, content] of Object.entries(files)) {
          const simpleName = namespacedFile.split("/").slice(1).join("/");
          if (simpleName) {
            filesToSave[simpleName] = content;
            orderToSave.push(simpleName);
          }
        }
        if (activeFile) activeFileToSave = activeFile.split("/").slice(1).join("/");

        const payload = {
          title: workspaceTitle,
          codeContent: JSON.stringify({ files: filesToSave, activeFile: activeFileToSave, order: orderToSave }),
          lastOutput: output || null,
        };

        if (defaultWorkspaceType) {
          payload.type = defaultWorkspaceType;
        }
        if (defaultWorkspaceVisibility) {
          payload.visibility = defaultWorkspaceVisibility;
        }

        const res = await fetch(`/api/workspaces/${workspaceId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data?.error || "Gagal menyimpan workspace");

        if (!silent) fireToast("Berhasil disimpan ?.", "success");

        const contextExtensions = {
          "https://app.example.com/xapi/ext/workspaceId": workspaceId,
          ...(projectId ? { "https://app.example.com/xapi/ext/projectId": projectId } : {}),
          "https://app.example.com/xapi/ext/saveTrigger": trigger,
          ...(trigger === "auto" ? { "https://app.example.com/xapi/ext/autoReason": reason } : {}),
        };

        sendEvent(XAPI_VERBS.completed, "/auth/dashboard/workspace/editor/save/quick", "Update Workspace sukses", "http://adlnet.gov/expapi/activities/module", contextExtensions);
        if (projectId && projectCacheRef.current?.has(projectId)) {
          const cachedEntry = projectCacheRef.current.get(projectId);
          if (cachedEntry?.payload) {
            const nextWorkspaces = cachedEntry.payload.workspaces.map((ws) => (ws.id === workspaceId ? { ...ws, title: workspaceTitle, codeContent: payload.codeContent } : ws));
            projectCacheRef.current.set(projectId, {
              payload: { ...cachedEntry.payload, workspaces: nextWorkspaces },
              cachedAt: Date.now(),
            });
          }
        }

        const savedAt = Date.now();
        lastSaveAtRef.current = savedAt;
        dirtySinceRef.current = null;
        setLastSavedAt(new Date(savedAt).toISOString());
        setAutoSaveError("");

        return true;
      } catch (error) {
        const message = error?.message || "Gagal menyimpan";
        if (!silent) fireToast(message, "error");

        setAutoSaveError(message);
        const failureContext = {
          "https://app.example.com/xapi/ext/workspaceId": workspaceId,
          "https://app.example.com/xapi/ext/isUpdateTried": !!workspaceId,
          "https://app.example.com/xapi/ext/saveTrigger": trigger,
          ...(projectId ? { "https://app.example.com/xapi/ext/projectId": projectId } : {}),
          ...(trigger === "auto" ? { "https://app.example.com/xapi/ext/autoReason": reason } : {}),
        };

        sendEvent(XAPI_VERBS.failed, "/auth/dashboard/workspace/editor/save/quick", "Quick Save gagal", "http://adlnet.gov/expapi/activities/module", failureContext);

        return false;
      }
    },
    [activeFile, defaultWorkspaceType, defaultWorkspaceVisibility, files, fireToast, projectCacheRef, projectId, sendEvent, workspaceId, workspaceTitle, output]
  );

  const runAutoSave = useCallback(
    async (reason = "idle") => {
      if (!workspaceId) return;
      if (!dirtySinceRef.current) return;
      if (autoSaveInFlightRef.current) return;

      const now = Date.now();
      const sinceLastSave = now - lastSaveAtRef.current;
      if (sinceLastSave < AUTO_SAVE_MIN_GAP_MS) {
        clearAutoSaveTimeout();
        autoSaveTimeoutRef.current = setTimeout(() => runAutoSave(reason), AUTO_SAVE_MIN_GAP_MS - sinceLastSave);
        return;
      }

      autoSaveInFlightRef.current = true;
      setIsAutoSaving(true);
      clearAutoSaveTimeout();

      try {
        const success = await quickSave({ silent: true, trigger: "auto", reason });
        if (!success) {
          const retryDelay = Math.max(AUTO_SAVE_DEBOUNCE_MS, AUTO_SAVE_MIN_GAP_MS);
          autoSaveTimeoutRef.current = setTimeout(() => runAutoSave("retry"), retryDelay);
        } else {
          dirtySinceRef.current = null;
        }
      } finally {
        setIsAutoSaving(false);
        autoSaveInFlightRef.current = false;
      }
    },
    [clearAutoSaveTimeout, quickSave, workspaceId]
  );

  const scheduleAutoSave = useCallback(
    (delay = AUTO_SAVE_DEBOUNCE_MS) => {
      if (!workspaceId) return;
      if (autoSaveInFlightRef.current) return;

      dirtySinceRef.current = dirtySinceRef.current ?? Date.now();

      const now = Date.now();
      const sinceLastSave = now - lastSaveAtRef.current;

      if (sinceLastSave >= AUTO_SAVE_FORCE_INTERVAL_MS) {
        runAutoSave("interval");
        return;
      }

      const effectiveDelay = Math.max(delay, Math.max(0, AUTO_SAVE_MIN_GAP_MS - sinceLastSave));
      clearAutoSaveTimeout();
      autoSaveTimeoutRef.current = setTimeout(() => runAutoSave("idle"), effectiveDelay);
    },
    [clearAutoSaveTimeout, runAutoSave, workspaceId]
  );

  useEffect(
    () => () => {
      clearAutoSaveTimeout();
    },
    [clearAutoSaveTimeout]
  );

  return {
    quickSave,
    scheduleAutoSave,
    isAutoSaving,
    autoSaveError,
    lastSavedAt,
  };
}

