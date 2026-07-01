"use client";

import { useCallback, useEffect, useRef } from "react";

import { XAPI_VERBS } from "@/lib/xapi-helpers";

const PROJECT_CACHE_TTL_MS = 60 * 1000;

export function useWorkspaceProjectLoader({
  projectIdFromQuery,
  workspaceIdFromQuery,
  autoOpenedNewWorkspaceModal,
  setAutoOpenedNewWorkspaceModal,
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
  openCreateModal,
  defaultWorkspaceTitle,
  setProjectMeta,
  setOutput,
}) {
  const handleNewEmptyWorkspace = useCallback(() => {
    setFiles({});
    setFileOrder([]);
    setActiveFile("");
    if (!autoOpenedNewWorkspaceModal) {
      openCreateModal();
      setAutoOpenedNewWorkspaceModal(true);
      sendEvent(
        XAPI_VERBS.initialized,
        "/auth/dashboard/workspace/editor/file#create/auto",
        "Auto-open Create New File Modal",
        "http://adlnet.gov/expapi/activities/interaction"
      );
    }
  }, [autoOpenedNewWorkspaceModal, openCreateModal, sendEvent, setActiveFile, setAutoOpenedNewWorkspaceModal, setFileOrder, setFiles]);

  const handleNewEmptyWorkspaceRef = useRef(handleNewEmptyWorkspace);
  useEffect(() => {
    handleNewEmptyWorkspaceRef.current = handleNewEmptyWorkspace;
  }, [handleNewEmptyWorkspace]);

  const applyProjectPayload = useCallback(
    (payload, projectIdentifier) => {
      const workspaces = Array.isArray(payload?.workspaces) ? payload.workspaces : [];
      const projectMeta = payload?.project ?? null;

      if (projectMeta?.title) {
        setWorkspaceTitle(projectMeta.title);
      } else if (workspaceTitle && workspaceTitle !== defaultWorkspaceTitle) {
        setWorkspaceTitle(defaultWorkspaceTitle);
      }

      if (setProjectMeta) {
        setProjectMeta(projectMeta);
      }

      if (workspaces.length === 0) {
        handleNewEmptyWorkspaceRef.current();
        return;
      }

      const mergedFiles = {};
      const order = [];
      let lastActiveFile = null;
      let lastUpdateTimestamp = 0;
      let firstWorkspaceId = null;

      let lastOutput = "";

      for (const ws of workspaces) {
        if (!ws?.id) continue;
        if (!firstWorkspaceId) firstWorkspaceId = ws.id;

        const wsTitle = ws.title || `WS-${ws.id.slice(0, 6)}`;
        const rawContent = ws.codeContent ?? ws.code_content;
        const wsOutput = ws.lastOutput ?? ws.last_output;
        const wsUpdatedAt = new Date(ws.updatedAt || ws.updated_at || ws.created_at).getTime();
        
        // Ambil output dari workspace yang paling baru diupdate yang memiliki output
        if (wsOutput !== undefined && wsOutput !== null && wsUpdatedAt > lastUpdateTimestamp) {
           lastOutput = wsOutput;
        }

        if (!rawContent) continue;

        try {
          const parsed = JSON.parse(rawContent);
          if (parsed?.files && typeof parsed.files === "object") {
            for (const [fname, fcontent] of Object.entries(parsed.files)) {
              const namespaced = `${wsTitle}/${fname}`;
              if (!mergedFiles[namespaced]) {
                mergedFiles[namespaced] = fcontent ?? "";
                order.push(namespaced);
              }
            }
            const updatedAt = new Date(ws.updatedAt || ws.updated_at || ws.created_at).getTime();
            if (parsed.activeFile && updatedAt > lastUpdateTimestamp) {
              lastUpdateTimestamp = updatedAt;
              lastActiveFile = `${wsTitle}/${parsed.activeFile}`;
            }
          }
        } catch (err) {
          console.warn(`Gagal parse JSON dari workspace: ${ws.id}`, err);
        }
      }

      if (Object.keys(mergedFiles).length > 0) {
        setFiles(mergedFiles);
        setFileOrder(order.sort());
        setActiveFile(lastActiveFile && mergedFiles[lastActiveFile] ? lastActiveFile : order[0] || "");
        if (setOutput && lastOutput !== undefined && lastOutput !== null) {
          setOutput(lastOutput);
        }
      } else {
        handleNewEmptyWorkspaceRef.current();
      }

      if (!workspaceId && firstWorkspaceId) {
        setWorkspaceId(firstWorkspaceId);
      }

      const projectNameForEvent = projectMeta?.title || workspaceTitle || projectIdentifier;
      sendEvent(
        XAPI_VERBS.experienced,
        `/auth/projects/${projectIdentifier}`,
        `Membuka Project: ${projectNameForEvent}`,
        "http://adlnet.gov/expapi/activities/module",
        { "https://app.example.com/xapi/ext/projectId": projectIdentifier }
      );
    },
    [defaultWorkspaceTitle, sendEvent, setActiveFile, setFileOrder, setFiles, setWorkspaceId, setWorkspaceTitle, workspaceId, workspaceTitle]
  );

  const loadProjectEnvironment = useCallback(
    async (id, options = {}) => {
      if (!id) return;
      setProjectId(id);
      const { force = false } = options;
      const cached = projectCacheRef.current.get(id);
      const now = Date.now();
      if (cached && !force && now - cached.cachedAt < PROJECT_CACHE_TTL_MS) {
        setWorkspaceLoadError("");
        setIsLoadingWorkspace(false);
        applyProjectPayload(cached.payload, id);
        return;
      }

      setIsLoadingWorkspace(true);
      setWorkspaceLoadError("");
      try {
        const response = await fetch(`/api/workspaces?project_id=${encodeURIComponent(id)}&scope=all&includeProject=1`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data?.error || "Gagal memuat daftar workspace dalam project");

        const payload = {
          workspaces: Array.isArray(data?.workspaces) ? data.workspaces : [],
          project: data?.project || null,
        };

        projectCacheRef.current.set(id, { payload, cachedAt: Date.now() });
        applyProjectPayload(payload, id);
      } catch (error) {
        setWorkspaceLoadError(error.message || "Gagal memuat data project");
        projectCacheRef.current.delete(id);
        handleNewEmptyWorkspaceRef.current();
      } finally {
        setIsLoadingWorkspace(false);
      }
    },
    [applyProjectPayload, projectCacheRef, setIsLoadingWorkspace, setProjectId, setWorkspaceLoadError]
  );

  const loadWorkspace = useCallback(async () => {
    /* Optional fallback loading per-workspace */
  }, []);

  const loadProjectEnvironmentRef = useRef(loadProjectEnvironment);
  useEffect(() => {
    loadProjectEnvironmentRef.current = loadProjectEnvironment;
  }, [loadProjectEnvironment]);

  const loadWorkspaceRef = useRef(loadWorkspace);
  useEffect(() => {
    loadWorkspaceRef.current = loadWorkspace;
  }, [loadWorkspace]);

  useEffect(() => {
    if (projectIdFromQuery) {
      loadProjectEnvironmentRef.current(projectIdFromQuery);
    } else if (workspaceIdFromQuery) {
      loadWorkspaceRef.current(workspaceIdFromQuery);
    } else if (!autoOpenedNewWorkspaceModal) {
      handleNewEmptyWorkspaceRef.current();
    }
  }, [autoOpenedNewWorkspaceModal, projectIdFromQuery, workspaceIdFromQuery]);

  return {
    handleNewEmptyWorkspace,
    loadProjectEnvironment,
    loadWorkspace,
  };
}


